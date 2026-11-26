import Link from 'next/link';
import { notFound } from 'next/navigation';
import Shell, { STUDENT_NAV } from '@/components/Shell';
import Player, { openInDriveUrl } from '@/components/Player';
import DriveRequestCard from '@/components/DriveRequestCard';
import { requireStudent } from '@/lib/auth';
import { myEnrolments } from '@/lib/student';
import { db } from '@/lib/supabase';
import { syncIfStale } from '@/lib/sync';

export const dynamic = 'force-dynamic';

export default async function CoursePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ l?: string }> }) {
  const me = await requireStudent();
  const { slug } = await params;
  const { l } = await searchParams;
  const en = (await myEnrolments(me.id)).find((e) => e.kind === 'recorded' && e.courses.slug === slug);
  if (!en) {
    return (
      <Shell label="Student portal" nav={STUDENT_NAV} active="learn" name={me.full_name} sub={me.email}>
        <h1>This course is locked</h1>
        <p className="muted">You're not enrolled in this course.</p>
        <Link className="btn" href="/enrol" style={{ alignSelf: 'flex-start' }}>Enrol now</Link>
      </Shell>
    );
  }
  const course = en.courses;
  await syncIfStale('course', course.id, course.last_synced_at);
  const { data: lessons } = await db()
    .from('lessons')
    .select('id, title, description, drive_file_id, position')
    .eq('course_id', course.id)
    .is('batch_id', null)
    .eq('hidden', false)
    .order('position')
    .order('created_at');
  if (!lessons) notFound();
  const current = lessons.find((x) => String(x.id) === l) || lessons[0];

  return (
    <Shell label="Student portal" nav={STUDENT_NAV} active="learn" name={me.full_name} sub={me.email}>
      <Link href="/learn" style={{ fontWeight: 700, textDecoration: 'none' }}>← All recorded courses</Link>
      <h1>{course.name}</h1>
      {course.recorded_folder_id && <DriveRequestCard folders={[{ id: course.recorded_folder_id, name: course.name }]} email={me.email} title="Can't play the videos? Request access first" />}
      {lessons.length === 0 ? (
        <div className="notice info">Lessons for this course are being uploaded. Please check back soon.</div>
      ) : (
        <div className="row" style={{ alignItems: 'flex-start', gap: 24 }}>
          <div style={{ flex: '999 1 420px', minWidth: 0 }} className="stack">
            <Player fileId={current!.drive_file_id} email={me.email} phone={me.phone} />
            <h2>{current!.title}</h2>
            {current!.description && <p className="muted">{current!.description}</p>}
            <p className="small muted">View only. Downloading and sharing are not allowed and every video is marked with your details. Video not loading on iPhone? <a href={openInDriveUrl(current!.drive_file_id)} target="_blank" rel="noreferrer">Open it in Google Drive</a>.</p>
          </div>
          <div className="card" style={{ flex: '1 1 280px', padding: 14, gap: 2 }}>
            <div className="small" style={{ fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--faint)', padding: '4px 8px 8px' }}>{lessons.length} lessons</div>
            {lessons.map((x, i) => (
              <Link key={x.id} href={`/learn/${slug}?l=${x.id}`} className={'lesson' + (x.id === current!.id ? ' on' : '')}>
                <span className="n">{i + 1}</span>
                <span>{x.title}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </Shell>
  );
}
