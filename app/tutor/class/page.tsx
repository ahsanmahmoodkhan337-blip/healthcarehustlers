import { revalidatePath } from 'next/cache';
import Shell, { TUTOR_NAV, ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { tutorBatches } from '@/lib/tutor';
import { db } from '@/lib/supabase';
import { syncBatch } from '@/lib/sync';
import { folderUrl } from '@/lib/drive';
import { fmtDate, fmtDateTime } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function mine(batchId: number) {
  const me = await requireRole('tutor');
  const ok = (await tutorBatches(me)).some((b) => b.id === batchId);
  return ok ? me : null;
}

async function postLink(form: FormData) {
  'use server';
  const id = Number(form.get('batch'));
  if (!(await mine(id))) return;
  const link = String(form.get('link') || '').trim();
  if (!/^https:\/\//.test(link)) return;
  await db().from('batches').update({
    meeting_link: link,
    meeting_time: String(form.get('time') || '').slice(0, 40),
    meeting_title: String(form.get('title') || '').slice(0, 200),
    meeting_posted_at: new Date().toISOString(),
  }).eq('id', id);
  revalidatePath('/tutor/class');
}

async function syncNow(form: FormData) {
  'use server';
  const id = Number(form.get('batch'));
  if (!(await mine(id))) return;
  try { await syncBatch(id); } catch (e) { console.error(e); }
  revalidatePath('/tutor/class');
}

async function editLesson(form: FormData) {
  'use server';
  const id = Number(form.get('lesson'));
  const { data: l } = await db().from('lessons').select('id, batch_id').eq('id', id).maybeSingle();
  if (!l?.batch_id || !(await mine(l.batch_id))) return;
  const title = String(form.get('title') || '').trim().slice(0, 200);
  const hidden = form.get('hidden') === 'on';
  await db().from('lessons').update({ ...(title ? { title } : {}), hidden }).eq('id', id);
  revalidatePath('/tutor/class');
}

export default async function TodayClass() {
  const me = await requireRole('tutor');
  const batches = await tutorBatches(me);
  const ids = batches.map((b) => b.id);
  const { data: lessons } = ids.length
    ? await db().from('lessons').select('id, batch_id, title, hidden, created_at').in('batch_id', ids).order('created_at', { ascending: false })
    : { data: [] as any[] };
  const { data: counts } = ids.length
    ? await db().from('enrollments').select('batch_id').in('batch_id', ids).eq('status', 'active')
    : { data: [] as any[] };

  return (
    <Shell label={me.role === 'admin' ? 'Admin · tutor view' : 'Tutor portal'} nav={me.role === 'admin' ? ADMIN_NAV : TUTOR_NAV} active="class" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Today's class</h1>
        <p>Post the meeting link before class. After class, drop the recording into the batch's Drive folder; it appears for students automatically.</p>
      </div>
      {batches.length === 0 && <div className="notice info">No live batches are assigned to you yet. Ask an admin to assign you in "Live batches".</div>}
      {batches.map((b) => {
        const today = b.meeting_posted_at && fmtDate(b.meeting_posted_at) === fmtDate(new Date().toISOString());
        const recs = (lessons || []).filter((l) => l.batch_id === b.id);
        return (
          <div key={b.id} className="card" style={{ gap: 16 }}>
            <div className="row between">
              <h2 style={{ fontSize: 20 }}>{b.courses.name} · {b.name}</h2>
              <span className="small muted">{(counts || []).filter((c) => c.batch_id === b.id).length} students</span>
            </div>
            <form action={postLink} className="stack">
              <input type="hidden" name="batch" value={b.id} />
              <b>1 · Meeting link</b>
              <div className="row" style={{ alignItems: 'stretch' }}>
                <label className="f" style={{ flex: '3 1 280px' }}>Zoom or Google Meet link<input name="link" type="url" required defaultValue={b.meeting_link || ''} placeholder="https://…" /></label>
                <label className="f" style={{ flex: '1 1 120px' }}>Time<input name="time" defaultValue={b.meeting_time || ''} placeholder="8:00 PM" /></label>
                <label className="f" style={{ flex: '2 1 220px' }}>Topic<input name="title" defaultValue={today ? b.meeting_title || '' : ''} placeholder="Lecture 18: ICD-10-CM guidelines" /></label>
              </div>
              <div className="row between">
                <span className={'pill ' + (today ? 'ok' : 'wait')}>{today ? 'Posted today ' + fmtDateTime(b.meeting_posted_at) : 'Not posted yet today'}</span>
                <button className="btn">Post to classroom</button>
              </div>
            </form>
            <div className="stack">
              <b>2 · Recordings</b>
              {b.drive_folder_id ? (
                <div className="row" style={{ padding: 14, borderRadius: 12, background: 'var(--bg)' }}>
                  <span className="grow">Upload to the batch's Drive folder. Start the file name with the lecture number, e.g. <span className="mono">18 - ICD-10 guidelines.mp4</span></span>
                  <a className="btn ghost sm" href={folderUrl(b.drive_folder_id)} target="_blank" rel="noreferrer">Open Drive folder ↗</a>
                  <form action={syncNow}><input type="hidden" name="batch" value={b.id} /><button className="btn sm">Check for new videos</button></form>
                </div>
              ) : (
                <div className="notice wait">No Drive folder is linked to this batch yet. An admin can add it in "Live batches".</div>
              )}
              {recs.map((l) => (
                <form key={l.id} action={editLesson} className="item" style={{ padding: '8px 0' }}>
                  <input type="hidden" name="lesson" value={l.id} />
                  <span className="small muted" style={{ width: 90 }}>{fmtDate(l.created_at)}</span>
                  <input name="title" defaultValue={l.title} style={{ flex: '1 1 220px', height: 38 }} />
                  <label className="small" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="hidden" defaultChecked={l.hidden} style={{ height: 16, width: 16 }} /> Hidden</label>
                  <button className="btn ghost sm">Save</button>
                </form>
              ))}
            </div>
          </div>
        );
      })}
    </Shell>
  );
}
