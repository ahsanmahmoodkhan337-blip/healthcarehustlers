import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

async function add(form: FormData) {
  'use server';
  await requireRole('admin');
  const name = String(form.get('name') || '').trim();
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  const role = form.get('role') === 'admin' ? 'admin' : 'tutor';
  const supa = db();
  const { data: existing } = await supa.from('profiles').select('id').eq('email', email).maybeSingle();
  if (existing) {
    await supa.from('profiles').update({ role, status: 'active' }).eq('id', existing.id);
  } else {
    if (password.length < 8) redirect('/admin/staff?e=password');
    const { data, error } = await supa.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
    if (error || !data.user) redirect('/admin/staff?e=' + encodeURIComponent(error?.message || 'failed'));
    await supa.from('profiles').insert({ id: data.user.id, full_name: name, email, role, status: 'active' });
  }
  revalidatePath('/admin/staff');
}

async function demote(form: FormData) {
  'use server';
  const me = await requireRole('admin');
  const id = String(form.get('id'));
  if (id === me.id) return;
  await db().from('profiles').update({ role: 'student', status: 'revoked' }).eq('id', id);
  await db().from('batches').update({ tutor_id: null }).eq('tutor_id', id);
  revalidatePath('/admin/staff');
}

export default async function Staff({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const me = await requireRole('admin');
  const { e } = await searchParams;
  const { data: staff } = await db().from('profiles').select('id, full_name, email, role').in('role', ['tutor', 'admin']).order('role');

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="staff" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Tutors &amp; admins</h1>
        <p>Tutors see only the batches assigned to them. Admins see everything. Staff accounts are not device-locked.</p>
      </div>
      <form action={add} className="card">
        <h2>Add a tutor or admin</h2>
        <div className="row" style={{ alignItems: 'stretch' }}>
          <label className="f">Full name<input name="name" required /></label>
          <label className="f">Email<input name="email" type="email" required /></label>
          <label className="f">Password (new accounts)<input name="password" type="text" minLength={8} placeholder="At least 8 characters" /></label>
          <label className="f" style={{ flex: '0 1 160px' }}>Role<select name="role"><option value="tutor">Tutor</option><option value="admin">Admin</option></select></label>
        </div>
        {e && <div className="notice bad">{e === 'password' ? 'New accounts need a password of at least 8 characters.' : e}</div>}
        <button className="btn" style={{ alignSelf: 'flex-end' }}>Add</button>
      </form>
      <div className="card tight">
        {(staff || []).map((s) => (
          <div key={s.id} className="item">
            <div className="grow"><b>{s.full_name}</b><div className="small muted">{s.email}</div></div>
            <span className={'pill ' + (s.role === 'admin' ? 'info' : 'ok')}>{s.role === 'admin' ? 'Admin' : 'Tutor'}</span>
            {s.id !== me.id && <form action={demote}><input type="hidden" name="id" value={s.id} /><button className="btn danger sm">Remove access</button></form>}
          </div>
        ))}
      </div>
    </Shell>
  );
}
