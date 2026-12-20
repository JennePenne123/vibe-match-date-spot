import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchFeatureFlag, parseFeatureFlagResponse } from './useFeatureFlag';

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), invoke: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { getSession: mocks.getSession },
    functions: { invoke: mocks.invoke },
  },
}));

describe('parseFeatureFlagResponse', () => {
  it('treats a missing or malformed answer as switched off', () => {
    for (const bad of [null, undefined, 'x', [], { enabled: 'true' }]) {
      const r = parseFeatureFlagResponse(bad);
      expect(r.enabled).toBe(false);
      expect(r.previewBypass).toBe(false);
      expect(r.metadata).toEqual({});
    }
  });

  it('passes on the state and the display metadata the server returned', () => {
    const r = parseFeatureFlagResponse({
      enabled: false,
      preview_bypass: true,
      metadata: { pricing: { pro: 9.99 } },
    });
    expect(r).toEqual({ enabled: false, previewBypass: true, metadata: { pricing: { pro: 9.99 } } });
  });
});

describe('fetchFeatureFlag', () => {
  beforeEach(() => {
    mocks.getSession.mockReset();
    mocks.invoke.mockReset();
  });

  it('does not call the server without a signed-in session', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: null } });

    await expect(fetchFeatureFlag('dehoga_onboarding_enabled', 'old-code')).resolves.toEqual({
      enabled: false,
      previewBypass: false,
      metadata: {},
    });
    expect(mocks.invoke).not.toHaveBeenCalled();
  });

  it('sends the preview code only to the authenticated server function', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'test-session' } } });
    mocks.invoke.mockResolvedValue({
      data: { enabled: false, preview_bypass: true, metadata: { pricing: { pro: 9.99 } } },
      error: null,
    });

    const result = await fetchFeatureFlag('dehoga_onboarding_enabled', 'new-code');

    expect(mocks.invoke).toHaveBeenCalledWith('get-feature-flag', {
      body: { flagKey: 'dehoga_onboarding_enabled', previewToken: 'new-code' },
    });
    expect(result.previewBypass).toBe(true);
    expect(result.metadata).toEqual({ pricing: { pro: 9.99 } });
  });
});
