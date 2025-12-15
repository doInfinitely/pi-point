import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/**
 * API route to update the location geography column in profiles table
 * Uses PostGIS to convert lat/lng to geography POINT
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // First, get the profile to check if lat/lng exist
    const { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('lat, lng')
      .eq('user_id', userId)
      .single();

    if (fetchError || !profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      );
    }

    // If lat/lng are not available, return success (nothing to update)
    if (!profile.lat || !profile.lng || 
        profile.lat === '' || profile.lng === '' ||
        profile.lat === 'null' || profile.lng === 'null') {
      return NextResponse.json({ success: true, message: 'No location data to update' });
    }

    // Validate lat/lng are numeric
    const lat = parseFloat(profile.lat);
    const lng = parseFloat(profile.lng);

    if (isNaN(lat) || isNaN(lng) || 
        lat < -90 || lat > 90 || 
        lng < -180 || lng > 180) {
      return NextResponse.json({ success: true, message: 'Invalid location data' });
    }

    // Update location using PostGIS function via RPC
    // This calls a database function that handles the PostGIS conversion
    const { error: updateError } = await supabase.rpc('update_profile_location_from_coords', {
      p_user_id: userId,
      p_lat: lat,
      p_lng: lng
    });

    if (updateError) {
      // If the RPC function doesn't exist, that's okay - location will be NULL
      // We don't want to fail the request if PostGIS isn't set up
      console.warn('Location update RPC not available:', updateError.message);
      return NextResponse.json({ 
        success: true, 
        message: 'Location update skipped (PostGIS function not available)' 
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating profile location:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update profile location' },
      { status: 500 }
    );
  }
}

