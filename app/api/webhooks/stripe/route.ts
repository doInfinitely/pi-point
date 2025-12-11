import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature');

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: 'Missing signature or webhook secret' },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json(
      { error: `Webhook Error: ${err.message}` },
      { status: 400 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    
    // Get metadata from session
    const metadata = session.metadata;
    if (!metadata) {
      console.error('No metadata in checkout session');
      return NextResponse.json({ received: true });
    }

    // Store the checkout session ID and customer email for later use
    // The actual user account will be created on the success page
    // We'll store this in a temporary table or use the session ID to verify payment
    try {
      // Create a record to track successful payments
      // This will be checked on the success page before creating the user account
      const { error: insertError } = await supabase
        .from('pending_signups')
        .insert({
          session_id: session.id,
          customer_email: session.customer_email || metadata.email,
          stripe_customer_id: session.customer as string,
          stripe_subscription_id: session.subscription as string,
          metadata: metadata,
          payment_status: 'completed',
          created_at: new Date().toISOString(),
        });

      if (insertError) {
        console.error('Error storing pending signup:', insertError);
      }
    } catch (error) {
      console.error('Error processing webhook:', error);
    }
  } else if (event.type === 'customer.subscription.deleted') {
    // Handle subscription cancellation
    const subscription = event.data.object as Stripe.Subscription;
    
    // Update user's subscription status in database
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ subscription_status: 'canceled' })
        .eq('stripe_customer_id', subscription.customer as string);

      if (updateError) {
        console.error('Error updating subscription status:', updateError);
      }
    } catch (error) {
      console.error('Error processing subscription cancellation:', error);
    }
  }

  return NextResponse.json({ received: true });
}

