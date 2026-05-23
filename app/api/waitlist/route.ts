// POST /api/waitlist  { email }
// Saves the email to Supabase `waitlist` and sends a Resend confirmation.
// Sprint 1 endpoint (see docs/api-spec.ts ENDPOINT 2).

import { NextResponse } from 'next/server';
import { isValidEmail, getSupabase, getResend, sendEmail, readBody } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const email = String(body.email ?? '').trim().toLowerCase();
    
    if (!isValidEmail(email)) {
      console.warn('[waitlist] invalid email format:', email);
      return NextResponse.json({ error: 'invalid_email' }, { status: 400 });
    }

    // Insert into waitlist table
    console.debug('[waitlist] attempting to initialize supabase client');
    const supabase = getSupabase();
    if (!supabase) {
      console.warn('[waitlist] supabase client not initialized — skipping database insert');
    } else {
      console.debug('[waitlist] supabase client initialized, calling insert for email:', email);
      try {
        const { data, error } = await supabase
          .from('waitlist')
          .insert({ email })
          .select();
        
        if (error) {
          // Duplicate email is acceptable; other errors should be logged
          if (error.code === '23505') {
            console.info('[waitlist] email already on waitlist:', email);
          } else {
            console.error('[waitlist] database insert failed - code:', error.code, 'message:', error.message);
            if (error.message && error.message.includes('Invalid API key')) {
              console.error('[waitlist] HINT: anon key is invalid. get correct key from Supabase > Settings > API > anon (public)');
            }
            console.error('[waitlist] full error details:', JSON.stringify(error));
          }
        } else {
          console.info('[waitlist] email added successfully:', email, 'data:', JSON.stringify(data));
        }
      } catch (dbErr: any) {
        console.error('[waitlist] database operation exception - message:', dbErr?.message, 'stack:', dbErr?.stack);
        throw dbErr;
      }
    }

    // Send confirmation email
    await sendEmail(getResend(), {
      to: email,
      subject: "You're on the list — The Doc Mirror",
      html: `
        <div style="font-family:system-ui,Arial,sans-serif;max-width:480px;margin:0 auto;color:#0A2540">
          <h2 style="margin:0 0 12px">You're on the waitlist 🎉</h2>
          <p style="font-size:14px;line-height:1.6;color:#33475b">
            Thanks for joining. The Doc Mirror is connecting to Google's API in real time.
            The moment it's live you'll get your free Patient Visibility audit — no action needed.
          </p>
          <p style="font-size:13px;color:#8392a5;margin-top:24px">— The Doc Mirror team</p>
        </div>`,
    });

    console.debug('[waitlist] returning success response');
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error('[waitlist] unexpected error - message:', err?.message, 'code:', err?.code, 'name:', err?.name);
    console.error('[waitlist] error stack:', err?.stack);
    console.error('[waitlist] full error object:', JSON.stringify(err, null, 2));
    return NextResponse.json({ error: 'server_error' }, { status: 500 });
  }
}
