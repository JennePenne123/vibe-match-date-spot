import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders } from '../_shared/cors.ts'
import { checkRateLimitWithLogging, getRateLimitIdentifier, rateLimitResponse, RATE_LIMITS } from '../_shared/rate-limiter.ts';
import {
  buildPlacesCacheKey,
  getServiceClient,
  readPlacesCache,
  writePlacesCache,
} from '../_shared/places-cache.ts';
import { logApiUsage, isWithinBudget } from '../_shared/api-usage-logger.ts';
import { isInBigCity } from '../_shared/big-cities.ts';
import { requireUserOrService, unauthorizedResponse } from '../_shared/auth-guards.ts';

serve(async (req) => {
  console.log('🔍 SEARCH VENUES: ===== FUNCTION START =====');
  console.log('🔍 SEARCH VENUES: Request method:', req.method);
  console.log('🔍 SEARCH VENUES: Timestamp:', new Date().toISOString());

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Signed-in users (or our own backend) only — the public key alone is not enough.
  const caller = await requireUserOrService(req);
  if (!caller) return unauthorizedResponse(corsHeaders);

  // Rate limiting with logging for external API functions
  const identifier = getRateLimitIdentifier(req);
  const rateLimitResult = await checkRateLimitWithLogging(identifier, 'search-venues', RATE_LIMITS.EXTERNAL_API, req);
  if (!rateLimitResult.allowed) {
    console.log(`🚫 SEARCH VENUES: Rate limit ${rateLimitResult.count}/${rateLimitResult.limit}`);
    return rateLimitResponse(corsHeaders);
  }

  try {
    // 1. Parse and validate Request Body
    const requestBody = await req.json();
    console.log('📥 SEARCH VENUES: Request body received:', JSON.stringify(requestBody, null, 2));

    const { 
      location, 
      cuisines, 
      originalCuisines,
      latitude, 
      longitude, 
      radius = 5000,
      types = ['restaurant'],
      minRating = 3.0,
      fieldMask = 'essentials+pro', // 'essentials' | 'essentials+pro' | 'full'
      forceRefresh = false,
    } = requestBody;

    // Input validation and sanitization
    const validLatitude = parseFloat(latitude);
    const validLongitude = parseFloat(longitude);
    const validRadius = Math.min(Math.max(parseInt(radius) || 5000, 1000), 50000); // Limit radius between 1km-50km
    const rawTypes = Array.isArray(types) ? types.slice(0, 16).map((t) => String(t)) : ['restaurant'];
    const placeTypeMap: Record<string, string> = {
      mini_golf: 'amusement_park', bowling: 'bowling_alley', arcade: 'amusement_park', escape_room: 'amusement_park',
      climbing: 'gym', swimming: 'swimming_pool', spa_wellness: 'spa', museum: 'museum', gallery: 'art_gallery',
      theater_venue: 'performing_arts_theater', theater: 'performing_arts_theater', cinema: 'movie_theater',
      concert_hall: 'concert_hall', karaoke: 'karaoke',
      cultural_event: 'cultural_center',
      comedy_club: 'night_club', active: 'amusement_park', cultural_act: 'museum', nightlife_act: 'night_club', cocktails: 'bar',
    };
    const validTypes = Array.from(
      new Set(rawTypes.map((t) => placeTypeMap[t] || t).filter(Boolean)),
    );
    const typeKeywords = rawTypes.filter((t) => t !== 'restaurant' && t !== 'point_of_interest').map((t) => t.replace(/_/g, ' '));
    // Google Place types (New API) we accept for non-food intents. Anything
    // else (e.g. "dining", "cocktails") is dropped from includedTypes and only
    // used as a keyword.
    const GOOGLE_NON_FOOD_TYPES = new Set([
      'museum', 'art_gallery', 'movie_theater', 'performing_arts_theater', 'night_club',
      'bowling_alley', 'amusement_park', 'amusement_center', 'spa', 'swimming_pool',
      'gym', 'tourist_attraction', 'zoo', 'aquarium', 'park', 'casino', 'bar',
      'cultural_center', 'historical_landmark', 'concert_hall', 'comedy_club', 'ice_skating_rink',
    ]);
    // Non-food intent: caller sent explicit non-restaurant types and no cuisines.
    // Filter unsupported aliases before applying the five-type API limit.
    // Previously values such as `cinema` or `cocktail_bar` occupied these
    // slots, pushing `movie_theater` / `performing_arts_theater` out entirely.
    const nonFoodTypes = validTypes.filter((t) => GOOGLE_NON_FOOD_TYPES.has(t)).slice(0, 5);
    const nonFoodIntent = nonFoodTypes.length > 0 &&
      !validTypes.includes('restaurant') &&
      (!Array.isArray(originalCuisines) || originalCuisines.length === 0);
    const validMinRating = Math.min(Math.max(parseFloat(minRating) || 3.0, 1.0), 5.0);
    
    // Validate coordinates
    if (isNaN(validLatitude) || isNaN(validLongitude) || 
        validLatitude < -90 || validLatitude > 90 || 
        validLongitude < -180 || validLongitude > 180) {
      console.error('❌ SEARCH VENUES: Invalid coordinates:', { latitude: validLatitude, longitude: validLongitude });
      return Response.json({
        success: false,
        error: 'Invalid coordinates provided',
        details: 'Latitude must be between -90 and 90, longitude between -180 and 180',
        venues: []
      }, { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Sanitize cuisine inputs
    const sanitizedCuisines = Array.isArray(originalCuisines) ? 
      originalCuisines.slice(0, 10).map(c => String(c).replace(/[<>]/g, '').trim().substring(0, 50)) : [];

    // 2. Validate API Key
    const apiKey = Deno.env.get('GOOGLE_PLACES_API_KEY');
    console.log('🔑 SEARCH VENUES: API Key status:', {
      exists: !!apiKey,
      length: apiKey?.length || 0,
      prefix: apiKey ? apiKey.substring(0, 8) + '...' : 'MISSING'
    });

    if (!apiKey) {
      console.error('❌ SEARCH VENUES: No Google Places API key found');
      return Response.json({
        success: false,
        error: 'Google Places API key not configured',
        venues: []
      }, { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // 3. Validate Location
    if (!validLatitude || !validLongitude || typeof validLatitude !== 'number' || typeof validLongitude !== 'number') {
      console.error('❌ SEARCH VENUES: Invalid location:', { latitude: validLatitude, longitude: validLongitude });
      return Response.json({
        success: false,
        error: 'Valid latitude and longitude required',
        venues: []
      }, { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // 4. Build Google Places API (New) request — Nearby or Text Search
    const primaryType = validTypes[0] || 'restaurant';

    // Build cuisine/type keyword for text-based search
    const keywordParts: string[] = [];
    if (sanitizedCuisines && sanitizedCuisines.length > 0) {
      keywordParts.push(...sanitizedCuisines);
    }
    keywordParts.push(...typeKeywords);
    if (validTypes.length > 1) {
      keywordParts.push(...validTypes.slice(1).map((t: string) => t.replace(/_/g, ' ')));
    }
    // For non-food intents a keyword text search produces a meaningless query
    // soup ("museum art gallery movie theater museum"). Google's Nearby Search
    // supports multiple includedTypes, which returns fresh, precise results.
    const useTextSearch = keywordParts.length > 0 && !nonFoodIntent;

    // Field mask cost optimization (New API uses comma-separated field paths)
    const photoLimit = fieldMask === 'essentials' ? 1 : fieldMask === 'full' ? 5 : 3;
    const includeOpeningHours = fieldMask !== 'essentials';
    const fieldMaskParts = [
      'places.id',
      'places.displayName',
      'places.formattedAddress',
      'places.shortFormattedAddress',
      'places.location',
      'places.rating',
      'places.priceLevel',
      'places.types',
      'places.photos',
    ];
    if (includeOpeningHours) fieldMaskParts.push('places.regularOpeningHours');
    if (fieldMask !== 'essentials') {
      fieldMaskParts.push('places.websiteUri', 'places.nationalPhoneNumber');
    }
    const fieldMaskHeader = fieldMaskParts.join(',');

    let endpoint: string;
    let placesRequestBody: Record<string, unknown>;

    if (useTextSearch) {
      // Text Search: best for cuisine/keyword queries
      endpoint = 'https://places.googleapis.com/v1/places:searchText';
      placesRequestBody = {
        textQuery: `${keywordParts.join(' ')} ${primaryType}`.trim(),
        languageCode: 'de',
        maxResultCount: 20,
        locationBias: {
          circle: {
            center: { latitude: validLatitude, longitude: validLongitude },
            radius: validRadius,
          },
        },
      };
      console.log('🔍 SEARCH VENUES: Using Text Search with query:', placesRequestBody.textQuery);
    } else {
      // Nearby Search: type-only filter
      endpoint = 'https://places.googleapis.com/v1/places:searchNearby';
      placesRequestBody = {
        includedTypes: nonFoodIntent ? nonFoodTypes.slice(0, 5) : [primaryType],
        maxResultCount: 20,
        languageCode: 'de',
        locationRestriction: {
          circle: {
            center: { latitude: validLatitude, longitude: validLongitude },
            radius: validRadius,
          },
        },
      };
      console.log('🔍 SEARCH VENUES: Using Nearby Search for types:', placesRequestBody.includedTypes);
    }

    // 5. Cache lookup — identical upstream requests are served from Postgres
    const cacheClient = getServiceClient();
    const cacheKey = await buildPlacesCacheKey(endpoint, placesRequestBody, fieldMaskHeader);

    if (!forceRefresh) {
      const cached = await readPlacesCache(cacheClient, cacheKey);
      if (cached && cached.venues.length > 0) {
        console.log(`⚡ SEARCH VENUES: Cache hit (${cached.venues.length} venues, age ${Math.round(cached.ageMs / 1000)}s)`);
        return Response.json({
          success: true,
          venues: cached.venues,
          cached: true,
          metadata: {
            total_found: cached.venues.length,
            search_location: `${validLatitude}, ${validLongitude}`,
            search_radius: validRadius,
            search_cuisines: sanitizedCuisines,
            cache_age_ms: cached.ageMs,
            response_time_ms: 0,
          },
        }, { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    }

    // 6. Budget guard: if the monthly Google Places limit is reached, skip the
    // paid call – the caller falls back to free sources (OSM/DB/cache).
    const withinBudget = await isWithinBudget('google_places');
    if (!withinBudget) {
      console.warn('💰 SEARCH VENUES: Google Places budget exceeded – skipping paid call');
      return Response.json({
        success: true,
        venues: [],
        budget_exceeded: true,
        metadata: {
          total_found: 0,
          search_location: `${validLatitude}, ${validLongitude}`,
          search_radius: validRadius,
          search_cuisines: sanitizedCuisines,
          budget_exceeded: true,
        },
      }, { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 7. City guard: Google Places only in cities with >= 150k inhabitants.
    if (!isInBigCity(validLatitude, validLongitude)) {
      console.log('🏙️ SEARCH VENUES: outside big-city area – skipping Google, free sources only');
      return Response.json({
        success: true,
        venues: [],
        outside_big_city: true,
        metadata: {
          total_found: 0,
          search_location: `${validLatitude}, ${validLongitude}`,
          search_radius: validRadius,
          search_cuisines: sanitizedCuisines,
          outside_big_city: true,
        },
      }, { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // 7. Make Google Places API (New) Call
    console.log('📡 SEARCH VENUES: Making API request to', endpoint);
    const startTime = Date.now();

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': fieldMaskHeader,
        'User-Agent': 'HiOutz-App/1.0',
      },
      body: JSON.stringify(placesRequestBody),
    });

    const requestDuration = Date.now() - startTime;
    console.log('⏱️ SEARCH VENUES: API request completed in:', requestDuration + 'ms');
    console.log('📡 SEARCH VENUES: Response status:', response.status, response.statusText);

    logApiUsage({
      api_name: 'google_places',
      endpoint,
      response_status: response.status,
      response_time_ms: requestDuration,
      request_metadata: { source: 'search-venues' },
    });

    const placesData = await response.json();

    // 6. Handle Google Places API (New) Errors
    if (response.status === 403 || placesData?.error?.status === 'PERMISSION_DENIED') {
      console.error('❌ SEARCH VENUES: PERMISSION_DENIED:', placesData?.error?.message);
      return Response.json({
        success: false,
        error: 'Google Places API access denied',
        details: placesData?.error?.message || 'Check API key, billing & enabled APIs',
        venues: [],
      }, { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (response.status === 429 || placesData?.error?.status === 'RESOURCE_EXHAUSTED') {
      console.error('❌ SEARCH VENUES: RESOURCE_EXHAUSTED');
      return Response.json({
        success: false,
        error: 'Google Places API quota exceeded',
        details: placesData?.error?.message || 'Quota reached',
        venues: [],
      }, { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    if (!response.ok) {
      console.error('❌ SEARCH VENUES: HTTP Error:', {
        status: response.status,
        statusText: response.statusText,
        body: placesData,
      });
      return Response.json({
        success: false,
        error: `Google Places API HTTP error: ${response.status}`,
        details: placesData?.error?.message || JSON.stringify(placesData),
        venues: [],
      }, { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    console.log('📊 SEARCH VENUES: Google Places API (New) Response:', {
      results_count: placesData.places?.length || 0,
    });

    // 7. Process Results — Places API (New) shape
    const venues = [];
    const places = placesData.places || [];

    if (places.length > 0) {
      console.log('🏢 SEARCH VENUES: Processing', places.length, 'venues...');

      // priceLevel in New API: PRICE_LEVEL_FREE / INEXPENSIVE / MODERATE / EXPENSIVE / VERY_EXPENSIVE
      const priceLevelMap: Record<string, number> = {
        PRICE_LEVEL_FREE: 0,
        PRICE_LEVEL_INEXPENSIVE: 1,
        PRICE_LEVEL_MODERATE: 2,
        PRICE_LEVEL_EXPENSIVE: 3,
        PRICE_LEVEL_VERY_EXPENSIVE: 4,
      };

      for (const place of places.slice(0, 20)) {
        try {
          const placeName: string = place.displayName?.text || 'Unknown';
          const formattedAddr: string = place.shortFormattedAddress || place.formattedAddress || '';
          const lat: number | undefined = place.location?.latitude;
          const lng: number | undefined = place.location?.longitude;
          const priceNum = priceLevelMap[place.priceLevel] ?? 2;

          // New API photo: photo.name = "places/{placeId}/photos/{photoId}"
          // URL: https://places.googleapis.com/v1/{photo.name}/media?maxWidthPx=...&key=...
          const buildPhotoUrl = (photoName: string, maxWidth: number) =>
            `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidth}&key=${apiKey}`;

          const placePhotos = (place.photos || []).slice(0, photoLimit).map((photo: any, index: number) => ({
            url: buildPhotoUrl(photo.name, index === 0 ? 800 : 400),
            thumbnail: buildPhotoUrl(photo.name, 200),
            width: photo.widthPx || 400,
            height: photo.heightPx || 300,
            attribution: cleanAttribution(photo.authorAttributions?.[0]?.displayName),
            isGooglePhoto: true,
          }));

          const venue = {
            placeId: place.id,
            name: placeName,
            location: formattedAddr,
            latitude: lat,
            longitude: lng,
            rating: place.rating || 4.0,
            priceRange: '€'.repeat(priceNum || 2),
            photos: placePhotos,
            image: place.photos?.[0]
              ? buildPhotoUrl(place.photos[0].name, 800)
              : 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=300&fit=crop',
            cuisineType: determineCuisineType({ name: placeName, types: place.types }, sanitizedCuisines),
            tags: place.types || ['restaurant'],
            openNow: includeOpeningHours ? place.regularOpeningHours?.openNow : undefined,
            phone: place.nationalPhoneNumber || null,
            website: place.websiteUri || null,
            description: `${placeName} in ${formattedAddr || 'der Nähe'}`,
          };

          venues.push(venue);

          if (venues.length <= 3) {
            console.log(`🏢 SEARCH VENUES: Venue ${venues.length}:`, {
              name: venue.name,
              location: venue.location,
              rating: venue.rating,
              cuisine: venue.cuisineType,
            });
          }
        } catch (venueError) {
          const errorMessage = venueError instanceof Error ? venueError.message : 'Unknown error';
          console.warn('⚠️ SEARCH VENUES: Error processing venue:', place.displayName?.text, errorMessage);
        }
      }
    }

    console.log('✅ SEARCH VENUES: Successfully processed', venues.length, 'venues');

    // Persist for subsequent identical searches (24 h TTL)
    await writePlacesCache(cacheClient, cacheKey, venues);

    return Response.json({
      success: true,
      venues: venues,
      cached: false,
        metadata: {
          total_found: places.length,
          search_location: `${validLatitude}, ${validLongitude}`,
          search_radius: validRadius,
          search_cuisines: sanitizedCuisines,
          response_time_ms: requestDuration
        }
    }, { 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    console.error('❌ SEARCH VENUES: Critical error:', {
      message: errorObj.message,
      stack: errorObj.stack,
      name: errorObj.name
    });
    
    // Don't expose internal error details in production
    const isDevelopment = Deno.env.get('ENVIRONMENT') === 'development';
    
    return Response.json({
      success: false,
      error: 'Internal server error',
      details: isDevelopment ? errorObj.message : 'An unexpected error occurred',
      venues: []
    }, { 
      status: 500,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY'
      }
    });
  }
});

// Helper function to strip HTML tags from attribution
function stripHtmlTags(html: string): string {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').trim();
}

// Helper function to clean attribution text
function cleanAttribution(attribution: string): string {
  if (!attribution) return 'Google Photos';
  const cleaned = stripHtmlTags(attribution);
  return cleaned || 'Google Photos';
}

function determineCuisineType(place: any, preferredCuisines: string[]): string {
  const types = place.types || [];
  const name = (place.name || '').toLowerCase();
  
  for (const cuisine of preferredCuisines || []) {
    const sanitizedCuisine = String(cuisine).toLowerCase();
    if (name.includes(sanitizedCuisine) || 
        types.some((type: string) => type.includes(sanitizedCuisine))) {
      return cuisine;
    }
  }
  
  // Non-gastro categories (must match CATEGORY_CUISINE_TYPES on the client so
  // culture / activity / nightlife filters and the DB fallback recognise them).
  const NON_FOOD_LABELS: Record<string, string> = {
    museum: 'Museum',
    art_gallery: 'Gallery',
    performing_arts_theater: 'Theater',
    movie_theater: 'Cinema',
    concert_hall: 'Concert Hall',
    cultural_center: 'Arts Centre',
    historical_landmark: 'Historic',
    bowling_alley: 'Bowling',
    amusement_center: 'Arcade',
    amusement_park: 'Arcade',
    ice_skating_rink: 'Ice Rink',
    swimming_pool: 'Swimming',
    spa: 'Spa & Wellness',
    night_club: 'Nightclub',
    casino: 'Casino',
    comedy_club: 'Nightclub',
    bar: 'Bar',
  };
  for (const t of types) {
    if (NON_FOOD_LABELS[t]) return NON_FOOD_LABELS[t];
  }

  if (types.includes('meal_takeaway')) return 'Schnellimbiss';
  if (types.includes('bakery')) return 'Bäckerei';
  if (types.includes('cafe')) return 'Café';
  
  return 'Restaurant';
}