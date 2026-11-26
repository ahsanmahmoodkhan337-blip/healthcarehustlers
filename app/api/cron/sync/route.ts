import { NextResponse, type NextRequest } from 'next/server';
import { syncAll } from '@/lib/sync';

export const maxDuration = 60;

/** Checks every linked Drive folder for new videos. Called daily by Vercel Cron. */
export async function GET(request: NextRequest) {
  const auth = request.headers.get('authorization');
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const results = await syncAll();
  return NextResponse.json({ ok: true, results });
}
