import { describe, expect, it } from 'vitest';
import { parseFeatureFlagResponse } from './useFeatureFlag';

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
