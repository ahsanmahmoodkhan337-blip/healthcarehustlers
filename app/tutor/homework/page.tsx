import { revalidatePath } from 'next/cache';
import Shell, { TUTOR_NAV, ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { tutorBatches } from '@/lib/tutor';
import { db } from '@/lib/supabase';
import { fmtDate, fmtDateTime } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function assign(form: FormData) {
  'use server';
  const me = await requireRole('tutor');
  const batchId = Number(form.get('batch'));
  if (!(await tutorBatches(me)).some((b) => b.id === batchId)) return;
  const title = String(form.get('title') || '').trim().slice(0, 200);
  if (!title) return;
  let studentId: string | null = null;
  const email = String(form.get('student') || '').trim().toLowerCase();
  if (email) {
    const { data: p } = await db().from('profiles').select('id').eq('email', email).maybeSingle();
    if (!p) return;
    studentId = p.id;
  }
  await db().from('assignments').insert({
    batch_id: batchId,
    student_id: studentId,
    title,
    details: String(form.get('details') || '').slice(0, 4000),
    due_date: String(form.get('due') || '') || null,
    created_by: me.id,
  });
  revalidatePath('/tutor/homework');
}

async function grade(form: FormData) {
  'use server';
  const me = await requireRole('tutor');
  const id = Number(form.get('id'));
  const { data: s } = await db().from('submissions').select('id, assignments(batch_id)').eq('id', id).maybeSingle();
  const batchId = (s as any)?.assignments?.batch_id;
  if (!s || !(await tutorBatches(me)).some((b) => b.id === batchId)) return;
  await db().from('submissions').update({ grade: String(form.get('grade') || '').slice(0, 40), feedback: String(form.get('feedback') || '').slice(0, 2000) }).eq('id', id);
  revalidatePath('/tutor/homework');
}

export default async function TutorHomework() {
  const me = await requireRole('tutor');
  const batches = await tutorBatches(me);
  const ids = batches.map((b) => b.id);
  const { data: list } = ids.length
    ? await db()
        .from('assignments')
        .select('id, title, due_date, batch_id, student_id, batches(name, courses(name)), submissions(id, note, file_path, grade, feedback, submitted_at, profiles(full_name, email))')
        .in('batch_id', ids)
        .order('created_at', { ascending: false })
    : { data: [] as any[] };

  return (
    <Shell label={me.role === 'admin' ? 'Admin · tutor view' : 'Tutor portal'} nav={me.role === 'admin' ? ADMIN_NAV : TUTOR_NAV} active="homework" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Homework</h1>
        <p>Assign tasks to a whole batch or to one student, then grade what comes in.</p>
      </div>
      {batches.length > 0 && (
        <form action={assign} className="card">
          <h2>New assignment</h2>
          <div className="row" style={{ alignItems: 'stretch' }}>
            <label className="f" style={{ flex: '2 1 260px' }}>Title<input name="title" required placeholder="e.g. Code 10 inpatient charts" /></label>
            <label className="f" style={{ flex: '1 1 200px' }}>Batch
              <select name="batch">{batches.map((b) => <option key={b.id} value={b.id}>{b.courses.name} · {b.name}</option>)}</select>
            </label>
            <label className="f" style={{ flex: '1 1 150px' }}>Due date<input name="due" type="date" /></label>
          </div>
          <label className="f">Instructions<textarea name="details" rows={3} /></label>
          <label className="f">Only for one student? Enter their email (leave empty for the whole batch)<input name="student" type="email" /></label>
          <button className="btn" style={{ alignSelf: 'flex-end' }}>Assign homework</button>
        </form>
      )}
      {(list || []).map((a: any) => (
        <div key={a.id} className="card">
          <div className="row between">
            <div className="grow"><b style={{ fontSize: 16 }}>{a.title}</b><div className="small muted">{a.batches?.courses?.name} · {a.batches?.name}{a.due_date ? ' · Due ' + fmtDate(a.due_date) : ''}{a.student_id ? ' · one student' : ''}</div></div>
            <span className="pill ok">{(a.submissions || []).length} submitted</span>
          </div>
          {(a.submissions || []).map((s: any) => (
            <form key={s.id} action={grade} className="item">
              <input type="hidden" name="id" value={s.id} />
              <div className="grow">
                <b className="small">{s.profiles?.full_name}</b> <span className="small muted">{fmtDateTime(s.submitted_at)}</span>
                {s.note && <div className="small muted">{s.note}</div>}
                {s.file_path && <a className="small" href={`/api/file?path=${encodeURIComponent(s.file_path)}`} target="_blank" rel="noreferrer">Open submitted file</a>}
              </div>
              <input name="grade" defaultValue={s.grade || ''} placeholder="Grade" style={{ width: 90, height: 38 }} />
              <input name="feedback" defaultValue={s.feedback || ''} placeholder="Feedback" style={{ flex: '1 1 200px', height: 38 }} />
              <button className="btn ghost sm">Save</button>
            </form>
          ))}
        </div>
      ))}
    </Shell>
  );
}
