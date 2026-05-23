import { NextResponse } from 'next/server';
import { readBody } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    const plan = typeof body.plan === 'string' ? body.plan.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const doctor = typeof body.doctor === 'string' ? body.doctor.trim() : '';

    console.info('[checkout] request received', {
      hasPlan: !!plan,
      hasEmail: !!email,
      hasDoctor: !!doctor,
      plan,
      email,
      doctor,
    });

    if (!plan || !email || !doctor) {
      console.warn('[checkout] missing required parameters', {
        plan: !!plan,
        email: !!email,
        doctor: !!doctor,
      });

      return NextResponse.json(
        {
          success: false,
          error: 'invalid_request',
          message: 'plan, email, and doctor are required.',
        },
        { status: 400 }
      );
    }

    console.info('[checkout] returning mock checkout url', {
      plan,
      email,
      doctor,
      checkoutUrl: '/mock-checkout',
    });

    return NextResponse.json({
      success: true,
      checkoutUrl: '/mock-checkout',
      url: '/mock-checkout',
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('[checkout] unexpected error during checkout creation:', errMsg);
    if (error instanceof Error && error.stack) {
      console.error('[checkout] error stack:', error.stack);
    }

    return NextResponse.json(
      {
        success: false,
        error: 'internal_error',
        message: 'Unable to create checkout session.',
      },
      { status: 500 }
    );
  }
}