// Daily access check (public.run_access_audit): wording and status rules for the admin view.
// The wording mirrors supabase/functions/_shared/access-findings.ts.

export interface AccessFinding {
  role: string;
  kind: string;
  object: string;
}

export interface AccessCheckRow {
  id: string;
  ran_at: string;
  status: string;
  findings: AccessFinding[];
  relations_checked: number;
  functions_checked: number;
  error_message: string | null;
  notified_at: string | null;
}

export type AccessCheckState = 'never' | 'stale' | 'ok' | 'alert' | 'error';

/** The check runs once a day; a result older than this means the check itself stopped. */
export const ACCESS_CHECK_STALE_HOURS = 36;

const AUDIENCE: Record<string, string> = {
  anon: 'nicht angemeldete Besucher',
  authenticated: 'jeden angemeldeten Nutzer',
};

export function describeAccessFinding(f: AccessFinding): string {
  const who = AUDIENCE[f.role] ?? f.role;
  switch (f.kind) {
    case 'readable_rows':
      return `Der Datenbereich „${f.object}“ ist für ${who} lesbar.`;
    case 'admin_function_answers':
      return `Die Admin-Auswertung „${f.object}“ antwortet für ${who}, statt abzulehnen.`;
    case 'open_read_rule':
      return `Die Leseregel „${f.object}“ lässt ${who} ohne Einschränkung zu.`;
    case 'no_row_protection':
      return `Der Datenbereich „${f.object}“ hat keinen Zeilenschutz und ist für ${who} erreichbar.`;
    case 'callable_function':
      return `Die Server-Funktion „${f.object}“ ist neu für ${who} aufrufbar.`;
    default:
      return `${f.kind}: ${f.object} (${who})`;
  }
}

/** A problem always wins over staleness: an old alert is still an alert. */
export function getAccessCheckState(
  latest: Pick<AccessCheckRow, 'ran_at' | 'status'> | null | undefined,
  now: Date = new Date(),
): AccessCheckState {
  if (!latest) return 'never';
  if (latest.status === 'alert') return 'alert';
  if (latest.status === 'error') return 'error';
  const ageHours = (now.getTime() - new Date(latest.ran_at).getTime()) / 3_600_000;
  if (ageHours > ACCESS_CHECK_STALE_HOURS) return 'stale';
  return 'ok';
}
