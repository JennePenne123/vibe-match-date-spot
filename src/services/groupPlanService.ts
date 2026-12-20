import { supabase } from '@/integrations/supabase/client';
import { normalizeDateLinkCategory, type DateLinkMood } from '@/lib/dateLink';
import { parseGroupResults, type GroupPlanMember, type GroupSuggestion } from '@/lib/groupPlan';
import type { SituationalCategoryId } from '@/lib/situationalCategories';

export interface GroupPlanView {
  id: string;
  name: string;
  category: SituationalCategoryId;
  status: string;
  /** Stored by the server; null until two members have answered. */
  results: GroupSuggestion[] | null;
  members: GroupPlanMember[];
}

export type SubmitGroupMoodStatus = 'ok' | 'not_member' | 'closed' | 'already_submitted' | 'invalid';

/** The group as every member sees it — the suggestions come straight from the database. */
export async function fetchGroupPlan(groupId: string): Promise<GroupPlanView | null> {
  const { data: group, error } = await supabase
    .from('date_groups')
    .select('id, name, category, status, results')
    .eq('id', groupId)
    .maybeSingle();
  if (error) throw error;
  if (!group) return null;

  const { data: members, error: membersError } = await supabase
    .from('date_group_members')
    .select('user_id, invitation_status, preferences_submitted, created_at')
    .eq('group_id', groupId)
    .order('created_at', { ascending: true });
  if (membersError) throw membersError;

  const ids = (members ?? []).map(m => m.user_id);
  const names = new Map<string, string | null>();
  if (ids.length) {
    const { data: profiles } = await supabase.from('profiles_safe').select('id, name').in('id', ids);
    profiles?.forEach(p => { if (p.id) names.set(p.id, p.name); });
  }

  return {
    id: group.id,
    name: group.name,
    category: normalizeDateLinkCategory(group.category),
    status: group.status,
    results: parseGroupResults(group.results),
    members: (members ?? []).map(m => ({
      userId: m.user_id,
      name: names.get(m.user_id) ?? null,
      invitationStatus: m.invitation_status,
      answered: m.preferences_submitted,
    })),
  };
}

/** Sends the member's mood; the server then works out the shared suggestions. */
export async function submitGroupMood(groupId: string, mood: DateLinkMood): Promise<SubmitGroupMoodStatus> {
  const { data, error } = await supabase.rpc('submit_group_mood', {
    _group_id: groupId,
    _cuisines: mood.cuisines,
    _vibes: mood.vibes,
    _venue_types: mood.venueTypes,
  });
  if (error) throw error;
  return (data as SubmitGroupMoodStatus) ?? 'invalid';
}

/** Where the group searches: the live position, else the saved home address. */
export async function resolveGroupLocation(
  userId: string,
  live: { latitude: number; longitude: number } | null | undefined,
): Promise<{ latitude: number; longitude: number } | null> {
  if (live?.latitude != null && live?.longitude != null) {
    return { latitude: live.latitude, longitude: live.longitude };
  }
  const { data } = await supabase
    .from('user_preferences')
    .select('home_latitude, home_longitude')
    .eq('user_id', userId)
    .maybeSingle();
  return data?.home_latitude && data?.home_longitude
    ? { latitude: Number(data.home_latitude), longitude: Number(data.home_longitude) }
    : null;
}
