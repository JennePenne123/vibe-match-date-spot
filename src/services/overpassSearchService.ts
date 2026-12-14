/**
 * Client-side Overpass API (OpenStreetMap) search — completely free, no API key needed.
 * Bypasses edge functions by calling Overpass directly and saving to Supabase.
 */
import { supabase } from '@/integrations/supabase/client';
import type { SituationalCategoryId } from '@/lib/situationalCategories';

/**
 * OSM tags grouped by situational category. When the user picks a Quick-Action
 * on Home, we pull these tags PLUS the standard restaurant set so the database
 * gets enriched with culture / activity / nightlife venues for that area.
 *
 * Each entry is an OSM `key=value` selector. We always query both `node` and
 * `way` (for buildings).
 */
const CATEGORY_OSM_TAGS: Record<SituationalCategoryId, Array<[string, string]>> = {
  food: [
    // food is the default coverage — no extras needed
  ],
  culture: [
    ['tourism', 'museum'],
    ['tourism', 'gallery'],
    ['tourism', 'artwork'],
    ['amenity', 'theatre'],
    ['amenity', 'cinema'],
    ['amenity', 'arts_centre'],
    ['amenity', 'concert_hall'],
    ['amenity', 'planetarium'],
    ['amenity', 'library'],
    ['historic', 'monument'],
    ['historic', 'castle'],
  ],
  activity: [
    ['leisure', 'bowling_alley'],
    ['leisure', 'miniature_golf'],
    ['leisure', 'amusement_arcade'],
    ['leisure', 'escape_game'],
    ['leisure', 'climbing'],
    ['sport', 'climbing'],
    ['leisure', 'swimming_pool'],
    ['leisure', 'water_park'],
    ['leisure', 'spa'],
    ['amenity', 'spa'],
    ['leisure', 'sports_centre'],
    ['leisure', 'fitness_centre'],
    ['leisure', 'ice_rink'],
    ['sport', 'go_kart'],
    ['sport', 'paintball'],
    ['sport', 'laser_tag'],
    ['leisure', 'trampoline_park'],
  ],
  nightlife: [
    ['amenity', 'bar'],
    ['amenity', 'pub'],
    ['amenity', 'nightclub'],
    ['amenity', 'biergarten'],
    ['amenity', 'casino'],
    ['amenity', 'stripclub'],
    ['amenity', 'karaoke_box'],
    ['leisure', 'adult_gaming_centre'],
  ],
  wellness: [
    ['leisure', 'spa'],
    ['amenity', 'spa'],
    ['leisure', 'sauna'],
    ['amenity', 'public_bath'],
    ['sport', 'yoga'],
    ['sport', 'pilates'],
    ['leisure', 'fitness_centre'],
    ['shop', 'massage'],
  ],
  outdoor: [
    ['leisure', 'park'],
    ['leisure', 'garden'],
    ['leisure', 'nature_reserve'],
    ['natural', 'beach'],
    ['tourism', 'viewpoint'],
    ['leisure', 'picnic_table'],
    ['leisure', 'marina'],
    ['leisure', 'common'],
  ],
  sport_action: [
    ['sport', 'go_kart'],
    ['sport', 'paintball'],
    ['sport', 'laser_tag'],
    ['leisure', 'trampoline_park'],
    ['sport', 'billiards'],
    ['sport', 'darts'],
    ['sport', 'climbing'],
    ['leisure', 'escape_game'],
    ['sport', 'archery'],
    ['sport', 'skateboard'],
  ],
};

/**
 * Map a user-selected `preferred_venue_types` id (e.g. "mini_golf", "bowling")
 * to the set of OSM selectors that should be queried so the user actually gets
 * results for that activity, even outside the situational quick-action flow.
 */
