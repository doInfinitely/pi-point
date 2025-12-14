import { NextRequest, NextResponse } from 'next/server';
import { geocodePostcodeServer } from '@/lib/geocode';

/**
 * API route for geocoding postcodes
 * This allows client-side components to geocode without exposing the API key
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { postcode, state } = body;

    if (!postcode) {
      return NextResponse.json(
        { error: 'Postcode is required' },
        { status: 400 }
      );
    }

    const result = await geocodePostcodeServer(postcode, state);

    if (result.error) {
      return NextResponse.json(
        { error: result.error, lat: null, lng: null },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Geocoding API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to geocode postcode', lat: null, lng: null },
      { status: 500 }
    );
  }
}

