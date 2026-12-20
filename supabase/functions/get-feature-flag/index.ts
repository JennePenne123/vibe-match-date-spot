import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3.23.8';

const BodySchema = z.object({
  flagKey: z.string().trim().min(1).max(100).regex(/^[a-z0-9_]+$/),
  previewToken: z.string().trim().min(1).max(256).optional(),
});

const DISABLED = { enabled: false, preview_bypass: false, metadata: {} };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function publicMetadata(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return {};
  const source = metadata as Record<string, unknown>;
  const allowed: Record<string, unknown> = {};
  for (const key of ['pricing', 'standard_pricing']) {
    if (source[key] !== undefined) allowed[key] = source[key];
  }
  return allowed;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !serviceRoleKey || !anonKey) {
      return json({ error: 'Server configuration unavailable' }, 500);
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData.user) return json({ error: 'Unauthorized' }, 401);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }
    const parsed = BodySchema.safeParse(rawBody);
    if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);

    const { flagKey, previewToken } = parsed.data;
    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: flag, error: flagError } = await admin
      .from('feature_flags')
      .select('enabled, metadata')
      .eq('flag_key', flagKey)
      .maybeSingle();

    if (flagError) return json({ error: 'Could not read feature state' }, 500);
    if (!flag) return json(DISABLED);

    const expectedPreviewToken = Deno.env.get('DEHOGA_PREVIEW_TOKEN') ?? '';
    const previewBypass = flagKey === 'dehoga_onboarding_enabled'
      && flag.enabled !== true
      && expectedPreviewToken.length > 0
      && previewToken === expectedPreviewToken;
    const enabled = flag.enabled === true;

    return json({
      enabled,
      preview_bypass: previewBypass,
      metadata: enabled || previewBypass ? publicMetadata(flag.metadata) : {},
    });
  } catch {
    return json({ error: 'Could not read feature state' }, 500);
  }
});
