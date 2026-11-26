import { redirect } from 'next/navigation';
import TopBar from '@/components/TopBar';
import { authClient } from '@/lib/supabase';
import { currentProfile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function save(form: FormData) {
  'use server';
  const password = String(form.get('password') || '');
  const confirm = String(form.get('confirm') || '');
  if (password.length < 8 || password !== confirm) redirect('/set-password?e=1');
  const supabase = await authClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect('/set-password?e=2');
  redirect('/learn');
}

export default async function SetPassword({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const me = await currentProfile();
  if (!me) redirect('/login?e=link');
  return (
    <>
      <TopBar right={<span />} />
      <main className="wrap" style={{ maxWidth: 480 }}>
        <form action={save} className="card" style={{ padding: 28, gap: 16 }}>
          <h1 style={{ fontSize: 24 }}>Set your password</h1>
          <p className="muted">For {me.email}. You'll use this email and password to sign in.</p>
          <label className="f">New password<input name="password" type="password" minLength={8} required /></label>
          <label className="f">Confirm password<input name="confirm" type="password" minLength={8} required /></label>
          {e && <div className="notice bad">{e === '1' ? 'Passwords must match and be at least 8 characters.' : 'Could not save. Your link may have expired; ask us for a new one.'}</div>}
          <button className="btn">Save and continue</button>
        </form>
      </main>
    </>
  );
}
