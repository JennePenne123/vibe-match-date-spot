import { describe, it, expect, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));

import {
  VISIT_MIN_STAY_MINUTES,
  isVisitRateable,
  visitStayMinutes,
} from './visitVerificationService';

const at = (minutes: number) => new Date(Date.UTC(2026, 11, 21, 18, minutes)).toISOString();

describe('rating needs a GPS-confirmed stay of at least 10 minutes', () => {
  it('requires 10 minutes', () => {
    expect(VISIT_MIN_STAY_MINUTES).toBe(10);
  });

  it('is not rateable without any visit', () => {
    expect(isVisitRateable(undefined)).toBe(false);
    expect(isVisitRateable(null)).toBe(false);
  });

  it('is not rateable right after arriving', () => {
    const visit = { verified: true, first_seen_at: at(0), last_seen_at: at(0) };
    expect(visitStayMinutes(visit)).toBe(0);
    expect(isVisitRateable(visit)).toBe(false);
  });

  it('is not rateable after 9 confirmed minutes', () => {
    expect(isVisitRateable({ verified: true, first_seen_at: at(0), last_seen_at: at(9) })).toBe(false);
  });

  it('is rateable after 10 confirmed minutes', () => {
    expect(isVisitRateable({ verified: true, first_seen_at: at(0), last_seen_at: at(10) })).toBe(true);
  });

  it('is not rateable when the location was never confirmed, however long the visit', () => {
    expect(isVisitRateable({ verified: false, first_seen_at: null, last_seen_at: null })).toBe(false);
    expect(isVisitRateable({ verified: false, first_seen_at: at(0), last_seen_at: at(45) })).toBe(false);
  });
});
