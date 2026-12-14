import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = {
  roles: [] as { role: string }[],
  rolesError: null as unknown,
  groupToken: null as string | null,
};

vi.mock('@/integrations/supabase/client', () => {
  const rolesQuery = () => {
    const promise = {
      eq: () => promise,
      then: (resolve: (v: unknown) => unknown) => {
        if (state.rolesError) return Promise.resolve({ data: null, error: state.rolesError }).then(resolve);
        return Promise.resolve({ data: state.roles, error: null }).then(resolve);
      },
    };
    return promise;
  };

  return {
    supabase: {
      from: () => ({ select: () => rolesQuery() }),
    },
  };
});

vi.mock('@/lib/groupInviteLink', () => ({
  readGroupToken: () => state.groupToken,
  buildGroupJoinLink: (token: string) =>
    `https://app.test/join-group?token=${encodeURIComponent(token)}`,
}));

import { resolvePostLoginPath } from './postLoginRedirect';

const USER_ID = '11111111-1111-1111-1111-111111111111';

beforeEach(() => {
  state.roles = [];
  state.rolesError = null;
  state.groupToken = null;
});

describe('resolvePostLoginPath', () => {
  it('prioritises a pending group invite over everything else', async () => {
    state.groupToken = 'abc123def456';
    state.roles = [{ role: 'admin' }];

    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe(
      '/join-group?token=abc123def456'
    );
  });

  it('sends admins to the partner area', async () => {
    state.roles = [{ role: 'admin' }];
    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe('/partner');
  });

  it('sends venue partners to the partner area', async () => {
    state.roles = [{ role: 'venue_partner' }];
    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe('/partner');
  });

  it('sends new users directly to the focused home flow', async () => {
    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe('/home');
  });

  it('does not require a daily mood before showing home', async () => {
    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe('/home');
  });

  it('never blocks login when the role lookup fails', async () => {
    state.rolesError = new Error('roles down');
    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe('/home');
  });

  it('ignores regular roles and keeps normal routing', async () => {
    state.roles = [{ role: 'regular' }];
    await expect(resolvePostLoginPath(USER_ID)).resolves.toBe('/home');
  });
});
