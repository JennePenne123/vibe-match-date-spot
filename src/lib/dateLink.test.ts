import { describe, it, expect } from 'vitest';
import {
  DATE_LINK_TOKEN_REGEX,
  getDateLinkMoodOptions,
  moodToPreferences,
  sharedMoodPicks,
  toDateLinkResults,
} from './dateLink';

const rec = (n: number) => ({
  venue_id: `v${n}`,
  venue_name: `Venue ${n}`,
  venue_address: `Street ${n}`,
  ai_score: (90 - n) / 100,
  ai_reasoning: `Reason ${n}`,
});

describe('date link', () => {
  it('shows at most three suggestions, best first', () => {
    const results = toDateLinkResults([rec(1), rec(2), rec(3), rec(4), rec(5)]);
    expect(results.map(r => r.id)).toEqual(['v1', 'v2', 'v3']);
    expect(results[0].score).toBe(89);
  });

  it('finds what both people picked', () => {
    const shared = sharedMoodPicks(
      { cuisines: ['italian', 'thai'], vibes: ['romantic'], venueTypes: [] },
      { cuisines: ['thai', 'korean'], vibes: ['casual'], venueTypes: [] },
    );
    expect(shared.cuisines).toEqual(['thai']);
    expect(shared.vibes).toEqual([]);
  });

  it("treats an empty pick as 'no wish today' instead of the saved profile", () => {
    const prefs = moodToPreferences({ cuisines: [], vibes: ['casual'], venueTypes: [] });
    expect(prefs.preferred_cuisines).toEqual([]);
    expect(prefs.preferred_vibes).toEqual(['casual']);
  });

  it('asks about cuisines for food and place types for other categories', () => {
    expect(getDateLinkMoodOptions('food').mainField).toBe('cuisines');
    expect(getDateLinkMoodOptions('food').mainItems).toHaveLength(10);
    const culture = getDateLinkMoodOptions('culture');
    expect(culture.mainField).toBe('venueTypes');
    expect(culture.mainItems.map(i => i.id)).toContain('cinema');
  });

  it('accepts server tokens and rejects anything else', () => {
    expect(DATE_LINK_TOKEN_REGEX.test('0123456789abcdef0123456789abcdef')).toBe(true);
    expect(DATE_LINK_TOKEN_REGEX.test('short')).toBe(false);
    expect(DATE_LINK_TOKEN_REGEX.test('../../etc/passwd-0000000')).toBe(false);
  });
});