const VENUE_TYPE_OSM_TAGS: Record<string, Array<[string, string]>> = {
  mini_golf: [['leisure', 'miniature_golf']],
  bowling: [['leisure', 'bowling_alley']],
  arcade: [['leisure', 'amusement_arcade']],
  escape_room: [['leisure', 'escape_game']],
  climbing: [['leisure', 'climbing'], ['sport', 'climbing']],
  swimming: [['leisure', 'swimming_pool'], ['leisure', 'water_park']],
  spa_wellness: [['leisure', 'spa'], ['amenity', 'spa']],
  museum: [['tourism', 'museum']],
  gallery: [['tourism', 'gallery']],
  theater_venue: [['amenity', 'theatre']],
  cinema: [['amenity', 'cinema']],
  concert_hall: [['amenity', 'concert_hall']],
  karaoke: [['amenity', 'karaoke_box']],
  comedy_club: [['amenity', 'theatre']],
  live_music: [['amenity', 'concert_hall'], ['amenity', 'nightclub']],
  // Wellness & Entspannung
  sauna: [['leisure', 'sauna'], ['leisure', 'spa']],
  thermal_bath: [['amenity', 'public_bath'], ['leisure', 'spa']],
  yoga_studio: [['sport', 'yoga'], ['sport', 'pilates']],
  massage: [['shop', 'massage'], ['amenity', 'spa']],
  // Natur & Outdoor
  park: [['leisure', 'park'], ['leisure', 'common']],
  beach: [['natural', 'beach']],
  viewpoint: [['tourism', 'viewpoint']],
  nature_reserve: [['leisure', 'nature_reserve']],
  garden: [['leisure', 'garden']],
  marina: [['leisure', 'marina']],
  // Sport & Action
  go_kart: [['sport', 'go_kart']],
  paintball: [['sport', 'paintball']],
  laser_tag: [['sport', 'laser_tag']],
  trampoline_park: [['leisure', 'trampoline_park']],
  billiards: [['sport', 'billiards'], ['sport', 'darts']],
  bouldering: [['sport', 'climbing'], ['leisure', 'climbing']],
};

const CUISINE_TO_OSM: Record<string, string[]> = {
  'Italian': ['italian', 'pizza'],
  'Pizza': ['pizza'],
  'Asian': ['asian', 'chinese', 'japanese', 'thai', 'vietnamese', 'korean'],
  'Chinese': ['chinese'],
  'Japanese': ['japanese', 'sushi'],
  'Thai': ['thai'],
  'Mexican': ['mexican', 'tex-mex'],
  'American': ['american', 'burger'],
  'Cafe': ['coffee_shop'],
  'Coffee': ['coffee_shop'],
  'French': ['french'],
  'Indian': ['indian', 'curry'],
  'Mediterranean': ['mediterranean', 'greek', 'turkish'],
  'Seafood': ['seafood', 'fish'],
  'Steakhouse': ['steak_house'],
  'Vegetarian': ['vegetarian', 'vegan'],
  'Burger': ['burger'],
  'German': ['german'],
  'Korean': ['korean'],
  'Vietnamese': ['vietnamese'],
  'Greek': ['greek'],
  'Turkish': ['turkish', 'kebab'],
  'Spanish': ['spanish', 'tapas'],
};

const EXCLUDED_TYPES = new Set([
  'supermarket', 'convenience', 'fuel', 'car_rental', 'bicycle_rental',
  'pharmacy', 'bank', 'atm', 'post_office', 'hospital', 'clinic',
  'dentist', 'veterinary', 'car_wash', 'car_repair', 'laundry',
]);

