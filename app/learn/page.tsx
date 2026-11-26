import Link from 'next/link';
import Shell, { STUDENT_NAV } from '@/components/Shell';
import DriveRequestCard from '@/components/DriveRequestCard';
import { requireStudent } from '@/lib/auth';
import { myEnrolments } from '@/lib/student';
import { db } from '@/lib/supabase';
import { syncIfStale } from '@/lib/sync';

export const dynamic = 'force-dynamic';

export default async function Learn() {
  const me = await requireStudent();
  const enrolments = await myEnrolments(me.id);
  const recorded = enrolments.filter((e) => e.kind === 'recorded');
  const ownedIds = new Set(recorded.map((e) => e.course_id));

  await Promise.all(recorded.map((e) => syncIfStale('course', e.course_id, e.courses.last_synced_at)));

  const { data: courses } = await db().from('courses').select('id, slug, name, price_pkr').order('sort');
  const { data: lessons } = await db().from('lessons').select('course_id').is('batch_id', null).eq('hidden', false);
  const count = (id: number) => (lessons || []).filter((l) => l.course_id === id).length;

  return (
    <Shell label="Student portal" nav={STUDENT_NAV} active="learn" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Recorded courses</h1>
        <p>Full courses, already uploaded. Watch at your own pace.</p>
      </div>

      <DriveRequestCard
        folders={recorded.filter((e) => e.courses.recorded_folder_id).map((e) => ({ id: e.courses.recorded_folder_id!, name: e.courses.name }))}
        email={me.email}
        title="First step: request access to your lecture folders"
      />

      {recorded.length === 0 && (
        <div className="notice info">You're not enrolled in any recorded course yet. Live students: open <Link href="/classroom">Live classes</Link>.</div>
      )}

      <div className="grid">
        {(courses || []).map((c) => {
          const owned = ownedIds.has(c.id);
          return (
            <div key={c.id} className="card">
              <div className="row between">
                <b style={{ fontSize: 17 }}>{c.name}</b>
                <span className={'pill ' + (owned ? 'ok' : 'grey')}>{owned ? 'Enrolled' : 'Not enrolled'}</span>
              </div>
              <span className="small muted">{count(c.id)} video lessons</span>
              {owned ? (
                <Link className="btn" href={`/learn/${c.slug}`}>Open course</Link>
              ) : (
                <Link className="btn ghost" href="/enrol">Enrol · PKR {c.price_pkr.toLocaleString('en-US')}</Link>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}
