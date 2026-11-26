import { NextResponse, type NextRequest } from 'next/server';
import { addLiveStudent } from '@/lib/admin';
import { db } from '@/lib/supabase';

/**
 * Lets healthcarehustlers.org add a live student automatically after they enrol there.
 * POST JSON { name, email, phone, batch_id }  or  { name, email, phone, course_slug }  (uses the newest active batch)
 * Header:  x-api-key: <CRON_SECRET>
 */
export async function POST(request: NextRequest) {
  if (!process.env.CRON_SECRET || request.headers.get('x-api-key') !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || '').trim();
  if (!email.includes('@')) return NextResponse.json({ error: 'email required' }, { status: 400 });

  let batchId = Number(body.batch_id) || 0;
  if (!batchId && body.course_slug) {
    const { data: c } = await db().from('courses').select('id').eq('slug', String(body.course_slug)).maybeSingle();
    if (c) {
      const { data: b } = await db().from('batches').select('id').eq('course_id', c.id).eq('active', true).order('created_at', { ascending: false }).limit(1).maybeSingle();
      batchId = b?.id || 0;
    }
  }
  if (!batchId) return NextResponse.json({ error: 'batch not found' }, { status: 404 });

  const r = await addLiveStudent({ name: String(body.name || ''), email, phone: String(body.phone || ''), batchId });
  if ('error' in r && r.error) return NextResponse.json(r, { status: 400 });
  return NextResponse.json(r);
}