function buildOverpassQuery(
  lat: number,
  lng: number,
  radius: number,
  limit: number,
  categoryId: SituationalCategoryId | null,
  secondaryCategoryId: SituationalCategoryId | null,
  extraVenueTypes: string[] = [],
): string {
  const r = Math.min(radius, 25000);

  // A non-food intent is only active when the user explicitly picked a
  // culture / activity / nightlife quick-action. Preference-based venue types
  // alone must NOT drop the food baseline (the user may still want dinner).
  const nonFoodActive = [categoryId, secondaryCategoryId].some(
    (id) => !!id && id !== 'food',
  );

  // Food baseline. In non-food mode it is INTENTIONALLY dropped: Overpass
  // returns elements ordered by id (not by selector) and caps the response at
  // `limit`. In a city centre restaurants outnumber museums/theatres ~20:1, so
  // keeping the baseline floods the budget with food venues and the downstream
  // situational hard filter is left with (almost) nothing.
  const baseSelectors: Array<[string, string]> = nonFoodActive
    ? []
    : [
        ['amenity', 'restaurant'],
        ['amenity', 'cafe'],
        ['amenity', 'bar'],
      ];

  // Active categories (primary + optional secondary) get their full OSM tag
  // set queried as both node and way. Deduplicated so the OR doesn't repeat.
  const activeCategoryTags = new Map<string, [string, string]>();
  for (const id of [categoryId, secondaryCategoryId]) {
    if (!id) continue;
    for (const tag of CATEGORY_OSM_TAGS[id] ?? []) {
      activeCategoryTags.set(`${tag[0]}=${tag[1]}`, tag);
    }
  }

  // User-selected niche venue types (mini_golf, bowling, museum, ...) — these
  // come from the Preferences wizard and must be queried regardless of which
  // (if any) situational quick-action is active.
  for (const vt of extraVenueTypes) {
    for (const tag of VENUE_TYPE_OSM_TAGS[vt] ?? []) {
      activeCategoryTags.set(`${tag[0]}=${tag[1]}`, tag);
    }
  }

  // When NO category is active, keep the legacy "broad culture+nightlife"
  // baseline so generic searches still surface a museum or club nearby.
  const fallbackSelectors: Array<[string, string]> =
    categoryId || secondaryCategoryId || extraVenueTypes.length > 0
      ? []
      : [
          ['amenity', 'theatre'],
          ['tourism', 'museum'],
          ['amenity', 'cinema'],
          ['leisure', 'bowling_alley'],
          ['amenity', 'nightclub'],
        ];

  const allSelectors = [
    ...baseSelectors,
    ...Array.from(activeCategoryTags.values()),
    ...fallbackSelectors,
  ];

  // Build node + way clauses for each selector
  const clauses = allSelectors
    .flatMap(([k, v]) => [
      `node["${k}"="${v}"](around:${r},${lat},${lng});`,
      `way["${k}"="${v}"](around:${r},${lat},${lng});`,
    ])
    .join('\n    ');

  return `[out:json][timeout:25];(
    ${clauses}
  );out center body ${limit};`;
}

function extractCuisineType(tags: Record<string, string>): string {
  if (tags.cuisine) {
    const first = tags.cuisine.split(';')[0].trim();
    return first.charAt(0).toUpperCase() + first.slice(1).replace(/_/g, ' ');
  }
  if (tags.amenity === 'cafe') return 'Café';
  if (tags.amenity === 'bar') return 'Bar';
  if (tags.amenity === 'pub') return 'Pub';
  if (tags.amenity === 'biergarten') return 'Biergarten';
  if (tags.amenity === 'fast_food') return 'Fast Food';
  if (tags.tourism === 'museum') return 'Museum';
  if (tags.tourism === 'gallery') return 'Gallery';
  if (tags.amenity === 'theatre') return 'Theater';
  if (tags.amenity === 'cinema') return 'Cinema';
  if (tags.amenity === 'concert_hall') return 'Concert Hall';
  if (tags.amenity === 'arts_centre') return 'Arts Centre';
  if (tags.amenity === 'planetarium') return 'Planetarium';
  if (tags.amenity === 'library') return 'Library';
  if (tags.historic === 'monument' || tags.historic === 'castle') return 'Historic';
  if (tags.leisure === 'bowling_alley') return 'Bowling';
  if (tags.leisure === 'miniature_golf') return 'Mini Golf';
  if (tags.leisure === 'amusement_arcade') return 'Arcade';
  if (tags.leisure === 'escape_game') return 'Escape Room';
  if (tags.leisure === 'climbing' || tags.sport === 'climbing') return 'Climbing';
  if (tags.leisure === 'swimming_pool' || tags.leisure === 'water_park') return 'Swimming';
  if (tags.leisure === 'spa' || tags.amenity === 'spa') return 'Spa & Wellness';
  if (tags.leisure === 'ice_rink') return 'Ice Rink';
  if (tags.leisure === 'trampoline_park') return 'Trampoline Park';
  if (tags.sport === 'go_kart') return 'Go-Kart';
  if (tags.sport === 'paintball') return 'Paintball';
  if (tags.sport === 'laser_tag') return 'Laser Tag';
  if (tags.amenity === 'nightclub') return 'Nightclub';
  if (tags.amenity === 'casino') return 'Casino';
  if (tags.amenity === 'karaoke_box') return 'Karaoke';
  return 'Restaurant';
}

