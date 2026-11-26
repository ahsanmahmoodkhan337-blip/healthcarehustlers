import Link from 'next/link';
import Shell, { STUDENT_NAV } from '@/components/Shell';
import Player, { openInDriveUrl } from '@/components/Player';
import DriveRequestCard from '@/components/DriveRequestCard';
import { requireStudent } from '@/lib/auth';
import { myEnrolments } from '@/lib/student';
import { db } from '@/lib/supabase';
import { syncIfStale } from '@/lib/sync';
import { fmtDate, fmtDateTime, OFFICIAL_SITE } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function Classroom({ searchParams }: { searchParams: Promise<{ c?: string; r?: string }> }) {
  const me = await requireStudent();
  const { c, r } = await searchParams;
  const live = (await myEnrolments(me.id)).filter((e) => e.kind === 'live' && e.batches);
  const { data: courses } = await db().from('courses').select('id, slug, name').order('sort');
  const mine = new Map(live.map((e) => [e.courses.slug, e]));
  const selected = c || live[0]?.courses.slug || courses?.[0]?.slug;
  const en = selected ? mine.get(selected) : undefined;
  const selName = courses?.find((x) => x.slug === selected)?.name || '';

  let recordings: any[] = [];
  if (en?.batches) {
    await syncIfStale('batch', en.batches.id, en.batches.last_synced_at);
    const { data } = await db().from('lessons').select('id, title, drive_file_id, created_at').eq('batch_id', en.batches.id).eq('hidden', false).order('position', { ascending: false }).order('created_at', { ascending: false });
    recordings = data || [];
  }
  const playing = recordings.find((x) => String(x.id) === r);
  const b = en?.batches;
  const postedToday = b?.meeting_posted_at && fmtDate(b.meeting_posted_at) === fmtDate(new Date().toISOString());

  return (
    <Shell label="Student portal" nav={STUDENT_NAV} active="classroom" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Live classes</h1>
        <p>Each course has its own live classroom. You can open the ones you're enrolled in.</p>
      </div>
      <div className="tabs">
        {(courses || []).map((x) => {
          const has = mine.has(x.slug);
          return (
            <Link key={x.id} href={`/classroom?c=${x.slug}`} className={'tab' + (x.slug === selected ? ' on' : has ? '' : ' locked')}>
              <span style={{ fontSize: 10, color: has ? 'var(--lime)' : 'var(--faint)' }}>{has ? '●' : '○'}</span>{x.name}
            </Link>
          );
        })}
      </div>

      {!en || !b ? (
        <div className="card" style={{ alignItems: 'center', textAlign: 'center', padding: 40 }}>
          <b style={{ fontSize: 20 }}>{selName} live classroom is locked</b>
          <p className="muted" style={{ maxWidth: 440 }}>You're not enrolled in a {selName} live batch. Enrol on our official website to get access to its classes, recordings and homework.</p>
          <a className="btn" href={OFFICIAL_SITE}>Enrol on healthcarehustlers.org ↗</a>
        </div>
      ) : (
        <>
          <p className="muted">{en.courses.name} · {b.name}{b.schedule ? ' · ' + b.schedule : ''}</p>
          <div className="card" style={{ background: 'var(--blue)', color: '#fff', border: 'none', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 20, padding: 28 }}>
            <div>
              <div className="small" style={{ fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#C9CCFA' }}>
                {postedToday ? `Today${b.meeting_time ? ' · ' + b.meeting_time : ''}` : 'Next class'}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>{postedToday ? b.meeting_title || 'Live class' : 'Your tutor will post today\'s link here'}</div>
              {b.meeting_posted_at && <div className="small" style={{ color: '#DFE1FD' }}>Link posted {fmtDateTime(b.meeting_posted_at)}</div>}
            </div>
            {postedToday && b.meeting_link ? (
              <a className="btn" href={b.meeting_link} target="_blank" rel="noreferrer" style={{ background: '#fff', color: 'var(--blue-dark)', fontWeight: 800 }}>Join class</a>
            ) : (
              <span className="pill wait">Not posted yet</span>
            )}
          </div>

          {b.drive_folder_id && <DriveRequestCard folders={[{ id: b.drive_folder_id, name: b.name }]} email={me.email} title="Request access to your batch's recordings folder" />}

          {playing && (
            <div className="stack">
              <Player fileId={playing.drive_file_id} email={me.email} phone={me.phone} />
              <div className="row between"><h2>{playing.title}</h2><a className="small" href={openInDriveUrl(playing.drive_file_id)} target="_blank" rel="noreferrer">Not loading? Open in Google Drive</a></div>
            </div>
          )}

          <div className="card tight">
            <div className="row between" style={{ padding: '14px 0' }}>
              <h2>Class recordings</h2>
              <span className="small muted">Uploaded by the end of each class day</span>
            </div>
            {recordings.length === 0 && <p className="muted" style={{ padding: '0 0 16px' }}>No recordings yet.</p>}
            {recordings.map((x) => (
              <div key={x.id} className="item">
                <span className="small muted" style={{ width: 90 }}>{fmtDate(x.created_at)}</span>
                <b className="grow">{x.title}</b>
                <Link href={`/classroom?c=${selected}&r=${x.id}`} style={{ fontWeight: 700 }}>Watch</Link>
              </div>
            ))}
          </div>
          <div className="row">
            <Link className="btn ghost" href="/homework">Homework</Link>
            <Link className="btn ghost" href={`/ask?c=${en.course_id}`}>Ask my tutor</Link>
          </div>
        </>
      )}
    </Shell>
  );
}
