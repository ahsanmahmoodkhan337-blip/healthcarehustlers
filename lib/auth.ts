import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { authClient, db } from './supabase';

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'student' | 'tutor' | 'admin';
  status: 'pending' | 'active' | 'revoked';
};

export async function currentProfile(): Promise<Profile | null> {
  const supabase = await authClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await db().from('profiles').select('*').eq('id', data.user.id).maybeSingle();
  return (profile as Profile) ?? null;
}

function deviceKind(ua: string): 'mobile' | 'desktop' {
  return /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua) ? 'mobile' : 'desktop';
}

/**
 * The 1 computer + 1 phone rule. The first computer and the first phone a student
 * signs in from are registered. Any other device is refused until an admin resets.
 */
export async function checkDevice(userId: string): Promise<boolean> {
  const store = await cookies();
  const h = await headers();
  const deviceId = store.get('hh_device')?.value;
  if (!deviceId) return false;
  const ua = h.get('user-agent') ?? '';
  const kind = deviceKind(ua);

  const { data: existing } = await db()
    .from('devices')
    .select('id, device_id')
    .eq('user_id', userId)
    .eq('kind', kind)
    .maybeSingle();

  if (!existing) {
    await db().from('devices').insert({ user_id: userId, device_id: deviceId, kind, user_agent: ua.slice(0, 300) });
    return true;
  }
  if (existing.device_id === deviceId) {
    await db().from('devices').update({ last_seen: new Date().toISOString() }).eq('id', existing.id);
    return true;
  }
  return false;
}

/** Use at the top of every student page. */
export async function requireStudent(): Promise<Profile> {
  const p = await currentProfile();
  if (!p) redirect('/login');
  if (p.role === 'admin') redirect('/admin');
  if (p.role === 'tutor') redirect('/tutor');
  if (p.status === 'pending') redirect('/pending');
  if (p.status === 'revoked') redirect('/login?e=revoked');
  if (!(await checkDevice(p.id))) redirect('/device-blocked');
  return p;
}

export async function requireRole(role: 'tutor' | 'admin'): Promise<Profile> {
  const p = await currentProfile();
  if (!p) redirect('/login');
  if (p.role !== role && !(role === 'tutor' && p.role === 'admin')) redirect('/');
  return p;
}
