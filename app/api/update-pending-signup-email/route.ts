import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, correctedEmail } = body;

    if (!sessionId || !correctedEmail) {
      return NextResponse.json(
        { error: 'Missing sessionId or correctedEmail' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(correctedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Update the customer_email in pending_signups table
    const { error: updateError } = await supabase
      .from('pending_signups')
      .update({
        customer_email: correctedEmail
      })
      .eq('session_id', sessionId);

    if (updateError) {
      console.error('Error updating pending_signups:', updateError);
      return NextResponse.json(
        { error: 'Failed to update pending signup email' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error updating pending signup email:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update pending signup email' },
      { status: 500 }
    );
  }
}

