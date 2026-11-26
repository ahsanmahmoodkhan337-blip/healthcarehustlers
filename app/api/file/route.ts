import { NextResponse, type NextRequest } from 'next/server';
import { currentProfile } from '@/lib/auth';
import { db } from '@/lib/supabase';

/** Opens a private upload (payment screenshot or homework) for staff, or for the student who uploaded it. */
export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path') || '';
  const me = await currentProfile();
  if (!me || !/^(receipts|homework)\/[A-Za-z0-9/_.-]+$/.test(path) || path.includes('..')) {
    return new NextResponse('Not allowed', { status: 403 });
  }
  const staff = me.role === 'admin' || me.role === 'tutor';
  const ownsHomework = path.startsWith('homework/') && path.includes(`/${me.id}.`);
  if (!staff && !ownsHomework) return new NextResponse('Not allowed', { status: 403 });
  if (path.startsWith('receipts/') && me.role !== 'admin') return new NextResponse('Not allowed', { status: 403 });

  const { data } = await db().storage.from('uploads').createSignedUrl(path, 60);
  if (!data?.signedUrl) return new NextResponse('Not found', { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
