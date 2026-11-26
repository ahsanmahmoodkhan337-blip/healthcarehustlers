import { NextResponse, type NextRequest } from 'next/server';
import { authClient } from '@/lib/supabase';

/** Opens the "set your password" links we email to live students and for password resets. */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const token_hash = url.searchParams.get('token_hash');
  const type = (url.searchParams.get('type') || 'recovery') as 'recovery' | 'invite' | 'magiclink';
  const base = process.env.SITE_URL || url.origin;
  if (token_hash) {
    const supabase = await authClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash, type });
    if (!error) return NextResponse.redirect(`${base}/set-password`);
  }
  return NextResponse.redirect(`${base}/login?e=link`);
}
