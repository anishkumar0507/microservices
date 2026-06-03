import { NextResponse } from 'next/server';
import { analyzeSEO } from '@/lib/seo-analyzer';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const url = typeof body.url === 'string' ? body.url.trim() : '';

    if (!url) {
      return NextResponse.json(
        { success: false, error: 'missing_url', message: 'Website URL is required.' },
        { status: 400 }
      );
    }

    const result = await analyzeSEO(url);

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.error('[seo-analyze] error:', errMsg);

    return NextResponse.json(
      { success: false, error: 'internal_error', message: 'SEO analysis failed.' },
      { status: 500 }
    );
  }
}