function buildAddress(tags: Record<string, string>): string {
  const parts = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean);
  const cityParts = [tags['addr:postcode'], tags['addr:city']].filter(Boolean);
  if (parts.length > 0 && cityParts.length > 0) return `${parts.join(' ')}, ${cityParts.join(' ')}`;
  if (parts.length > 0) return parts.join(' ');
  if (cityParts.length > 0) return cityParts.join(' ');
  return tags.name || 'Address unknown';
}

function extractTags(tags: Record<string, string>): string[] {
  const result: string[] = [];
  
  // Basic type tags
  if (tags.cuisine) result.push(...tags.cuisine.split(';').map(c => c.trim().replace(/_/g, ' ')));
  if (tags.amenity) result.push(tags.amenity.replace(/_/g, ' '));
  if (tags.leisure) result.push(tags.leisure.replace(/_/g, ' '));
  if (tags.tourism) result.push(tags.tourism.replace(/_/g, ' '));

  // Dietary tags — critical for scoring
  if (tags['diet:vegan'] === 'yes' || tags['diet:vegan'] === 'only') result.push('vegan');
  if (tags['diet:vegetarian'] === 'yes' || tags['diet:vegetarian'] === 'only') result.push('vegetarian');
  if (tags['diet:gluten_free'] === 'yes') result.push('gluten free');
  if (tags['diet:halal'] === 'yes') result.push('halal');
  if (tags['diet:kosher'] === 'yes') result.push('kosher');
  if (tags['diet:lactose_free'] === 'yes') result.push('lactose free');

  // Seating & atmosphere — maps to vibes
  if (tags.outdoor_seating === 'yes') result.push('outdoor seating', 'terrasse');
  if (tags.indoor_seating === 'yes') result.push('indoor');
  if (tags.beer_garden === 'yes' || tags.biergarten === 'yes') result.push('biergarten', 'outdoor seating');

  // Vibe inference from amenity type
  const amenity = tags.amenity || '';
  const cuisine = (tags.cuisine || '').toLowerCase();
  if (amenity === 'cafe' || amenity === 'coffee_shop') result.push('casual', 'cozy', 'gemütlich');
  if (amenity === 'bar') result.push('bar', 'evening', 'drinks', 'nightlife', 'cocktails');
  if (amenity === 'pub') result.push('pub', 'evening', 'drinks', 'nightlife');
  if (amenity === 'biergarten') result.push('biergarten', 'outdoor seating', 'evening');
  if (amenity === 'nightclub') result.push('nightclub', 'nightlife', 'party', 'lively', 'late night', 'dance club');
  if (amenity === 'casino') result.push('casino', 'nightlife', 'late night');
  if (amenity === 'karaoke_box') result.push('karaoke', 'nightlife', 'lively');
  if (amenity === 'restaurant') result.push('dining');
  if (amenity === 'fast_food') result.push('casual', 'quick');
  if (amenity === 'theatre') result.push('theatre', 'cultural', 'arts-entertainment', 'evening', 'entertainment');
  if (amenity === 'cinema') result.push('cinema', 'kino', 'entertainment', 'evening', 'arts-entertainment');
  if (amenity === 'concert_hall') result.push('concert hall', 'konzerthaus', 'cultural', 'arts-entertainment', 'evening');
  if (amenity === 'arts_centre') result.push('arts-entertainment', 'cultural', 'kunst');
  if (amenity === 'planetarium') result.push('planetarium', 'cultural', 'arts-entertainment');
  if (amenity === 'library') result.push('library', 'cultural', 'quiet');
  if (tags.tourism === 'museum') result.push('museum', 'cultural', 'art', 'kunst', 'arts-entertainment', 'daytime');
  if (tags.tourism === 'gallery') result.push('gallery', 'galerie', 'art gallery', 'kunst', 'cultural', 'arts-entertainment');
  if (tags.tourism === 'artwork') result.push('art', 'kunst', 'cultural');
  if (tags.historic === 'monument' || tags.historic === 'castle') result.push('historic', 'cultural', 'sightseeing');
  if (tags.leisure === 'bowling_alley') result.push('bowling', 'bowling-alley', 'active', 'fun', 'entertainment');
  if (tags.leisure === 'miniature_golf') result.push('mini golf', 'minigolf', 'active', 'fun');
  if (tags.leisure === 'amusement_arcade' || tags.leisure === 'adult_gaming_centre') result.push('arcade', 'fun', 'active');
  if (tags.leisure === 'escape_game') result.push('escape room', 'escape-room', 'fun', 'active');
  if (tags.leisure === 'climbing' || tags.sport === 'climbing') result.push('climbing', 'klettern', 'active', 'sport');
  if (tags.leisure === 'swimming_pool' || tags.leisure === 'water_park') result.push('swimming', 'aquapark', 'active');
  if (tags.leisure === 'spa' || tags.amenity === 'spa') result.push('spa', 'wellness', 'relaxing');
  if (tags.leisure === 'sports_centre' || tags.leisure === 'fitness_centre') result.push('sport', 'active', 'fitness');
  if (tags.leisure === 'ice_rink') result.push('ice skating', 'active', 'fun');
  if (tags.leisure === 'trampoline_park') result.push('trampoline', 'trampolin', 'active', 'fun');
  if (tags.sport === 'go_kart') result.push('kart', 'go-kart', 'active', 'fun');
  if (tags.sport === 'paintball') result.push('paintball', 'active', 'fun');
  if (tags.sport === 'laser_tag') result.push('lasertag', 'laser tag', 'active', 'fun');

  // Infer vibes from cuisine type
  if (cuisine.includes('italian') || cuisine.includes('french')) result.push('romantic');
  if (cuisine.includes('fine') || cuisine.includes('gourmet')) result.push('upscale', 'elegant');
  if (cuisine.includes('burger') || cuisine.includes('pizza') || cuisine.includes('kebab')) result.push('casual');
  if (cuisine.includes('sushi') || cuisine.includes('japanese')) result.push('trendy');
  if (cuisine.includes('indian') || cuisine.includes('thai') || cuisine.includes('vietnamese')) result.push('exotic');

  // Wheelchair / accessibility
  if (tags.wheelchair === 'yes') result.push('wheelchair accessible', 'barrierearm');
  
  // Opening hours hint for time matching
  if (tags.opening_hours) {
    const oh = tags.opening_hours.toLowerCase();
    if (oh.includes('24') || oh.includes('00:00-24:00')) result.push('late night');
    if (/\b(sa|su|so)\b/.test(oh) && /\b(10|11):00/.test(oh)) result.push('brunch');
  }

  // Stars / quality signals
  if (tags.stars || tags['cuisine:michelin']) result.push('upscale', 'fine dining');
  
  // Smoking
  if (tags.smoking === 'no' || tags.smoking === 'outside') result.push('non-smoking');

  return [...new Set(result)];
}

