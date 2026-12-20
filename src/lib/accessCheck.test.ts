import { describe, it, expect } from 'vitest';
import { describeAccessFinding, getAccessCheckState } from './accessCheck';

const now = new Date('2026-12-20T12:00:00Z');

describe('getAccessCheckState', () => {
  it('reports "never" before the first run', () => {
    expect(getAccessCheckState(null, now)).toBe('never');
  });

  it('is ok for a clean run from today', () => {
    expect(getAccessCheckState({ ran_at: '2026-12-20T04:37:00Z', status: 'ok' }, now)).toBe('ok');
  });

  it('warns when the daily check has not run for more than 36 hours', () => {
    expect(getAccessCheckState({ ran_at: '2026-12-18T23:00:00Z', status: 'ok' }, now)).toBe('stale');
    expect(getAccessCheckState({ ran_at: '2026-12-19T04:37:00Z', status: 'ok' }, now)).toBe('ok');
  });

  it('keeps showing an alert or a failed run, however old', () => {
    expect(getAccessCheckState({ ran_at: '2026-12-01T04:37:00Z', status: 'alert' }, now)).toBe('alert');
    expect(getAccessCheckState({ ran_at: '2026-12-20T04:37:00Z', status: 'error' }, now)).toBe('error');
  });
});

describe('describeAccessFinding', () => {
  it('names the data area and who can read it', () => {
    expect(
      describeAccessFinding({ role: 'authenticated', kind: 'readable_rows', object: 'api_usage_logs' }),
    ).toBe('Der Datenbereich „api_usage_logs“ ist für jeden angemeldeten Nutzer lesbar.');
    expect(
      describeAccessFinding({ role: 'anon', kind: 'admin_function_answers', object: 'get_cron_jobs_status()' }),
    ).toContain('nicht angemeldete Besucher');
  });
});
