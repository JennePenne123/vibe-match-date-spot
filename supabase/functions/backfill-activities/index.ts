// Backfill Activities Edge Function — Admin-only.
// Importiert gezielt Kultur-/Aktivitäts-/Nightlife-Venues für eine Stadt
// aus OpenStreetMap (Overpass), damit die situativen Quick-Actions auf
// Home (Kultur, Aktivität, Nightlife) sinnvolle Empfehlungen liefern.
//
// Body: { latitude, longitude, radius_km?, categories?: ('culture'|'activity'|'nightlife')[] }


import { createClient } from 'jsr:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

const OVERPASS_USER_AGENT = 'HiOutz/1.0 (+https://hioutz.app)';
const OVERPASS_CHUNK_SIZE = 6;
const OVERPASS_REQUEST_DELAY_MS = 900;

type CategoryId = 'culture' | 'activity' | 'nightlife' | 'food' | 'wellness' | 'outdoor' | 'sport_action';

const VALID_CATEGORIES: CategoryId[] = [
  'culture', 'activity', 'nightlife', 'food', 'wellness', 'outdoor', 'sport_action',
];

const CATEGORY_TAGS: Record<CategoryId, Array<[string, string]>> = {
  culture: [
    ['tourism', 'museum'], ['tourism', 'gallery'],
    ['tourism', 'aquarium'], ['tourism', 'zoo'], ['tourism', 'theme_park'],
    ['tourism', 'attraction'], ['tourism', 'artwork'], ['tourism', 'viewpoint'],
    ['amenity', 'theatre'], ['amenity', 'cinema'], ['amenity', 'arts_centre'],
    ['amenity', 'concert_hall'], ['amenity', 'planetarium'], ['amenity', 'library'],
    ['amenity', 'exhibition_centre'], ['amenity', 'community_centre'],
    ['amenity', 'studio'],
    ['historic', 'monument'], ['historic', 'castle'],
    ['historic', 'memorial'], ['historic', 'ruins'], ['historic', 'archaeological_site'],
    ['historic', 'church'], ['building', 'cathedral'], ['building', 'church'],
  ],
  activity: [
    ['leisure', 'bowling_alley'], ['leisure', 'miniature_golf'],
    ['leisure', 'amusement_arcade'], ['leisure', 'escape_game'],
    ['leisure', 'climbing'], ['sport', 'climbing'],
    ['sport', 'bouldering'], ['leisure', 'climbing_adventure'],
    ['leisure', 'swimming_pool'], ['leisure', 'water_park'],
    ['leisure', 'spa'], ['amenity', 'spa'],
    ['leisure', 'sauna'], ['amenity', 'public_bath'], ['leisure', 'beach_resort'],
    ['leisure', 'sports_centre'], ['leisure', 'fitness_centre'],
    ['leisure', 'ice_rink'], ['leisure', 'trampoline_park'],
    ['leisure', 'adventure_park'], ['leisure', 'horse_riding'],
    ['leisure', 'dance'], ['leisure', 'fitness_station'],
    ['leisure', 'pitch'], ['leisure', 'park'], ['leisure', 'garden'],
    ['leisure', 'playground'], ['leisure', 'beach_resort'],
    ['shop', 'sports'], ['amenity', 'pottery'], ['craft', 'pottery'],
    ['amenity', 'cooking_school'], ['amenity', 'dancing_school'],
    ['sport', 'yoga'], ['sport', 'tennis'], ['sport', 'soccer'],
    ['sport', 'basketball'], ['sport', 'badminton'], ['sport', 'squash'],
    ['sport', 'table_tennis'], ['sport', 'darts'], ['sport', 'billiards'],
    ['sport', 'archery'], ['sport', 'shooting'],
    ['sport', 'go_kart'], ['sport', 'paintball'], ['sport', 'laser_tag'],
    ['sport', 'surfing'], ['sport', 'kitesurfing'], ['sport', 'sailing'],
    ['sport', 'canoe'], ['sport', 'rowing'],
  ],
  nightlife: [
    ['amenity', 'bar'], ['amenity', 'pub'], ['amenity', 'nightclub'],
    ['amenity', 'biergarten'], ['amenity', 'casino'], ['amenity', 'karaoke_box'],
    ['amenity', 'stripclub'], ['amenity', 'gambling'],
    ['amenity', 'events_venue'], ['amenity', 'social_club'],
    ['shop', 'shisha'], ['amenity', 'shisha'],
  ],
  food: [
    ['amenity', 'restaurant'], ['amenity', 'cafe'], ['amenity', 'fast_food'],
    ['amenity', 'ice_cream'], ['amenity', 'food_court'],
    ['shop', 'bakery'], ['shop', 'pastry'], ['shop', 'deli'],
    ['shop', 'confectionery'], ['shop', 'coffee'],
  ],
  wellness: [
    ['leisure', 'spa'], ['amenity', 'spa'], ['leisure', 'sauna'],
    ['amenity', 'public_bath'], ['shop', 'massage'], ['amenity', 'massage'],
    ['sport', 'yoga'], ['sport', 'pilates'], ['leisure', 'fitness_centre'],
  ],
  outdoor: [
    ['leisure', 'park'], ['leisure', 'garden'], ['leisure', 'nature_reserve'],
    ['natural', 'beach'], ['tourism', 'viewpoint'], ['tourism', 'picnic_site'],
    ['leisure', 'marina'], ['leisure', 'common'],
  ],
  sport_action: [
    ['sport', 'go_kart'], ['sport', 'paintball'], ['sport', 'laser_tag'],
    ['sport', 'billiards'], ['sport', 'darts'], ['sport', 'climbing'],
    ['sport', 'bouldering'], ['leisure', 'trampoline_park'], ['leisure', 'adventure_park'],
    ['leisure', 'amusement_arcade'], ['leisure', 'escape_game'], ['leisure', 'bowling_alley'],
    ['leisure', 'miniature_golf'], ['leisure', 'ice_rink'], ['leisure', 'horse_riding'],
    ['sport', 'surfing'], ['sport', 'sailing'], ['sport', 'skateboard'], ['sport', 'archery'],
  ],
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildQuery(lat: number, lng: number, radiusM: number, tags: Array<[string, string]>): string {
  const r = Math.min(radiusM, 50000);
  const clauses = tags
    .flatMap(([k, v]) => [
      `node["${k}"="${v}"](around:${r},${lat},${lng});`,
      `way["${k}"="${v}"](around:${r},${lat},${lng});`,
    ])
    .join('\n    ');

  return `[out:json][timeout:25];(\n    ${clauses}\n  );out center body 200;`;
}

function chunkTags(tags: Array<[string, string]>, chunkSize = OVERPASS_CHUNK_SIZE): Array<Array<[string, string]>> {
  const deduped = Array.from(new Map(tags.map((tag) => [tag.join(':'), tag])).values());
  const chunks: Array<Array<[string, string]>> = [];

  for (let i = 0; i < deduped.length; i += chunkSize) {
    chunks.push(deduped.slice(i, i + chunkSize));
  }

  return chunks;
}

async function fetchOverpass(query: string, label: string): Promise<any> {
  const errors: string[] = [];

  for (const mirror of OVERPASS_MIRRORS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 25000);
      const resp = await fetch(mirror, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': OVERPASS_USER_AGENT,
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (resp.ok) {
        const data = await resp.json();
        // Mirrors answer 200 for bans too; only an elements array is a result.
        if (!Array.isArray(data?.elements)) throw new Error('refused: no elements');
        console.log(`✅ overpass ${label}: mirror ok`, mirror, `(${data?.elements?.length ?? 0} elements)`);
        return data;
      }

      const responseText = await resp.text();
      errors.push(`${mirror}: HTTP ${resp.status}`);
      console.warn(`⚠️ overpass ${label}:`, mirror, `HTTP ${resp.status}`, responseText.slice(0, 120));
      if (resp.status === 429 || resp.status >= 500) continue;
      throw new Error(`Overpass HTTP ${resp.status}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      errors.push(`${mirror}: ${message}`);
      console.warn(`⚠️ overpass ${label}:`, mirror, message);
      continue;
    }
  }

  console.error(`🔴 overpass ${label}: all mirrors failed`, errors.join(' | '));
  return null;
}

async function fetchOverpassAdaptive(
  lat: number,
  lng: number,
  radiusM: number,
  tags: Array<[string, string]>,
  label: string,
  depth = 0,
): Promise<any[]> {
  const query = buildQuery(lat, lng, radiusM, tags);
  const data = await fetchOverpass(query, `${label}/d${depth}/t${tags.length}`);
  if (data) return (data.elements ?? []) as any[];

  if (tags.length <= 2) {
    console.warn(`⚠️ overpass ${label}: giving up on tiny chunk`, tags);
    return [];
  }

  const mid = Math.ceil(tags.length / 2);
  await sleep(OVERPASS_REQUEST_DELAY_MS);
  const left = await fetchOverpassAdaptive(lat, lng, radiusM, tags.slice(0, mid), `${label}-a`, depth + 1);
  await sleep(OVERPASS_REQUEST_DELAY_MS);
  const right = await fetchOverpassAdaptive(lat, lng, radiusM, tags.slice(mid), `${label}-b`, depth + 1);
  return [...left, ...right];
}

async function fetchOverpassBatched(
  lat: number,
  lng: number,
  radiusM: number,
  tags: Array<[string, string]>,
  category: CategoryId,
  startChunk = 0,
  deadline = Number.POSITIVE_INFINITY,
): Promise<{ elements: any[]; nextChunk: number; done: boolean }> {
  const merged: any[] = [];
  const seen = new Set<string>();
  const tagChunks = chunkTags(tags);
  let nextChunk = startChunk;

  for (const [index, chunk] of tagChunks.entries()) {
    if (index < startChunk) continue;
    if (Date.now() > deadline) {
      console.log(`⏸️ ${category}: time budget reached at chunk ${index}`);
      return { elements: merged, nextChunk: index, done: false };
    }

    const elements = await fetchOverpassAdaptive(lat, lng, radiusM, chunk, `${category}:${index + 1}`);

    for (const el of elements) {
      const key = `${el.type ?? 'unknown'}:${el.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(el);
    }

    nextChunk = index + 1;
    await sleep(OVERPASS_REQUEST_DELAY_MS);
  }

  return { elements: merged, nextChunk, done: true };
}

function categoryFromTags(tags: Record<string, string>): { cuisine: string; tags: string[] } {
  const a = tags.amenity, l = tags.leisure, t = tags.tourism, s = tags.sport, h = tags.historic;
  const c = tags.craft, b = tags.building, sh = tags.shop;
  // Culture (tourism)
  if (t === 'museum') return { cuisine: 'Museum', tags: ['museum', 'cultural', 'arts-entertainment', 'art', 'kunst', 'daytime'] };
  if (t === 'gallery') return { cuisine: 'Gallery', tags: ['gallery', 'galerie', 'art gallery', 'cultural', 'arts-entertainment'] };
  if (t === 'aquarium') return { cuisine: 'Aquarium', tags: ['aquarium', 'cultural', 'arts-entertainment', 'family', 'daytime'] };
  if (t === 'zoo') return { cuisine: 'Zoo', tags: ['zoo', 'tierpark', 'cultural', 'family', 'daytime'] };
  if (t === 'theme_park') return { cuisine: 'Theme Park', tags: ['theme park', 'amusement park', 'family', 'fun', 'active'] };
  if (t === 'attraction') return { cuisine: 'Attraction', tags: ['attraction', 'sightseeing', 'cultural', 'tourism'] };
  if (t === 'artwork') return { cuisine: 'Public Art', tags: ['artwork', 'street art', 'cultural', 'art'] };
  if (t === 'viewpoint') return { cuisine: 'Viewpoint', tags: ['viewpoint', 'aussichtspunkt', 'sightseeing', 'romantic'] };
  // Culture (amenity)
  if (a === 'theatre') return { cuisine: 'Theater', tags: ['theatre', 'theater', 'cultural', 'arts-entertainment', 'evening'] };
  if (a === 'cinema') return { cuisine: 'Cinema', tags: ['cinema', 'kino', 'entertainment', 'arts-entertainment', 'evening'] };
  if (a === 'arts_centre') return { cuisine: 'Arts Centre', tags: ['arts-entertainment', 'cultural', 'kunst'] };
  if (a === 'concert_hall') return { cuisine: 'Concert Hall', tags: ['concert hall', 'konzerthaus', 'cultural', 'arts-entertainment', 'evening'] };
  if (a === 'planetarium') return { cuisine: 'Planetarium', tags: ['planetarium', 'cultural', 'arts-entertainment'] };
  if (a === 'library') return { cuisine: 'Library', tags: ['library', 'cultural', 'quiet'] };
  if (a === 'exhibition_centre') return { cuisine: 'Exhibition', tags: ['exhibition', 'ausstellung', 'cultural', 'arts-entertainment'] };
  if (a === 'community_centre') return { cuisine: 'Community Centre', tags: ['community centre', 'kulturzentrum', 'cultural'] };
  if (a === 'studio') return { cuisine: 'Studio', tags: ['studio', 'cultural', 'arts-entertainment'] };
  // Culture (historic / building)
  if (h === 'monument' || h === 'castle') return { cuisine: 'Historic', tags: ['historic', 'cultural', 'sightseeing'] };
  if (h === 'memorial') return { cuisine: 'Memorial', tags: ['memorial', 'historic', 'cultural', 'sightseeing'] };
  if (h === 'ruins' || h === 'archaeological_site') return { cuisine: 'Historic Site', tags: ['ruins', 'historic', 'cultural', 'sightseeing'] };
  if (h === 'church' || b === 'cathedral' || b === 'church') return { cuisine: 'Church', tags: ['church', 'kirche', 'historic', 'cultural', 'sightseeing'] };
  // Activities (leisure)
  if (l === 'bowling_alley') return { cuisine: 'Bowling', tags: ['bowling', 'bowling-alley', 'active', 'fun'] };
  if (l === 'miniature_golf') return { cuisine: 'Mini Golf', tags: ['mini golf', 'minigolf', 'active', 'fun'] };
  if (l === 'amusement_arcade') return { cuisine: 'Arcade', tags: ['arcade', 'fun', 'active'] };
  if (l === 'escape_game') return { cuisine: 'Escape Room', tags: ['escape room', 'escape-room', 'fun', 'active'] };
  if (l === 'climbing' || (l as string) === 'climbing_adventure' || s === 'climbing' || s === 'bouldering') return { cuisine: 'Climbing', tags: ['climbing', 'bouldering', 'klettern', 'kletterhalle', 'boulderhalle', 'active', 'sport'] };
  if (l === 'swimming_pool' || l === 'water_park') return { cuisine: 'Swimming', tags: ['swimming', 'aquapark', 'active'] };
  if (l === 'spa' || a === 'spa' || (l as string) === 'sauna' || a === 'public_bath') return { cuisine: 'Spa & Wellness', tags: ['spa', 'sauna', 'wellness', 'therme', 'relaxing'] };
  if ((l as string) === 'beach_resort') return { cuisine: 'Beach Resort', tags: ['beach', 'strand', 'relaxing'] };
  if (l === 'sports_centre' || l === 'fitness_centre') return { cuisine: 'Sport', tags: ['sport', 'active', 'fitness'] };
  if (l === 'ice_rink') return { cuisine: 'Ice Rink', tags: ['ice skating', 'eislaufen', 'active', 'fun'] };
  if (l === 'trampoline_park') return { cuisine: 'Trampoline Park', tags: ['trampoline', 'trampolinhalle', 'active', 'fun'] };
  if ((l as string) === 'adventure_park') return { cuisine: 'Adventure Park', tags: ['adventure park', 'kletterpark', 'active', 'fun', 'outdoor'] };
  if ((l as string) === 'horse_riding') return { cuisine: 'Horse Riding', tags: ['horse riding', 'reiten', 'active', 'outdoor'] };
  if ((l as string) === 'dance' || a === 'dancing_school') return { cuisine: 'Dance', tags: ['dance', 'tanzschule', 'active', 'social'] };
  if ((l as string) === 'park' || (l as string) === 'garden') return { cuisine: 'Park', tags: ['park', 'garden', 'outdoor', 'relaxing', 'walk'] };
  // Activities (craft / amenity workshops)
  if (c === 'pottery' || (a as string) === 'pottery') return { cuisine: 'Pottery', tags: ['pottery', 'töpfern', 'crafts', 'creative', 'workshop'] };
  if (a === 'cooking_school') return { cuisine: 'Cooking School', tags: ['cooking school', 'kochkurs', 'workshop', 'creative'] };
  // Activities (sport)
  if (s === 'yoga') return { cuisine: 'Yoga', tags: ['yoga', 'wellness', 'relaxing', 'active'] };
  if (s === 'tennis' || s === 'badminton' || s === 'squash' || s === 'table_tennis') return { cuisine: 'Racquet Sport', tags: [s, 'sport', 'active'] };
  if (s === 'darts' || s === 'billiards') return { cuisine: 'Pub Sport', tags: [s, 'fun', 'social', 'pub'] };
  if (s === 'surfing' || s === 'kitesurfing' || s === 'sailing' || s === 'canoe' || s === 'rowing') return { cuisine: 'Watersport', tags: [s, 'watersport', 'active', 'outdoor'] };
  if (s === 'go_kart') return { cuisine: 'Go-Kart', tags: ['kart', 'go-kart', 'active', 'fun'] };
  if (s === 'paintball') return { cuisine: 'Paintball', tags: ['paintball', 'active', 'fun'] };
  if (s === 'laser_tag') return { cuisine: 'Laser Tag', tags: ['lasertag', 'laser tag', 'active', 'fun'] };
  // Nightlife
  if (a === 'bar') return { cuisine: 'Bar', tags: ['bar', 'evening', 'drinks', 'nightlife', 'cocktails'] };
  if (a === 'pub') return { cuisine: 'Pub', tags: ['pub', 'evening', 'drinks', 'nightlife'] };
  if (a === 'nightclub') return { cuisine: 'Nightclub', tags: ['nightclub', 'nightlife', 'party', 'lively', 'late night'] };
  if (a === 'biergarten') return { cuisine: 'Biergarten', tags: ['biergarten', 'outdoor seating', 'evening'] };
  if (a === 'casino' || (a as string) === 'gambling') return { cuisine: 'Casino', tags: ['casino', 'nightlife', 'late night'] };
  if (a === 'karaoke_box') return { cuisine: 'Karaoke', tags: ['karaoke', 'nightlife', 'lively'] };
  if ((a as string) === 'stripclub') return { cuisine: 'Adult Club', tags: ['adult', 'nightlife', 'late night'] };
  if ((a as string) === 'events_venue' || (a as string) === 'social_club') return { cuisine: 'Events Venue', tags: ['events', 'nightlife', 'party'] };
  if (sh === 'shisha' || (a as string) === 'shisha') return { cuisine: 'Shisha Bar', tags: ['shisha', 'shishabar', 'hookah', 'nightlife', 'evening'] };
  // Food & drink
  if (a === 'restaurant') {
    const kitchen = (tags.cuisine || '').split(';')[0].replace(/_/g, ' ').trim();
    return {
      cuisine: kitchen ? kitchen.charAt(0).toUpperCase() + kitchen.slice(1) : 'Restaurant',
      tags: ['restaurant', 'food', 'dining', 'essen', ...(kitchen ? [kitchen] : [])],
    };
  }
  if (a === 'cafe') return { cuisine: 'Café', tags: ['cafe', 'café', 'coffee', 'food', 'brunch', 'daytime'] };
  if (a === 'fast_food') return { cuisine: 'Fast Food', tags: ['fast-food-restaurant', 'food', 'casual'] };
  if (a === 'ice_cream') return { cuisine: 'Ice Cream', tags: ['ice_cream', 'eisdiele', 'food', 'dessert'] };
  if ((a as string) === 'food_court') return { cuisine: 'Food Court', tags: ['food', 'street food', 'casual'] };
  if (sh === 'bakery' || sh === 'pastry' || sh === 'confectionery') return { cuisine: 'Bakery', tags: ['bakery', 'food', 'brunch', 'dessert'] };
  if (sh === 'deli') return { cuisine: 'Deli', tags: ['deli', 'food', 'casual'] };
  if (sh === 'coffee') return { cuisine: 'Coffee Shop', tags: ['coffee', 'cafe', 'food', 'daytime'] };
  // Wellness
  if (sh === 'massage' || (a as string) === 'massage') return { cuisine: 'Massage', tags: ['massage', 'wellness', 'relaxing', 'entspannung'] };
  if (s === 'pilates') return { cuisine: 'Pilates', tags: ['pilates', 'wellness', 'active', 'relaxing'] };
  // Nature & outdoor
  if ((l as string) === 'nature_reserve' || tags.natural === 'beach' || (l as string) === 'common') {
    return {
      cuisine: tags.natural === 'beach' ? 'Beach' : 'Nature Spot',
      tags: ['nature', 'outdoor', 'natur', 'relaxing', 'walk', ...(tags.natural === 'beach' ? ['beach', 'strand'] : [])],
    };
  }
  if ((t as string) === 'picnic_site') return { cuisine: 'Nature Spot', tags: ['picnic', 'outdoor', 'nature', 'relaxing'] };
  if ((l as string) === 'marina') return { cuisine: 'Marina', tags: ['marina', 'hafen', 'outdoor', 'waterfront', 'romantic'] };
  // Sport & action
  if (s === 'skateboard') return { cuisine: 'Sport & Action', tags: ['skateboard', 'skatepark', 'active', 'sport', 'outdoor'] };
  return { cuisine: 'Venue', tags: [] };
}

function buildAddress(tags: Record<string, string>): string {
  const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
  const city = [tags['addr:postcode'], tags['addr:city']].filter(Boolean).join(' ');
  if (street && city) return `${street}, ${city}`;
  return street || city || '';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );

    // Auth: only admins
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { data: roleRow } = await supabase
      .from('user_roles').select('role')
      .eq('user_id', userData.user.id).eq('role', 'admin').maybeSingle();
    if (!roleRow) {
      return new Response(JSON.stringify({ error: 'Admin role required' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const lat = Number(body.latitude);
    const lng = Number(body.longitude);
    const radiusKm = Math.min(Math.max(Number(body.radius_km ?? 25), 1), 50);
    const requested: CategoryId[] = Array.isArray(body.categories) && body.categories.length > 0
      ? body.categories.filter((c: string) => (VALID_CATEGORIES as string[]).includes(c)) as CategoryId[]
      : ['culture', 'activity', 'nightlife'];

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return new Response(JSON.stringify({ error: 'latitude and longitude required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const radiusM = radiusKm * 1000;
    const summary: Record<string, { fetched: number; saved: number }> = {};
    let grandTotal = 0;

    // Overpass is slow; stay well inside the edge function wall-clock limit and
    // hand a resume cursor back to the caller instead of dying with WORKER_ERROR.
    const deadline = Date.now() + 55_000;
    const startChunkRaw = Number(body.chunk_offset ?? 0);
    let startChunk = Number.isFinite(startChunkRaw) && startChunkRaw > 0 ? Math.floor(startChunkRaw) : 0;
    let resume: { category: CategoryId; chunk_offset: number; categories: CategoryId[] } | null = null;

    for (const [catIndex, category] of requested.entries()) {
      const tagChunks = chunkTags(CATEGORY_TAGS[category]);
      const batch = await fetchOverpassBatched(
        lat, lng, radiusM, CATEGORY_TAGS[category], category, startChunk, deadline,
      );
      const elements = batch.elements;
      startChunk = 0; // offset only applies to the first processed category

      const venues = elements
        .filter((el) => el.tags?.name)
        .map((el) => {
          const tags = el.tags || {};
          const venueLat = el.lat ?? el.center?.lat;
          const venueLon = el.lon ?? el.center?.lon;
          const meta = categoryFromTags(tags);
          const address = buildAddress(tags);
          // Fallback chain so we never violate the NOT NULL address column
          const fallbackAddress =
            address
            || [tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', ')
            || tags['addr:city']
            || tags['addr:suburb']
            || tags['is_in:city']
            || tags['is_in']
            || tags.name; // last-resort: use the venue name itself
          return {
            id: `osm_${el.id}`,
            name: tags.name,
            address: fallbackAddress,
            latitude: venueLat,
            longitude: venueLon,
            cuisine_type: meta.cuisine,
            price_range: '$$',
            rating: null as number | null,
            description: tags.description || tags.note || '',
            phone: tags.phone || tags['contact:phone'] || '',
            website: tags.website || tags['contact:website'] || tags.url || '',
            tags: meta.tags,
            source: 'openstreetmap',
            is_active: true,
            updated_at: new Date().toISOString(),
          };
        })
        // Require coordinates + a non-empty address (NOT NULL constraint)
        .filter((v) => v.latitude && v.longitude && v.address);

      let saved = 0;
      for (let i = 0; i < venues.length; i += 100) {
        const chunk = venues.slice(i, i + 100);
        const { error } = await supabase.from('venues').upsert(chunk, { onConflict: 'id' });
        if (!error) saved += chunk.length;
        else console.error(`backfill chunk error (${category}):`, error.message);
      }

      summary[category] = { fetched: venues.length, saved };
      grandTotal += saved;
      console.log(`✅ backfill ${category}: ${saved}/${venues.length} (queries: ${tagChunks.length})`);

      if (!batch.done) {
        resume = {
          category,
          chunk_offset: batch.nextChunk,
          categories: requested.slice(catIndex),
        };
        break;
      }

      if (Date.now() > deadline && catIndex < requested.length - 1) {
        resume = {
          category: requested[catIndex + 1],
          chunk_offset: 0,
          categories: requested.slice(catIndex + 1),
        };
        break;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        location: { latitude: lat, longitude: lng, radius_km: radiusKm },
        total_saved: grandTotal,
        per_category: summary,
        done: !resume,
        resume,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('🔴 backfill-activities error:', msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});