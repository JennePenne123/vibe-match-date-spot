import { supabase } from '@/integrations/supabase/client';
import { readGroupToken, buildGroupJoinLink } from '@/lib/groupInviteLink';

/**
 * Central post-login routing. Every sign-in path resolves its target here.
 * Regular users land directly on the focused home flow; the detailed profile
 * setup is optional after their first recommendations.
 *
 * Priority:
 * 1. Pending group-invite deep link → /join-group?token=…
 * 2. Staff/admin roles              → /partner
 * 3. Regular user                   → /home
 */
export const resolvePostLoginPath = async (userId: string): Promise<string> => {
  const groupToken = readGroupToken();
  if (groupToken) {
    const url = new URL(buildGroupJoinLink(groupToken));
    return `${url.pathname}${url.search}`;
  }

  try {
    const { data: rolesData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId);

    const roles = (rolesData ?? []).map((r) => r.role as string);
    if (roles.includes('admin') || roles.includes('venue_partner')) {
      return '/partner';
    }
  } catch {
    // Role lookup failing must never block login.
  }

  return '/home';
};
