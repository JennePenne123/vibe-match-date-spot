import { supabase } from '@/integrations/supabase/client';
import type { SituationalCategoryId } from '@/lib/situationalCategories';
import {
  DATE_LINK_TOKEN_REGEX,
  moodToPreferences,
  normalizeDateLinkCategory,
  parseMood,
  toDateLinkResults,
  type DateLinkMood,
  type DateLinkResult,
} from '@/lib/dateLink';

export interface DateLinkView {
  token: string;
  creatorName: string;
  category: SituationalCategoryId;
  guestName: string | null;
  guestSubmitted: boolean;
  results: DateLinkResult[] | null;
  expiresAt: string;
  expired: boolean;
  isCreator: boolean;
  creatorMood: DateLinkMood | null;
  guestMood: DateLinkMood | null;
  latitude: number | null;
  longitude: number | null;
}

export type SubmitMoodStatus =
  | 'ok' | 'not_found' | 'expired' | 'already_submitted' | 'own_link' | 'invalid';

export interface OwnDateLinkSummary {
  token: string;
  guestName: string | null;
  guestSubmitted: boolean;
  hasResults: boolean;
}

/** Reads a link by its token; works without an account. */
export async function fetchDateLink(token: string): Promise<DateLinkView | null> {
  if (!DATE_LINK_TOKEN_REGEX.test(token)) return null;
  const { data, error } = await supabase.rpc('get_date_link', { _token: token });
  if (error) throw error;
  if (!data || typeof data !== 'object') return null;
  const row = data as Record<string, any>;
  return {
    token: row.token,
    creatorName: row.creator_name,
    category: normalizeDateLinkCategory(row.category),
    guestName: row.guest_name ?? null,
    guestSubmitted: Boolean(row.guest_submitted),
    results: Array.isArray(row.results) ? (row.results as DateLinkResult[]) : null,
    expiresAt: row.expires_at,
    expired: Boolean(row.expired),
    isCreator: Boolean(row.is_creator),
    creatorMood: row.creator_mood ? parseMood(row.creator_mood) : null,
    guestMood: row.guest_mood ? parseMood(row.guest_mood) : null,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
  };
}

export async function createDateLink(input: {
  creatorId: string;
  creatorName: string;
  category: SituationalCategoryId;
  mood: DateLinkMood;
  latitude: number;
  longitude: number;
}): Promise<string> {
  const { data, error } = await supabase
    .from('date_links')
    .insert({
      creator_id: input.creatorId,
      creator_name: input.creatorName.trim().slice(0, 40) || 'H!Outz',
      category: input.category,
      latitude: input.latitude,
      longitude: input.longitude,
      creator_mood: input.mood as any,
    })
    .select('token')
    .single();
  if (error) throw error;
  return data.token;
}

export async function submitGuestMood(
  token: string,
  guestName: string,
  mood: DateLinkMood,
): Promise<SubmitMoodStatus> {
  const { data, error } = await supabase.rpc('submit_date_link_mood', {
    _token: token,
    _guest_name: guestName.trim().slice(0, 40),
    _cuisines: mood.cuisines,
    _vibes: mood.vibes,
    _venue_types: mood.venueTypes,
  });
  if (error) throw error;
  return (data as SubmitMoodStatus) ?? 'invalid';
}

/**
 * Runs on the creator's device once both moods are in: scores venues for the
 * pair and stores the three best on the link so both people see them.
 */
export async function computeAndSaveDateLinkResults(
  link: DateLinkView,
  creatorId: string,
): Promise<DateLinkResult[]> {
  if (!link.isCreator || link.latitude == null || link.longitude == null) {
    throw new Error('Only the creator can compute results');
  }
  const { getAIVenueRecommendations } = await import('@/services/aiVenueService');
  const { NoSituationalMatchError } = await import('@/services/aiVenueService/recommendations');

  let results: DateLinkResult[] = [];
  try {
    const recommendations = await getAIVenueRecommendations(
      creatorId,
      undefined,
      6,
      { latitude: link.latitude, longitude: link.longitude },
      undefined,
      undefined,
      undefined,
      link.category,
      null,
      {
        user: moodToPreferences(link.creatorMood ?? parseMood(null)),
        partner: {
          ...moodToPreferences(link.guestMood ?? parseMood(null)),
          preferred_price_range: null,
          excluded_cuisines: [],
        },
      },
    );
    results = toDateLinkResults(recommendations);
  } catch (error) {
    // "Nothing fits this category nearby" is a real answer, not a failure.
    if (!(error instanceof NoSituationalMatchError)) throw error;
  }

  const { error } = await supabase
    .from('date_links')
    .update({ results: results as any, results_at: new Date().toISOString() })
    .eq('token', link.token);
  if (error) throw error;
  return results;
}

/** The creator's newest link that is still valid, for the Home status card. */
export async function fetchLatestOwnDateLink(userId: string): Promise<OwnDateLinkSummary | null> {
  const { data, error } = await supabase
    .from('date_links')
    .select('token, guest_name, guest_submitted_at, results')
    .eq('creator_id', userId)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    token: data.token,
    guestName: data.guest_name,
    guestSubmitted: Boolean(data.guest_submitted_at),
    hasResults: Array.isArray(data.results),
  };
}