/**
 * Infer a more accurate price_range from OSM tags instead of defaulting to '$$'
 */
function inferPriceRange(tags: Record<string, string>): string {
  const cuisine = (tags.cuisine || '').toLowerCase();
  const amenity = tags.amenity || '';
  const name = (tags.name || '').toLowerCase();
  
  // Expensive signals
  if (cuisine.includes('fine') || cuisine.includes('gourmet') || tags.stars || 
      name.includes('sterne') || name.includes('gourmet')) return '$$$';
  if (cuisine.includes('steak') || cuisine.includes('sushi') || cuisine.includes('french')) return '$$$';
  
  // Cheap signals
  if (amenity === 'fast_food' || cuisine.includes('kebab') || cuisine.includes('döner') ||
      cuisine.includes('pizza') || amenity === 'ice_cream') return '$';
  if (cuisine.includes('burger') && !name.includes('gourmet')) return '$';
  
  // Mid-range (cafes, most restaurants)
  if (amenity === 'cafe') return '$$';
  
  return '$$';
}

export interface OverpassSearchResult {
  venues: any[];
  count: number;
  source: string;
}

// Global mirrors only: a regional mirror answers validly with zero elements elsewhere.
const OVERPASS_MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

/**
 * Overpass mirrors answer HTTP 200 even when they refuse or fail a query
 * (ban notice as JSON `{ error }`, runtime error as HTML). Only a body with
 * an `elements` array is a real answer; everything else returns null.
 */
