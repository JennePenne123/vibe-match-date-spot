import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';
import { logApiUsage, isWithinBudget } from '../_shared/api-usage-logger.ts';
import { isInBigCity } from '../_shared/big-cities.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

/**
 * Resolves the real website (and phone) of a venue via Google Places (New v1)
 * and persists it on the venue row.
 *
 * Body: { venueId?: string, placeId?: string, name: string, address?: string,
 *         latitude?: number, longitude?: number }
 * Response: { website: string | null, phone: string | null, placeId: string | null }
 */
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get('GOOGLE_PLACES_API_KEY');
    if (!apiKey) return json({ error: 'GOOGLE_PLACES_API_KEY not configured' }, 500);

    const authHeader = req.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);

    const authClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData, error: userError } = await authClient.auth.getUser(
      authHeader.replace('Bearer ', ''),
    );
    if (userError || !userData?.user) return json({ error: 'Unauthorized' }, 401);

    // Budget guard: skip paid Google calls once the monthly limit is reached
    if (!(await isWithinBudget('google_places'))) {
      return json({ website: null, phone: null, placeId: null, budget_exceeded: true });
    }

    const body = await req.json().catch(() => ({}));
    const requestedVenueId: string | undefined = typeof body?.venueId === 'string' ? body.venueId : undefined;

    // For a venue we know, everything comes from our own record — the caller
    // only names the venue. Unknown venues are searched by name and never saved.
    let venueId: string | undefined;
    let placeId: string | null = null;
    let name: string = String(body?.name || '').trim().slice(0, 200);
    let address: string = String(body?.address || '').trim().slice(0, 300);
    let lat = Number(body?.latitude);
    let lng = Number(body?.longitude);
    if (requestedVenueId) {
      const lookup = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      );
      const { data: known } = await lookup
        .from('venues')
        .select('id, name, address, latitude, longitude, google_place_id, website, phone')
        .eq('id', requestedVenueId)
        .maybeSingle();
      if (known) {
        if (known.website && known.phone) {
          return json({ website: known.website, phone: known.phone, placeId: known.google_place_id ?? null });
        }
        venueId = known.id;
        placeId = known.google_place_id ?? null;
        name = known.name ?? name;
        address = known.address ?? address;
        lat = Number(known.latitude);
        lng = Number(known.longitude);
      }
    }

    if (!placeId && !name) return json({ error: 'name or placeId required' }, 400);

    // Google Places only in cities with >= 150k inhabitants.
    if (!isInBigCity(lat, lng)) {
      return json({ website: null, phone: null, placeId, outside_big_city: true });
    }

    const FIELDS = 'id,websiteUri,nationalPhoneNumber,internationalPhoneNumber';

    // 1) Find the place id if we don't have one
    if (!placeId) {
      const searchBody: Record<string, unknown> = {
        textQuery: [name, address].filter(Boolean).join(', '),
        maxResultCount: 1,
        languageCode: 'de',
      };
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        searchBody.locationBias = {
          circle: { center: { latitude: lat, longitude: lng }, radius: 800.0 },
        };
      }
      const searchStart = Date.now();
      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': `places.id,places.websiteUri,places.nationalPhoneNumber,places.internationalPhoneNumber`,
        },
        body: JSON.stringify(searchBody),
      });
      logApiUsage({
        api_name: 'google_places',
        endpoint: 'places:searchText',
        response_status: res.status,
        response_time_ms: Date.now() - searchStart,
        request_metadata: { source: 'resolve-venue-website', venue_id: venueId },
      });
      if (!res.ok) {
        console.error('searchText failed', res.status, await res.text());
        return json({ website: null, phone: null, placeId: null });
      }
      const data = await res.json();
      const place = data.places?.[0];
      if (!place?.id) return json({ website: null, phone: null, placeId: null });
      placeId = place.id;
      const website = place.websiteUri || null;
      const phone = place.nationalPhoneNumber || place.internationalPhoneNumber || null;
      await persist(venueId, placeId, website, phone);
      return json({ website, phone, placeId });
    }

    // 2) Place Details for a known place id
    const detailsStart = Date.now();
    const detailsRes = await fetch(
      `https://places.googleapis.com/v1/places/${placeId}?languageCode=de`,
      { headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': FIELDS } },
    );
    logApiUsage({
      api_name: 'google_places_details',
      endpoint: `places/${placeId}`,
      response_status: detailsRes.status,
      response_time_ms: Date.now() - detailsStart,
      request_metadata: { source: 'resolve-venue-website', venue_id: venueId },
    });
    if (!detailsRes.ok) {
      console.error('place details failed', detailsRes.status, await detailsRes.text());
      return json({ website: null, phone: null, placeId });
    }
    const place = await detailsRes.json();
    const website = place.websiteUri || null;
    const phone = place.nationalPhoneNumber || place.internationalPhoneNumber || null;
    await persist(venueId, placeId, website, phone);
    return json({ website, phone, placeId });
  } catch (err) {
    console.error('resolve-venue-website fatal:', err);
    return json({ error: String(err) }, 500);
  }
});

async function persist(
  venueId: string | undefined,
  placeId: string | null,
  website: string | null,
  phone: string | null,
) {
  if (!venueId || (!website && !phone && !placeId)) return;
  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    // Fill gaps only — existing website, phone and place id are never overwritten.
    const { data: current } = await admin
      .from('venues')
      .select('website, phone, google_place_id')
      .eq('id', venueId)
      .maybeSingle();
    if (!current) return;
    const payload: Record<string, unknown> = {};
    if (website && !current.website) payload.website = website;
    if (phone && !current.phone) payload.phone = phone;
    if (placeId && !current.google_place_id) payload.google_place_id = placeId;
    if (Object.keys(payload).length === 0) return;
    payload.updated_at = new Date().toISOString();
    await admin.from('venues').update(payload).eq('id', venueId);
  } catch (e) {
    console.error('persist failed', e);
  }
}
