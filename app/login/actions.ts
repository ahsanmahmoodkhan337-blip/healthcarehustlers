'use server';

import { redirect } from 'next/navigation';
import { authClient, db } from '@/lib/supabase';

export type LoginState = { error?: string };

export async function signIn(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  if (!email || !password) return { error: 'Enter your email and password.' };

  const supabase = await authClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: 'That email and password don\'t match. Check for typos, or reset your password on WhatsApp.' };

  const { data: p } = await db().from('profiles').select('role, status').eq('id', data.user.id).maybeSingle();
  if (!p) {
    await supabase.auth.signOut();
    return { error: 'No LMS profile was found for this account. Please contact us.' };
  }
  if (p.role === 'admin') redirect('/admin');
  if (p.role === 'tutor') redirect('/tutor');
  if (p.status === 'revoked') {
    await supabase.auth.signOut();
    return { error: 'Your access has been removed. Please contact Healthcare Hustlers on WhatsApp.' };
  }
  if (p.status === 'pending') redirect('/pending');
  redirect('/learn');
}

export async function signOut() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect('/login');
}
