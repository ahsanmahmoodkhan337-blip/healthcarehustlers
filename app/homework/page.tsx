import { revalidatePath } from 'next/cache';
import Shell, { STUDENT_NAV } from '@/components/Shell';
import { requireStudent } from '@/lib/auth';
import { myEnrolments } from '@/lib/student';
import { db } from '@/lib/supabase';
import { fmtDate } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function submit(form: FormData) {
  'use server';
  const me = await requireStudent();
  const assignmentId = Number(form.get('assignment'));
  const note = String(form.get('note') || '').slice(0, 4000);
  const file = form.get('file') as File | null;
  const { data: a } = await db().from('assignments').select('id, batch_id, student_id').eq('id', assignmentId).maybeSingle();
  if (!a) return;
  const allowed = (await myEnrolments(me.id)).some((e) => e.batch_id === a.batch_id) && (!a.student_id || a.student_id === me.id);
  if (!allowed) return;
  let path: string | null = null;
  if (file && file.size > 0 && file.size <= 15 * 1024 * 1024) {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);
    path = `homework/${a.id}/${me.id}.${ext}`;
    await db().storage.from('uploads').upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type || 'application/octet-stream', upsert: true });
  }
  const { data: existing } = await db().from('submissions').select('id, file_path').eq('assignment_id', a.id).eq('student_id', me.id).maybeSingle();
  if (existing) {
    await db().from('submissions').update({ note, file_path: path || existing.file_path, submitted_at: new Date().toISOString() }).eq('id', existing.id);
  } else {
    await db().from('submissions').insert({ assignment_id: a.id, student_id: me.id, note, file_path: path });
  }
  revalidatePath('/homework');
}

export default async function Homework() {
  const me = await requireStudent();
  const batchIds = (await myEnrolments(me.id)).map((e) => e.batch_id).filter(Boolean) as number[];
  const { data: list } = batchIds.length
    ? await db()
        .from('assignments')
        .select('id, title, details, due_date, student_id, batches(name, courses(name))')
        .in('batch_id', batchIds)
        .or(`student_id.is.null,student_id.eq.${me.id}`)
        .order('created_at', { ascending: false })
    : { data: [] as any[] };
  const { data: subs } = await db().from('submissions').select('assignment_id, grade, feedback, submitted_at').eq('student_id', me.id);
  const subOf = (id: number) => (subs || []).find((s) => s.assignment_id === id);

  return (
    <Shell label="Student portal" nav={STUDENT_NAV} active="homework" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Homework</h1>
        <p>Tasks assigned by your tutor. Upload your answer before the due date.</p>
      </div>
      {(list || []).length === 0 && <div className="notice info">No homework yet. Homework is assigned in live batches.</div>}
      {(list || []).map((a: any) => {
        const s = subOf(a.id);
        return (
          <div key={a.id} className="card">
            <div className="row between">
              <div className="grow">
                <b style={{ fontSize: 16 }}>{a.title}</b>
                <div className="small muted">{a.batches?.courses?.name} · {a.batches?.name}{a.due_date ? ' · Due ' + fmtDate(a.due_date) : ''}</div>
              </div>
              <span className={'pill ' + (s?.grade ? 'ok' : s ? 'info' : 'wait')}>{s?.grade ? 'Graded · ' + s.grade : s ? 'Submitted' : 'Pending'}</span>
            </div>
            {a.details && <p className="muted" style={{ whiteSpace: 'pre-wrap' }}>{a.details}</p>}
            {s?.feedback && <div className="notice ok"><b>Tutor feedback:</b> {s.feedback}</div>}
            <form action={submit} className="row" style={{ alignItems: 'stretch' }}>
              <input type="hidden" name="assignment" value={a.id} />
              <input type="file" name="file" style={{ flex: '1 1 220px' }} />
              <input name="note" placeholder="Note for your tutor (optional)" style={{ flex: '2 1 240px' }} />
              <button className="btn">{s ? 'Resubmit' : 'Submit'}</button>
            </form>
          </div>
        );
      })}
    </Shell>
  );
}
