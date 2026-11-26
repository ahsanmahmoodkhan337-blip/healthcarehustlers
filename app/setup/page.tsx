import { notFound, redirect } from 'next/navigation';
import TopBar from '@/components/TopBar';
import { db } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

async function hasAdmin() {
  const { count } = await db().from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin');
  return (count || 0) > 0;
}

async function create(form: FormData) {
  'use server';
  if (await hasAdmin()) notFound();
  const name = String(form.get('name') || '').trim();
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  if (!name || !email || password.length < 8) redirect('/setup?e=1');
  const { data, error } = await db().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error || !data.user) redirect('/setup?e=' + encodeURIComponent(error?.message || 'failed'));
  await db().from('profiles').insert({ id: data.user.id, full_name: name, email, role: 'admin', status: 'active' });
  redirect('/login');
}

/** One-time page to create the first admin. Disappears once an admin exists. */
export default async function Setup({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (await hasAdmin()) notFound();
  const { e } = await searchParams;
  return (
    <>
      <TopBar right={<span />} />
      <main className="wrap" style={{ maxWidth: 480 }}>
        <form action={create} className="card" style={{ padding: 28, gap: 16 }}>
          <h1 style={{ fontSize: 24 }}>Create the first admin</h1>
          <p className="muted">This page works only once. After this, add tutors and admins from the admin panel.</p>
          <label className="f">Full name<input name="name" required /></label>
          <label className="f">Email<input name="email" type="email" required /></label>
          <label className="f">Password<input name="password" type="password" minLength={8} required /></label>
          {e && <div className="notice bad">{e === '1' ? 'Fill in all fields; password at least 8 characters.' : e}</div>}
          <button className="btn">Create admin</button>
        </form>
      </main>
    </>
  );
}
