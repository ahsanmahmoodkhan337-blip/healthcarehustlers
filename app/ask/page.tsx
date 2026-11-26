import { revalidatePath } from 'next/cache';
import Shell, { STUDENT_NAV } from '@/components/Shell';
import { requireStudent } from '@/lib/auth';
import { myEnrolments } from '@/lib/student';
import { db } from '@/lib/supabase';
import { fmtDateTime } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function ask(form: FormData) {
  'use server';
  const me = await requireStudent();
  const body = String(form.get('body') || '').trim().slice(0, 4000);
  const courseId = Number(form.get('course'));
  if (!body || !courseId) return;
  const en = (await myEnrolments(me.id)).find((e) => e.course_id === courseId);
  if (!en) return;
  const { data: q } = await db()
    .from('questions')
    .insert({ student_id: me.id, course_id: courseId, batch_id: en.kind === 'live' ? en.batch_id : null, body })
    .select('id')
    .single();
  if (q) await db().from('question_messages').insert({ question_id: q.id, author_id: me.id, body });
  revalidatePath('/ask');
}

async function followUp(form: FormData) {
  'use server';
  const me = await requireStudent();
  const id = Number(form.get('id'));
  const body = String(form.get('body') || '').trim().slice(0, 4000);
  const { data: q } = await db().from('questions').select('id, student_id').eq('id', id).maybeSingle();
  if (!q || q.student_id !== me.id || !body) return;
  await db().from('question_messages').insert({ question_id: id, author_id: me.id, body });
  await db().from('questions').update({ status: 'open' }).eq('id', id);
  revalidatePath('/ask');
}

export default async function Ask({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireStudent();
  const { c } = await searchParams;
  const enrolments = await myEnrolments(me.id);
  const courses = Array.from(new Map(enrolments.map((e) => [e.course_id, e.courses.name])).entries());
  const { data: questions } = await db()
    .from('questions')
    .select('id, body, status, created_at, courses(name), question_messages(id, author_id, body, created_at, profiles(full_name, role))')
    .eq('student_id', me.id)
    .order('created_at', { ascending: false });

  return (
    <Shell label="Student portal" nav={STUDENT_NAV} active="ask" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Ask my tutor</h1>
        <p>Questions go privately to your tutor's inbox. Only you and your tutors see the reply.</p>
      </div>
      {courses.length === 0 ? (
        <div className="notice info">You can ask questions once you're enrolled in a course.</div>
      ) : (
        <form action={ask} className="card">
          <div className="row" style={{ alignItems: 'stretch' }}>
            <label className="f" style={{ flex: '1 1 200px' }}>Course
              <select name="course" defaultValue={c || String(courses[0][0])}>
                {courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          </div>
          <label className="f">Your question<textarea name="body" rows={3} required placeholder="e.g. When do we use an unspecified code?" /></label>
          <button className="btn" style={{ alignSelf: 'flex-end' }}>Send privately</button>
        </form>
      )}
      {(questions || []).map((q: any) => (
        <div key={q.id} className="card">
          <div className="row between">
            <span className="small muted">{q.courses?.name} · {fmtDateTime(q.created_at)}</span>
            <span className={'pill ' + (q.status === 'answered' ? 'ok' : 'wait')}>{q.status === 'answered' ? 'Answered' : 'Waiting for tutor'}</span>
          </div>
          {(q.question_messages || []).sort((a: any, b: any) => a.id - b.id).map((m: any) => (
            <div key={m.id} style={{ padding: 14, borderRadius: 12, background: m.author_id === me.id ? 'var(--bg)' : 'var(--blue-tint)', alignSelf: m.author_id === me.id ? 'flex-start' : 'flex-end', maxWidth: '90%' }}>
              <b className="small">{m.author_id === me.id ? 'You' : m.profiles?.full_name || 'Tutor'}</b>
              <p style={{ whiteSpace: 'pre-wrap' }}>{m.body}</p>
            </div>
          ))}
          <form action={followUp} className="row">
            <input type="hidden" name="id" value={q.id} />
            <input name="body" placeholder="Reply…" style={{ flex: 1, minWidth: 200 }} />
            <button className="btn ghost sm">Send</button>
          </form>
        </div>
      ))}
    </Shell>
  );
}
