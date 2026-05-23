// POST /api/email-capture  { email, auditId?, score?, source? }
// Saves the lead to Supabase `email_captures` and emails the fix guide.
// Sprint 1 endpoint (see docs/api-spec.ts ENDPOINT 3).

import { NextResponse } from 'next/server';
import { isValidEmail, getSupabase, getResend, sendEmail, readBody } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const email = String(body.email ?? '').trim().toLowerCase();
    const doctorName = String(body.doctorName ?? body.doctor ?? '').trim().slice(0, 128) || null;
    const specialty = String(body.specialty ?? '').trim().slice(0, 128) || null;
    const city = String(body.city ?? '').trim().slice(0, 128) || null;
    const score = Number.isFinite(Number(body.score)) ? Math.round(Number(body.score)) : null;
    const auditId = body.auditId ? String(body.auditId).slice(0, 128) : null;
    const source = body.source ? String(body.source).slice(0, 64) : 'free_check';

    console.info('[email-capture] request received', {
      hasEmail: !!email,
      hasAuditId: !!auditId,
      hasDoctorName: !!doctorName,
      hasSpecialty: !!specialty,
      hasCity: !!city,
      score,
      source,
    });

    if (!isValidEmail(email)) {
      console.warn('[email-capture] invalid email format:', email);
      return NextResponse.json({ error: 'invalid_email', message: 'Please enter a valid email address.' }, { status: 400 });
    }

    const supabase = getSupabase();
    let duplicate = false;
    if (supabase) {
      try {
        let query = supabase
          .from('email_captures')
          .select('id')
          .eq('email', email)
          .eq('source', source);

        if (auditId) {
          query = query.eq('audit_id', auditId);
        } else {
          query = query.is('audit_id', null);
        }

        const { data: existing, error: lookupError } = await query.limit(1).maybeSingle();

        if (lookupError) {
          console.warn('[email-capture] duplicate check skipped:', lookupError.message);
        }

        if (existing?.id) {
          duplicate = true;
          console.info('[email-capture] duplicate capture skipped', { email, source, auditId });
        } else {
          const { data, error } = await supabase
            .from('email_captures')
            .insert({
              email,
              audit_id: auditId,
              doctor_name: doctorName,
              specialty,
              city,
              score,
              source,
            })
            .select('id, created_at')
            .single();

          if (error) {
            console.warn('[email-capture] supabase insert failed:', error.message);
          } else {
            console.info('[email-capture] email captured successfully', {
              id: data?.id ?? null,
              createdAt: data?.created_at ?? null,
              email,
              source,
            });
          }
        }
      } catch (dbErr: any) {
        console.error('[email-capture] database operation exception - message:', dbErr?.message, 'stack:', dbErr?.stack);
      }
    } else {
      console.warn('[email-capture] supabase client unavailable — skipping database insert');
    }

    await sendEmail(getResend(), {
      to: email,
      subject: 'Your fix guide — The Doc Mirror',
      html: `
        <div style="font-family:system-ui,Arial,sans-serif;max-width:480px;margin:0 auto;color:#0A2540">
          <h2 style="margin:0 0 12px">Your Patient Visibility fix guide</h2>
          <p style="font-size:14px;line-height:1.6;color:#33475b">
            Thanks for checking your listing${score != null ? ` — your score was <b>${score}/100</b>` : ''}.
            The full step-by-step fix guide and 6-page report are on the way.
            We'll email you the moment your detailed audit is ready.
          </p>
          <p style="font-size:13px;color:#8392a5;margin-top:24px">— The Doc Mirror team</p>
        </div>`,
    });

    console.info('[email-capture] confirmation email queued', { email, duplicate, source });
    return NextResponse.json({ ok: true, duplicate });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('[email-capture] unexpected error during capture:', errMsg);
    if (error instanceof Error && error.stack) {
      console.error('[email-capture] error stack:', error.stack);
    }

    return NextResponse.json(
      {
        error: 'internal_error',
        message: 'Unable to save your email right now.',
      },
      { status: 500 }
    );
  }
}
