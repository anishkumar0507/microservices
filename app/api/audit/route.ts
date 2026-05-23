import { NextResponse } from 'next/server';
import { readBody } from '@/lib/api-helpers';
import { calculateVisibilityScore } from '@/app/lib/score-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const doctor = typeof body.doctor === 'string' ? body.doctor.trim() : '';
    const specialty = typeof body.specialty === 'string' ? body.specialty.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : '';

    console.info('[audit] lookup request received', {
      hasDoctor: !!doctor,
      hasSpecialty: !!specialty,
      hasCity: !!city,
      doctor,
      specialty,
      city,
    });

    if (!doctor || !specialty || !city) {
      console.warn('[audit] missing required parameters', {
        doctor: !!doctor,
        specialty: !!specialty,
        city: !!city,
      });
      return NextResponse.json(
        {
          error: 'invalid_request',
          message: 'doctor, specialty, and city parameters are required.',
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY;
    if (!apiKey) {
      console.error('[audit] GOOGLE_PLACES_API_KEY is not configured');
      return NextResponse.json(
        { error: 'missing_api_key', message: 'GOOGLE_PLACES_API_KEY is not configured.' },
        { status: 500 }
      );
    }

    const searchQuery = `${doctor} ${specialty} in ${city}`.replace(/\s+/g, ' ').trim();
    console.info('[audit] Google Places search query prepared', { searchQuery });

    const searchUrl = new URL('https://maps.googleapis.com/maps/api/place/textsearch/json');
    searchUrl.searchParams.set('query', searchQuery);
    searchUrl.searchParams.set('key', apiKey);
    searchUrl.searchParams.set('region', 'us');

    console.info('[audit] calling Google Places Text Search API');
    const searchResponse = await fetch(searchUrl.toString());
    if (!searchResponse.ok) {
      console.error('[audit] Google Places Text Search HTTP failure', {
        status: searchResponse.status,
        statusText: searchResponse.statusText,
      });
      throw new Error(`Google Places search failed with status ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    console.info('[audit] Google Places Text Search response received', {
      status: searchData.status,
      resultCount: Array.isArray(searchData.results) ? searchData.results.length : 0,
      errorMessage: searchData.error_message ?? null,
    });

    if (searchData.status && searchData.status !== 'OK' && searchData.status !== 'ZERO_RESULTS') {
      throw new Error(`Google Places search returned ${searchData.status}${searchData.error_message ? `: ${searchData.error_message}` : ''}`);
    }

    const place = Array.isArray(searchData.results) ? searchData.results[0] : null;

    if (!place?.place_id) {
      console.warn('[audit] no matching Google Places result found', { searchQuery });
      return NextResponse.json(
        { error: 'not_found', message: 'No matching Google Places result found.' },
        { status: 404 }
      );
    }

    console.info('[audit] Google Places candidate selected', {
      name: place.name,
      placeId: place.place_id,
      formattedAddress: place.formatted_address ?? null,
    });

    const detailsUrl = new URL('https://maps.googleapis.com/maps/api/place/details/json');
    detailsUrl.searchParams.set('place_id', place.place_id);
    detailsUrl.searchParams.set(
      'fields',
      'name,rating,user_ratings_total,formatted_address,formatted_phone_number,website,url,types'
    );
    detailsUrl.searchParams.set('key', apiKey);

    console.info('[audit] calling Google Places Details API', { placeId: place.place_id });
    const detailsResponse = await fetch(detailsUrl.toString());
    if (!detailsResponse.ok) {
      console.error('[audit] Google Places Details HTTP failure', {
        status: detailsResponse.status,
        statusText: detailsResponse.statusText,
      });
      throw new Error(`Google Places details failed with status ${detailsResponse.status}`);
    }

    const detailsData = await detailsResponse.json();
    const result = detailsData.result ?? place ?? {};

    console.info('[audit] Google Places Details response received', {
      status: detailsData.status,
      hasResult: !!detailsData.result,
      errorMessage: detailsData.error_message ?? null,
    });

    if (detailsData.status && detailsData.status !== 'OK') {
      throw new Error(
        `Google Places details returned ${detailsData.status}${detailsData.error_message ? `: ${detailsData.error_message}` : ''}`
      );
    }

    const categories = Array.isArray(result.types)
      ? result.types.filter(
          (type: string) => type !== 'point_of_interest' && type !== 'establishment' && type !== 'health'
        )
      : [];

    const mapsUrl =
      typeof result.url === 'string' && result.url.trim()
        ? result.url
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`;

    const responseData = {
      doctorName: result.name ?? doctor,
      specialty,
      city,
      rating: result.rating ?? null,
      reviewCount: result.user_ratings_total ?? 0,
      address: result.formatted_address ?? '',
      phone: result.formatted_phone_number ?? '',
      website: result.website ?? null,
      mapsUrl,
      categories,
    };

    const visibilityScore = calculateVisibilityScore({
      rating: typeof result.rating === 'number' ? result.rating : null,
      reviewCount:
        typeof result.user_ratings_total === 'number' ? result.user_ratings_total : null,
      hasWebsite: Boolean(result.website),
      hasPhone: Boolean(result.formatted_phone_number),
      hasAddress: Boolean(result.formatted_address),
      categories,
    });

    console.info('[audit] lookup successful', {
      name: responseData.doctorName,
      rating: responseData.rating,
      reviewCount: responseData.reviewCount,
      hasWebsite: !!responseData.website,
      categories: responseData.categories,
      score: visibilityScore.score,
      grade: visibilityScore.grade,
      recommendationCount: visibilityScore.recommendations.length,
      quickWinCount: visibilityScore.quickWins.length,
    });

    return NextResponse.json({
      ...responseData,
      ...visibilityScore,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('[audit] unexpected error during lookup:', errMsg);
    if (error instanceof Error && error.stack) {
      console.error('[audit] error stack:', error.stack);
    }
    return NextResponse.json(
      { error: 'internal_error', message: 'Unable to fetch Google Places data.' },
      { status: 500 }
    );
  }
}
