import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import Shell, { TUTOR_NAV, ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { tutorBatches, canSeeQuestion } from '@/lib/tutor';
import { db } from '@/lib/supabase';
import { fmtDateTime } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function reply(form: FormData) {
  'use server';
  const me = await requireRole('tutor');
  const id = Number(form.get('id'));
  const body = String(form.get('body') || '').trim().slice(0, 4000);
  const { data: q } = await db().from('questions').select('id, course_id, batch_id').eq('id', id).maybeSingle();
  if (!q || !body || !(await canSeeQuestion(me, q))) return;
  await db().from('question_messages').insert({ question_id: id, author_id: me.id, body });
  await db().from('questions').update({ status: 'answered' }).eq('id', id);
  revalidatePath('/tutor');
}

export default async function Inbox({ searchParams }: { searchParams: Promise<{ q?: string; all?: string }> }) {
  const me = await requireRole('tutor');
  const { q: qid, all } = await searchParams;
  const batches = await tutorBatches(me);
  let query = db()
    .from('questions')
    .select('id, body, status, created_at, course_id, batch_id, courses(name), batches(name), profiles!questions_student_id_fkey(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (me.role !== 'admin') {
    const batchIds = batches.map((b) => b.id);
    const courseIds = Array.from(new Set(batches.map((b) => b.course_id)));
    const parts = [];
    if (batchIds.length) parts.push(`batch_id.in.(${batchIds.join(',')})`);
    if (courseIds.length) parts.push(`and(batch_id.is.null,course_id.in.(${courseIds.join(',')}))`);
    if (!parts.length) parts.push('id.eq.0');
    query = query.or(parts.join(','));
  }
  if (!all) query = query.eq('status', 'open');
  const { data: list } = await query;
  const items: any[] = list || [];
  const current = items.find((x) => String(x.id) === qid) || items[0];
  const { data: thread } = current
    ? await db().from('question_messages').select('id, author_id, body, created_at, profiles(full_name, role)').eq('question_id', current.id).order('id')
    : { data: [] as any[] };

  return (
    <Shell label={me.role === 'admin' ? 'Admin · tutor view' : 'Tutor portal'} nav={me.role === 'admin' ? ADMIN_NAV : TUTOR_NAV} active="inbox" name={me.full_name} sub={batches.map((b) => b.courses.name + ' · ' + b.name).join(', ') || me.email}>
      <div className="head">
        <h1>Inbox</h1>
        <p>Private questions from your students. Your reply is seen only by that student.</p>
      </div>
      <div className="tabs">
        <Link className={'tab' + (!all ? ' on' : '')} href="/tutor">Waiting for reply</Link>
        <Link className={'tab' + (all ? ' on' : '')} href="/tutor?all=1">All questions</Link>
      </div>
      {items.length === 0 ? (
        <div className="notice ok">No questions waiting. Nice work!</div>
      ) : (
        <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
          <div className="card" style={{ flex: '1 1 280px', padding: 8, gap: 4 }}>
            {items.map((x) => (
              <Link key={x.id} href={`/tutor?q=${x.id}${all ? '&all=1' : ''}`} style={{ display: 'block', padding: 12, borderRadius: 10, textDecoration: 'none', color: 'var(--ink)', background: x.id === current?.id ? 'var(--blue-tint)' : '#fff' }}>
                <div className="row between" style={{ gap: 6 }}><b className="small">{x.profiles?.full_name}</b><span className={'pill ' + (x.status === 'open' ? 'info' : 'ok')}>{x.status === 'open' ? 'New' : 'Replied'}</span></div>
                <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.body}</div>
              </Link>
            ))}
          </div>
          {current && (
            <div className="card" style={{ flex: '999 1 400px', minWidth: 0 }}>
              <div className="row between small muted">
                <span><b style={{ color: 'var(--ink)', fontSize: 16 }}>{current.profiles?.full_name}</b> · {current.courses?.name}{current.batches ? ' · ' + current.batches.name : ' · Recorded'}</span>
                <span>{fmtDateTime(current.created_at)}</span>
              </div>
              {(thread || []).map((m: any) => (
                <div key={m.id} style={{ padding: 14, borderRadius: 12, background: m.profiles?.role === 'student' ? 'var(--bg)' : 'var(--blue-tint)', alignSelf: m.profiles?.role === 'student' ? 'flex-start' : 'flex-end', maxWidth: '90%' }}>
                  <b className="small">{m.profiles?.role === 'student' ? m.profiles?.full_name : m.profiles?.full_name + ' (tutor)'}</b>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{m.body}</p>
                </div>
              ))}
              <form action={reply} className="stack">
                <input type="hidden" name="id" value={current.id} />
                <label className="f">Private reply<textarea name="body" rows={4} required placeholder="Write your answer…" /></label>
                <button className="btn" style={{ alignSelf: 'flex-end' }}>Send reply</button>
              </form>
            </div>
          )}
        </div>
      )}
    </Shell>
  );
}
