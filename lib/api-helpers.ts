// Shared helpers for The Doc Mirror API route handlers (Sprint 1).
// Everything degrades gracefully: if Supabase/Resend env vars are absent the
// request still succeeds — the side effect is skipped and a warning logged —
// so the site deploys and works before infra is fully configured.

import type { SupabaseClient } from '@supabase/supabase-js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: unknown): email is string {
  return typeof email === 'string' && EMAIL_RE.test(email.trim());
}

export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  // Log environment variable presence (not values for security)
  if (!url) console.warn('[supabase] NEXT_PUBLIC_SUPABASE_URL is undefined');
  if (!anonKey) console.warn('[supabase] NEXT_PUBLIC_SUPABASE_ANON_KEY is undefined');
  if (!serviceRoleKey) console.warn('[supabase] SUPABASE_SERVICE_ROLE_KEY is undefined');
  
  const activeKey = serviceRoleKey || anonKey;
  if (!url || !activeKey) {
    console.warn('[supabase] not configured — missing one or more required environment variables');
    return null;
  }
  
  if (!serviceRoleKey) {
    if (!anonKey) {
      console.warn('[supabase] NEXT_PUBLIC_SUPABASE_ANON_KEY missing while service role key is unavailable');
      return null;
    }
    // Validate key format (accept both sb_publishable_ and eyJ JWT formats)
    const isValidKeyFormat = anonKey.startsWith('sb_publishable_') || anonKey.startsWith('eyJ');
    if (!isValidKeyFormat) {
      console.error('[supabase] NEXT_PUBLIC_SUPABASE_ANON_KEY format invalid — should start with "sb_publishable_" or "eyJ..." not "' + anonKey.substring(0, 15) + '..."');
      console.error('[supabase] get the anon key from Supabase project settings: Settings > API > anon (public) key');
      return null;
    }
  }
  
  // Log that we have the required env vars (masked for security)
  console.debug('[supabase] URL found (length: ' + url.length + '), key found (length: ' + activeKey.length + ')');
  
  try {
    // Lazy require so a missing dependency at build time never breaks the route.
    const { createClient } = require('@supabase/supabase-js');
    console.debug('[supabase] creating client with URL:', url.substring(0, 30) + '...');
    const client = createClient(url, activeKey, { auth: { persistSession: false } });
    console.debug('[supabase] client created successfully');
    return client;
  } catch (e: any) {
    console.error('[supabase] client initialization failed:', e?.message, 'stack:', e?.stack);
    return null;
  }
}

export const FROM_EMAIL = process.env.RESEND_FROM || 'The Doc Mirror <hello@thedocmirror.com>';

export function getResend(): any | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  try {
    const { Resend } = require('resend');
    return new Resend(apiKey);
  } catch (e: any) {
    console.warn('[resend] client init failed:', e?.message);
    return null;
  }
}

export async function sendEmail(
  resend: any | null,
  { to, subject, html }: { to: string; subject: string; html: string }
): Promise<void> {
  if (!resend) {
    console.warn('[resend] not configured — skipping email to', to);
    return;
  }
  try {
    await resend.emails.send({ from: FROM_EMAIL, to, subject, html });
  } catch (e: any) {
    console.warn('[resend] send failed:', e?.message);
  }
}

export async function readBody(req: Request): Promise<Record<string, any>> {
  try {
    return (await req.json()) ?? {};
  } catch {
    return {};
  }
}
