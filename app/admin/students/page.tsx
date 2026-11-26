import { revalidatePath } from 'next/cache';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { revokeStudent, resendPasswordLink } from '@/lib/admin';
import { fmtDate } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function act(form: FormData) {
  'use server';
  await requireRole('admin');
  const id = String(form.get('id'));
  const op = String(form.get('op'));
  const supa = db();
  if (op === 'revoke') await revokeStudent(id);
  if (op === 'restore') await supa.from('profiles').update({ status: 'active' }).eq('id', id);
  if (op === 'reset') await supa.from('devices').delete().eq('user_id', id);
  if (op === 'remove-course') await supa.from('enrollments').update({ status: 'revoked' }).eq('id', Number(form.get('enrollment')));
  if (op === 'password') {
    const { data: p } = await supa.from('profiles').select('email, full_name').eq('id', id).single();
    if (p) await resendPasswordLink(p.email, p.full_name);
  }
  if (op === 'delete') {
    await revokeStudent(id);
    await supa.auth.admin.deleteUser(id);
  }
  revalidatePath('/admin/students');
}

const Btn = ({ id, op, label, danger, extra }: { id: string; op: string; label: string; danger?: boolean; extra?: Record<string, string> }) => (
  <form action={act}>
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="op" value={op} />
    {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
    <button className={'btn sm ' + (danger ? 'danger' : 'ghost')}>{label}</button>
  </form>
);

export default async function Students({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireRole('admin');
  const { q } = await searchParams;
  let query = db()
    .from('profiles')
    .select('id, full_name, email, phone, status, created_at, devices(kind, last_seen), enrollments(id, kind, status, courses(name), batches(name))')
    .eq('role', 'student')
    .order('created_at', { ascending: false })
    .limit(300);
  if (q) query = query.or(`email.ilike.%${q.replace(/[%,()]/g, '')}%,full_name.ilike.%${q.replace(/[%,()]/g, '')}%,phone.ilike.%${q.replace(/[%,()]/g, '')}%`);
  const { data: students } = await query;
  const list: any[] = students || [];

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="students" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Students</h1>
        <p>Each account works on one computer and one phone. Revoke blocks the account at once and removes their email from the Drive folders. Reset devices lets a student register a new laptop or phone.</p>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
        {[
          ['Active', list.filter((s) => s.status === 'active').length],
          ['Waiting approval', list.filter((s) => s.status === 'pending').length],
          ['Recorded enrolments', list.reduce((n, s) => n + s.enrollments.filter((e: any) => e.kind === 'recorded' && e.status === 'active').length, 0)],
          ['Live enrolments', list.reduce((n, s) => n + s.enrollments.filter((e: any) => e.kind === 'live' && e.status === 'active').length, 0)],
        ].map(([k, v]) => (
          <div key={k as string} className="card" style={{ padding: 16, gap: 2 }}><span className="small muted">{k}</span><b style={{ fontSize: 26 }}>{v as number}</b></div>
        ))}
      </div>
      <form className="row">
        <input name="q" defaultValue={q || ''} placeholder="Search name, email or phone" style={{ flex: '1 1 260px' }} />
        <button className="btn ghost">Search</button>
      </form>
      <div className="card tight scroll">
        <table className="table" style={{ minWidth: 860 }}>
          <thead><tr><th>Student</th><th>Courses</th><th>Devices</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.id}>
                <td><b>{s.full_name}</b><div className="small muted">{s.email}</div><div className="small muted">{s.phone} · joined {fmtDate(s.created_at)}</div></td>
                <td>
                  <div className="stack" style={{ gap: 6 }}>
                    {s.enrollments.filter((e: any) => e.status !== 'revoked').map((e: any) => (
                      <div key={e.id} className="row" style={{ gap: 6 }}>
                        <span className={'pill ' + (e.status === 'active' ? (e.kind === 'live' ? 'info' : 'ok') : 'wait')}>{e.courses?.name}{e.kind === 'live' ? ' · ' + (e.batches?.name || 'Live') : ' · Recorded'}</span>
                        <Btn id={s.id} op="remove-course" label="×" extra={{ enrollment: String(e.id) }} />
                      </div>
                    ))}
                  </div>
                </td>
                <td className="small">
                  {['desktop', 'mobile'].map((k) => {
                    const d = s.devices.find((x: any) => x.kind === k);
                    return <div key={k}>{k === 'desktop' ? 'Computer' : 'Phone'}: {d ? 'used ' + fmtDate(d.last_seen) : '—'}</div>;
                  })}
                </td>
                <td><span className={'pill ' + (s.status === 'active' ? 'ok' : s.status === 'pending' ? 'wait' : 'bad')}>{s.status === 'active' ? 'Active' : s.status === 'pending' ? 'Waiting' : 'Revoked'}</span></td>
                <td>
                  <div className="row" style={{ gap: 6 }}>
                    {s.status === 'revoked' ? <Btn id={s.id} op="restore" label="Restore" /> : <Btn id={s.id} op="revoke" label="Revoke" />}
                    <Btn id={s.id} op="reset" label="Reset devices" />
                    <Btn id={s.id} op="password" label="Email password link" />
                    <Btn id={s.id} op="delete" label="Delete" danger />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="muted" style={{ padding: 16 }}>No students found.</p>}
      </div>
    </Shell>
  );
}