export function parseOverpassBody(body: string): { elements: any[] } | null {
  try {
    const data = JSON.parse(body);
    return Array.isArray(data?.elements) ? data : null;
  } catch {
    return null;
  }
}

async function fetchWithMirrorRotation(query: string): Promise<any> {
  // A mirror with partial coverage answers validly with zero elements, so an
  // empty answer is only accepted once a second mirror confirms it.
  let emptyAnswer: { elements: any[] } | null = null;
  let emptyCount = 0;
  // The user is waiting on the results screen: cap the whole rotation.
  const deadline = Date.now() + 16000;
  for (const mirror of OVERPASS_MIRRORS) {
    if (Date.now() >= deadline) break;
    try {
      console.log(`🗺️ OVERPASS CLIENT: Trying ${mirror}`);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(mirror, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      const body = await response.text();
      clearTimeout(timeout);
      if (!response.ok) {
        console.warn(`⚠️ OVERPASS CLIENT: Mirror ${mirror} returned ${response.status}`);
        continue;
      }
      const data = parseOverpassBody(body);
      if (!data) {
        console.warn(`⚠️ OVERPASS CLIENT: Mirror ${mirror} refused the query: ${body.slice(0, 120)}`);
        continue;
      }
      if (data.elements.length > 0) {
        console.log(`✅ OVERPASS CLIENT: Mirror ${mirror} succeeded`);
        return data;
      }
      emptyAnswer = data;
      emptyCount += 1;
      if (emptyCount >= 2) return emptyAnswer;
    } catch (err: any) {
      console.warn(`⚠️ OVERPASS CLIENT: ${mirror} ${err?.name === 'AbortError' ? 'timed out' : 'failed'}`);
      continue;
    }
  }
  if (emptyAnswer) return emptyAnswer;
  console.error('🔴 OVERPASS CLIENT: All mirrors failed');
  return null;
}

export async function searchVenuesOverpass(
  lat: number,
  lng: number,
  radiusMeters: number = 5000,
  cuisines: string[] = [],
  limit: number = 40,
  categoryId: SituationalCategoryId | null = null,
  secondaryCategoryId: SituationalCategoryId | null = null,
  extraVenueTypes: string[] = [],
): Promise<OverpassSearchResult> {
  console.log('🗺️ OVERPASS CLIENT: Searching venues at', { lat, lng, radiusMeters, categoryId, secondaryCategoryId, extraVenueTypes });

  const nonFoodIntent = [categoryId, secondaryCategoryId].some(
    (id) => !!id && id !== 'food',
  );

  const query = buildOverpassQuery(
    lat,
    lng,
    radiusMeters,
    nonFoodIntent ? Math.min(limit * 4, 200) : Math.min(limit * 2, 80),
    categoryId,
    secondaryCategoryId,
    extraVenueTypes,
  );
  const data = await fetchWithMirrorRotation(query);

  if (!data) {
    console.warn('🔶 OVERPASS CLIENT: All mirrors unavailable, returning empty');
    return { venues: [], count: 0, source: 'openstreetmap' };
  }
  const elements = data.elements || [];
  console.log('✅ OVERPASS CLIENT: Raw results:', elements.length);

  // Filter
  const filtered = elements.filter((el: any) => {
    if (!el.tags?.name) return false;
    const shop = el.tags.shop || '';
    const amenity = el.tags.amenity || '';
    if (EXCLUDED_TYPES.has(shop) || EXCLUDED_TYPES.has(amenity)) return false;
    return true;
  });

  // Cuisine filter — but ONLY for food-style venues. Activity / culture /
  // nightlife venues don't have a cuisine tag (a museum has no "italian"
  // cuisine), so applying this filter would discard all of them.
  const osmCuisineValues = cuisines.flatMap(c => CUISINE_TO_OSM[c] || []);
  const isFoodVenue = (el: any): boolean => {
    const a = el.tags?.amenity;
    return a === 'restaurant' || a === 'cafe' || a === 'fast_food' || a === 'food_court';
  };
  let matched = filtered;
  if (osmCuisineValues.length > 0) {
    // Apply cuisine match only to food-amenity venues; keep all non-food venues
    // (museums, theatres, bars, bowling alleys, …) regardless of cuisine.
    const filteredFood = filtered.filter((el: any) => {
      if (!isFoodVenue(el)) return true;
      const venueCuisine = (el.tags.cuisine || '').toLowerCase();
      return osmCuisineValues.some(c => venueCuisine.includes(c));
    });
    // Only commit to the cuisine narrowing if it left enough food venues —
    // otherwise fall back to the unfiltered set so we don't strand the user.
    const foodAfter = filteredFood.filter(isFoodVenue).length;
    if (foodAfter >= 3 || filteredFood.length === filtered.length) {
      matched = filteredFood;
    }
  }

  // In non-food mode, make sure culture / activity / nightlife venues survive
  // the `slice(0, limit)` even if a few food venues slipped into the result.
  if (nonFoodIntent) {
    matched = [
      ...matched.filter((el: any) => !isFoodVenue(el)),
      ...matched.filter((el: any) => isFoodVenue(el)),
    ];
  }

  const venues = matched.slice(0, limit).map((el: any) => {
    const tags = el.tags || {};
    const venueLat = el.lat || el.center?.lat;
    const venueLon = el.lon || el.center?.lon;

    return {
      id: `osm_${el.id}`,
      name: tags.name,
      address: buildAddress(tags),
      latitude: venueLat,
      longitude: venueLon,
      cuisine_type: extractCuisineType(tags),
      price_range: inferPriceRange(tags),
      rating: null,
      description: tags.description || tags.note || '',
      phone: tags.phone || tags['contact:phone'] || '',
      website: tags.website || tags['contact:website'] || tags.url || '',
      tags: extractTags(tags),
      source: 'openstreetmap',
      is_active: true,
    };
  });

  console.log('✅ OVERPASS CLIENT: Processed', venues.length, 'venues');

  // Save to database (upsert)
  if (venues.length > 0) {
    const upsertData = venues.map(v => ({
      id: v.id,
      name: v.name,
      address: v.address,
      latitude: v.latitude,
      longitude: v.longitude,
      cuisine_type: v.cuisine_type,
      price_range: v.price_range,
      rating: v.rating,
      description: v.description,
      phone: v.phone,
      website: v.website,
      tags: v.tags,
      source: 'openstreetmap',
      is_active: true,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('venues')
      .upsert(upsertData, { onConflict: 'id' });

    if (error) {
      console.error('⚠️ OVERPASS CLIENT: DB save error:', error.message);
    } else {
      console.log('✅ OVERPASS CLIENT: Saved', venues.length, 'venues to DB');
    }
  }

  return { venues, count: venues.length, source: 'openstreetmap' };
}
