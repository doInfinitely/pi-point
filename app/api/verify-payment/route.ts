import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sessionId = searchParams.get('session_id');

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Missing session ID' },
        { status: 400 }
      );
    }

    // Retrieve the checkout session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['subscription', 'customer'],
    });

    if (!session) {
      return NextResponse.json(
        { error: 'Session not found' },
        { status: 404 }
      );
    }

    // Verify payment was successful
    if (session.payment_status !== 'paid') {
      return NextResponse.json(
        { error: 'Payment not completed' },
        { status: 400 }
      );
    }

    // Check if signup was already completed
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const { data: existingSignup } = await supabase
      .from('pending_signups')
      .select('*')
      .eq('session_id', sessionId)
      .eq('payment_status', 'completed')
      .single();

    if (!existingSignup) {
      return NextResponse.json(
        { error: 'Payment verification not found. Please contact support.' },
        { status: 404 }
      );
    }

    // Return signup data
    return NextResponse.json({
      metadata: existingSignup.metadata,
      customerEmail: existingSignup.customer_email,
      stripeCustomerId: existingSignup.stripe_customer_id,
      stripeSubscriptionId: existingSignup.stripe_subscription_id,
    });
  } catch (error: any) {
    console.error('Error verifying payment:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to verify payment' },
      { status: 500 }
    );
  }
}

