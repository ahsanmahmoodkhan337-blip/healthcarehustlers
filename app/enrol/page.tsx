import TopBar from '@/components/TopBar';
import EnrolForm from './EnrolForm';
import { db } from '@/lib/supabase';
import { currentProfile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function EnrolPage() {
  const me = await currentProfile();
  const { data: courses } = await db().from('courses').select('id, name, price_pkr').order('sort');
  const { data: counts } = await db().from('lessons').select('course_id').is('batch_id', null).eq('hidden', false);
  const owned = new Set<number>();
  if (me) {
    const { data: en } = await db().from('enrollments').select('course_id').eq('user_id', me.id).eq('kind', 'recorded').neq('status', 'revoked');
    (en || []).forEach((e) => owned.add(e.course_id));
  }
  const list = (courses || []).map((c) => ({
    ...c,
    lessons: (counts || []).filter((l) => l.course_id === c.id).length,
    owned: owned.has(c.id),
  }));

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="head">
          <span className="pill ok" style={{ alignSelf: 'flex-start' }}>OFFLINE LECTURES</span>
          <h1 style={{ fontSize: 32 }}>Enrol in offline lectures</h1>
          <p>Pick one or more recorded courses, pay, and upload your screenshot. We unlock your courses as soon as an admin approves your payment.</p>
        </div>
        <EnrolForm courses={list} signedInAs={me?.role === 'student' ? me.email : null} />
      </main>
    </>
  );
}
