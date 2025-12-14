import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';
import { geocodePostcodeServer } from '@/lib/geocode';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, firstName, lastName, phone, postcode, state, licenseNumber, licenseExpirationDate } = body;

    // Validate required fields
    if (!email || !firstName || !lastName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get or create Stripe price ID from environment variable
    const priceId = process.env.STRIPE_PRICE_ID;
    if (!priceId) {
      return NextResponse.json(
        { error: 'Stripe price ID not configured' },
        { status: 500 }
      );
    }

    // Geocode postcode to get latitude and longitude
    // NOTE: Geocoding is optional - signup will continue even if geocoding fails
    let lat: number | null = null;
    let lng: number | null = null;
    
    if (postcode) {
      try {
        const geocodeResult = await geocodePostcodeServer(postcode, state);
        if (geocodeResult.lat && geocodeResult.lng) {
          lat = geocodeResult.lat;
          lng = geocodeResult.lng;
        } else {
          // Log warning but continue with signup - geocoding is optional
          if (geocodeResult.error?.includes('API key is missing') || geocodeResult.error?.includes('not configured')) {
            console.warn('MapTiler API key not configured - geocoding skipped. Signup will continue without coordinates.');
          } else {
            console.warn(`Failed to geocode postcode ${postcode}:`, geocodeResult.error);
          }
        }
      } catch (error) {
        // Log error but continue with signup - geocoding failure should not block signup
        console.error('Error geocoding postcode (signup will continue):', error);
        // Continue without lat/lng if geocoding fails
      }
    }

    // Create a temporary record in Supabase to track pending signups
    // This will be used to complete signup after payment
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    // Store signup data temporarily (you might want to use a separate table for this)
    // For now, we'll pass it in the metadata
    const metadata: Record<string, string> = {
      email,
      firstName,
      lastName,
      phone: phone || '',
      postcode: postcode || '',
      state: state || '',
      licenseNumber: licenseNumber || '',
      licenseExpirationDate: licenseExpirationDate || '',
    };

    // Only include lat/lng if they are valid numbers (geocoding succeeded)
    // This ensures we don't pass invalid or empty values that could cause database errors
    if (lat !== null && lng !== null && !isNaN(lat) && !isNaN(lng)) {
      metadata.lat = lat.toString();
      metadata.lng = lng.toString();
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      customer_email: email,
      metadata: metadata,
      success_url: `${request.nextUrl.origin}/signup/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${request.nextUrl.origin}/signup?canceled=true`,
    });

    return NextResponse.json({ sessionId: session.id, url: session.url });
  } catch (error: any) {
    console.error('Error creating checkout session:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}

