// Plain-language wording for the findings of the daily access check
// (public.run_access_audit). Mirrors src/lib/accessCheck.ts.

export interface AccessFinding {
  role: string
  kind: string
  object: string
}

const AUDIENCE: Record<string, string> = {
  anon: 'nicht angemeldete Besucher',
  authenticated: 'jeden angemeldeten Nutzer',
}

export function describeAccessFinding(f: AccessFinding): string {
  const who = AUDIENCE[f.role] ?? f.role
  switch (f.kind) {
    case 'readable_rows':
      return `Der Datenbereich „${f.object}“ ist für ${who} lesbar.`
    case 'admin_function_answers':
      return `Die Admin-Auswertung „${f.object}“ antwortet für ${who}, statt abzulehnen.`
    case 'open_read_rule':
      return `Die Leseregel „${f.object}“ lässt ${who} ohne Einschränkung zu.`
    case 'no_row_protection':
      return `Der Datenbereich „${f.object}“ hat keinen Zeilenschutz und ist für ${who} erreichbar.`
    case 'callable_function':
      return `Die Server-Funktion „${f.object}“ ist neu für ${who} aufrufbar.`
    default:
      return `${f.kind}: ${f.object} (${who})`
  }
}
