/**
 * Date link — one person creates a link, both pick their mood, and the app
 * shows three venues that fit both. The invited person needs no account.
 */
import { getCategoryWizardConfig } from '@/lib/categoryWizardConfig';
import { getSituationalCategory, type SituationalCategoryId } from '@/lib/situationalCategories';

export interface DateLinkMood {
  cuisines: string[];
  vibes: string[];
  venueTypes: string[];
}

export interface DateLinkResult {
  id: string;
  name: string;
  address?: string;
  image?: string;
  cuisine?: string;
  rating?: number;
  score?: number;
  /** Free-text reason; only on suggestions worked out on the creator's device. */
  reason?: string;
  /** Why the server picked this place: which wishes it meets, and whose. */
  match?: {
    who: 'both' | 'one' | 'none';
    picks: string[];
    vibes: string[];
  };
}

export const EMPTY_MOOD: DateLinkMood = { cuisines: [], vibes: [], venueTypes: [] };

/** A date link always shows at most three suggestions. */
export const DATE_LINK_RESULT_LIMIT = 3;

export const DATE_LINK_TOKEN_REGEX = /^[a-z0-9]{16,64}$/i;

export const buildDateLinkUrl = (token: string, origin = window.location.origin) =>
  `${origin}/d/${encodeURIComponent(token)}`;

const CUISINE_IDS = [
  'italian', 'japanese', 'mexican', 'french', 'indian',
  'mediterranean', 'american', 'thai', 'chinese', 'korean',
];

const VIBES: { id: string; emoji: string }[] = [
  { id: 'romantic', emoji: '💕' },
  { id: 'casual', emoji: '😊' },
  { id: 'outdoor', emoji: '🌳' },
  { id: 'nightlife', emoji: '🌙' },
  { id: 'cultural', emoji: '🎭' },
  { id: 'adventurous', emoji: '⚡' },
];

export interface DateLinkMoodOptions {
  /** Which mood field the main picker writes to. */
  mainField: 'cuisines' | 'venueTypes';
  mainTitleKey: string;
  mainItems: { id: string; nameKey: string }[];
  vibes: { id: string; nameKey: string; emoji: string }[];
}

export const normalizeDateLinkCategory = (raw: string | null | undefined): SituationalCategoryId =>
  (raw && getSituationalCategory(raw as SituationalCategoryId)?.id) || 'food';

/** The short mood questions for a category — identical for both people. */
export function getDateLinkMoodOptions(category: SituationalCategoryId): DateLinkMoodOptions {
  const config = getCategoryWizardConfig(category);
  const isFood = config.mainPickerStorage === 'preferred_cuisines';
  const vibes = VIBES
    .filter(v => !config.vibeWhitelist || config.vibeWhitelist.includes(v.id))
    .map(v => ({ ...v, nameKey: `preferences.vibe_${v.id}` }));

  return {
    mainField: isFood ? 'cuisines' : 'venueTypes',
    mainTitleKey: config.mainPickerTitleKey,
    mainItems: isFood
      ? CUISINE_IDS.map(id => ({ id, nameKey: `preferences.cuisine_${id}` }))
      : config.mainPickerItems,
    vibes,
  };
}

const asList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export const parseMood = (raw: unknown): DateLinkMood => {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    cuisines: asList(obj.cuisines),
    vibes: asList(obj.vibes),
    venueTypes: asList(obj.venueTypes),
  };
};

/**
 * Today's mood as a one-off preference set for the recommendation pipeline.
 * Every list is set explicitly — an empty pick means "no wish today" and must
 * not fall back to the long-term profile.
 */
export const moodToPreferences = (mood: DateLinkMood) => ({
  preferred_cuisines: [...mood.cuisines],
  preferred_vibes: [...mood.vibes],
  preferred_venue_types: [...mood.venueTypes],
});

/** What both people picked. */
export function sharedMoodPicks(a: DateLinkMood, b: DateLinkMood): DateLinkMood {
  const both = (x: string[], y: string[]) => x.filter(id => y.includes(id));
  return {
    cuisines: both(a.cuisines, b.cuisines),
    vibes: both(a.vibes, b.vibes),
    venueTypes: both(a.venueTypes, b.venueTypes),
  };
}

interface RecommendationLike {
  venue_id: string;
  venue_name: string;
  venue_address?: string;
  venue_image?: string;
  venue_photos?: Array<{ url: string }>;
  cuisine_type?: string;
  rating?: number;
  ai_score?: number;
  ai_reasoning?: string;
}

/** Keeps the best three suggestions, in ranking order. */
export function toDateLinkResults(recommendations: RecommendationLike[]): DateLinkResult[] {
  return recommendations.slice(0, DATE_LINK_RESULT_LIMIT).map(r => ({
    id: r.venue_id,
    name: r.venue_name,
    address: r.venue_address || undefined,
    image: r.venue_photos?.[0]?.url || r.venue_image || undefined,
    cuisine: r.cuisine_type || undefined,
    rating: typeof r.rating === 'number' ? r.rating : undefined,
    // ai_score is a 0–1 fraction; the link stores whole percent.
    score: typeof r.ai_score === 'number' ? Math.round(r.ai_score * 100) : undefined,
    reason: r.ai_reasoning || undefined,
  }));
}
