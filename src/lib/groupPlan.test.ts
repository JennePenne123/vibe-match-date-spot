import { describe, it, expect } from 'vitest';
import { parseGroupResults, summarizeGroupAnswers, type GroupPlanMember } from './groupPlan';

const member = (userId: string, invitationStatus: string, answered: boolean): GroupPlanMember => ({
  userId, name: userId, invitationStatus, answered,
});

describe('summarizeGroupAnswers', () => {
  it('needs two answers before shared suggestions exist', () => {
    const one = summarizeGroupAnswers([member('a', 'accepted', true), member('b', 'pending', false)], 'a');
    expect(one).toMatchObject({ total: 2, answered: 1, enoughAnswers: false, mineAnswered: true, allAnswered: false });

    const two = summarizeGroupAnswers([member('a', 'accepted', true), member('b', 'accepted', true)], 'b');
    expect(two).toMatchObject({ answered: 2, enoughAnswers: true, allAnswered: true });
  });

  it('leaves out members who declined', () => {
    const s = summarizeGroupAnswers(
      [member('a', 'accepted', true), member('b', 'accepted', true), member('c', 'declined', true)],
      'c',
    );
    expect(s).toMatchObject({ total: 2, answered: 2, isMember: false, mineAnswered: false, allAnswered: true });
  });

  it('knows when the viewer still has to answer', () => {
    const s = summarizeGroupAnswers(
      [member('a', 'accepted', true), member('b', 'accepted', true), member('c', 'pending', false)],
      'c',
    );
    expect(s).toMatchObject({ isMember: true, mineAnswered: false, enoughAnswers: true, allAnswered: false });
  });
});

describe('parseGroupResults', () => {
  it('returns null while the server has stored nothing', () => {
    expect(parseGroupResults(null)).toBeNull();
    expect(parseGroupResults({})).toBeNull();
  });

  it('keeps the stored order and drops broken entries', () => {
    const list = parseGroupResults([{ id: 'v1', name: 'A' }, { id: 5 }, null, { id: 'v2', name: 'B' }]);
    expect(list?.map(v => v.id)).toEqual(['v1', 'v2']);
    expect(parseGroupResults([])).toEqual([]);
  });
});
