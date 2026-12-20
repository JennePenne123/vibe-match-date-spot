import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.23.8'
import { isCronAuthorized, unauthorizedResponse } from '../_shared/auth-guards.ts'
import { describeAccessFinding, type AccessFinding } from '../_shared/access-findings.ts'

// Sends the admins an e-mail when the daily access check (public.run_access_audit)
// found something a stranger can reach, or when the check itself failed.
// Called only by the database (x-cron-token).

const BodySchema = z.object({
  check_id: z.string().uuid(),
  dry_run: z.boolean().optional(),
})

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (!(await isCronAuthorized(req))) return unauthorizedResponse(corsHeaders)

  const parsed = BodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
  const { check_id, dry_run } = parsed.data

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(supabaseUrl, serviceKey)

  const { data: check, error } = await admin
    .from('security_access_checks')
    .select('id, ran_at, status, findings, error_message, notified_at')
    .eq('id', check_id)
    .maybeSingle()
  if (error) return json({ error: error.message }, 500)
  if (!check) return json({ error: 'check not found' }, 404)
  if (check.status === 'ok') return json({ sent: 0, reason: 'nothing_to_report' })
  if (check.notified_at && !dry_run) return json({ sent: 0, reason: 'already_notified' })

  const { data: roles, error: rolesError } = await admin
    .from('user_roles')
    .select('user_id')
    .eq('role', 'admin')
  if (rolesError) return json({ error: rolesError.message }, 500)
  const adminIds = [...new Set((roles ?? []).map((r) => r.user_id))]
  const { data: profiles, error: profilesError } = adminIds.length
    ? await admin.from('profiles').select('email').in('id', adminIds)
    : { data: [], error: null }
  if (profilesError) return json({ error: profilesError.message }, 500)
  const recipients = [...new Set((profiles ?? []).map((p) => p.email).filter(Boolean))] as string[]

  const findings = (Array.isArray(check.findings) ? check.findings : []) as AccessFinding[]
  const lines = findings.map(describeAccessFinding)
  const templateData = {
    status: check.status,
    lines: lines.slice(0, 25),
    total: lines.length,
    errorMessage: check.error_message,
    ranAt: new Date(check.ran_at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }),
  }

  if (dry_run) return json({ dry_run: true, recipients: recipients.length, templateData })

  let sent = 0
  const failures: string[] = []
  for (const email of recipients) {
    const res = await fetch(`${supabaseUrl}/functions/v1/send-transactional-email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceKey}` },
      body: JSON.stringify({
        templateName: 'security-alert',
        recipientEmail: email,
        idempotencyKey: `security-alert-${check.id}-${email}`,
        templateData,
      }),
    })
    if (res.ok) sent++
    else failures.push(`[${res.status}] ${await res.text()}`)
  }
  if (failures.length) console.error('[security-alert] send failures', failures)

  if (sent > 0) {
    await admin.from('security_access_checks').update({ notified_at: new Date().toISOString() }).eq('id', check.id)
  }
  return json({ sent, recipients: recipients.length, failed: failures.length }, failures.length && !sent ? 502 : 200)
})
