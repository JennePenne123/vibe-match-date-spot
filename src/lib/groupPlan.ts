/**
 * Group dates — every member picks a mood once; the server works out up to
 * three shared suggestions and stores them on the group, so everyone reads
 * the same list. Nothing here ranks venues on the device.
 */
import type { DateLinkResult } from '@/lib/dateLink';

/** Suggestions appear once this many members have answered. */
export const GROUP_MIN_ANSWERS = 2;

export interface GroupSuggestion extends Omit<DateLinkResult, 'match' | 'reason'> {
  match?: {
    who: 'all' | 'some' | 'none';
    /** How many members with a wish this place meets … */
    count: number;
    /** … out of how many members who named a wish. */
    of: number;
    picks: string[];
    vibes: string[];
  };
}

export interface GroupPlanMember {
  userId: string;
  name: string | null;
  invitationStatus: string;
  answered: boolean;
}

export interface GroupAnswerSummary {
  /** Members who have not declined. */
  total: number;
  answered: number;
  isMember: boolean;
  mineAnswered: boolean;
  allAnswered: boolean;
  /** Enough answers for the server to store suggestions. */
  enoughAnswers: boolean;
}

/** The stored list, or null while the server has not stored one yet. */
export function parseGroupResults(raw: unknown): GroupSuggestion[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.filter(
    (item): item is GroupSuggestion =>
      !!item && typeof item === 'object' && typeof (item as GroupSuggestion).id === 'string'
      && typeof (item as GroupSuggestion).name === 'string',
  );
}

export function summarizeGroupAnswers(members: GroupPlanMember[], userId: string | undefined): GroupAnswerSummary {
  const active = members.filter(m => m.invitationStatus !== 'declined');
  // Only accepted members count: answering accepts the invitation on the server.
  const answered = active.filter(m => m.answered && m.invitationStatus === 'accepted').length;
  const mine = active.find(m => m.userId === userId);
  return {
    total: active.length,
    answered,
    isMember: !!mine,
    mineAnswered: !!mine?.answered,
    allAnswered: active.length > 0 && answered === active.length,
    enoughAnswers: answered >= GROUP_MIN_ANSWERS,
  };
}
