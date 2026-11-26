'use server';

import { redirect } from 'next/navigation';
import { db } from '@/lib/supabase';
import { currentProfile } from '@/lib/auth';
import { PAYMENT_METHODS, pkr } from '@/lib/constants';
import { notifyAdmin } from '@/lib/mail';

export type EnrolState = { error?: string };

export async function submitEnrolment(_prev: EnrolState, form: FormData): Promise<EnrolState> {
  const supa = db();
  const me = await currentProfile();

  const courseIds = form.getAll('course').map((v) => Number(v)).filter(Boolean);
  const method = String(form.get('method') || '');
  const shot = form.get('screenshot') as File | null;

  if (!courseIds.length) return { error: 'Please choose at least one course.' };
  if (!PAYMENT_METHODS.some((m) => m.id === method)) return { error: 'Please choose how you paid.' };
  if (!shot || shot.size === 0) return { error: 'Please attach your payment screenshot.' };
  if (shot.size > 8 * 1024 * 1024) return { error: 'The screenshot is too large (8 MB max).' };
  if (!/^image\//.test(shot.type) && shot.type !== 'application/pdf') return { error: 'The screenshot must be an image or PDF.' };

  const { data: courses } = await supa.from('courses').select('id, name, price_pkr').in('id', courseIds);
  if (!courses?.length) return { error: 'Those courses were not found.' };

  let userId: string;
  let email: string;
  let name: string;

  if (me) {
    if (me.role !== 'student') return { error: 'Staff accounts cannot enrol. Sign out first.' };
    userId = me.id;
    email = me.email;
    name = me.full_name;
  } else {
    name = String(form.get('full_name') || '').trim();
    email = String(form.get('email') || '').trim().toLowerCase();
    const phone = String(form.get('phone') || '').trim();
    const password = String(form.get('password') || '');
    const confirm = String(form.get('confirm') || '');
    if (name.length < 2) return { error: 'Please enter your full name.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' };
    if (phone.replace(/\D/g, '').length < 10) return { error: 'Please enter your WhatsApp number.' };
    if (password.length < 8) return { error: 'Your password must be at least 8 characters.' };
    if (password !== confirm) return { error: 'The two passwords do not match.' };

    const { data: existing } = await supa.from('profiles').select('id').eq('email', email).maybeSingle();
    if (existing) return { error: 'This email already has an account. Please sign in first, then enrol in more courses from your portal.' };

    const { data: created, error } = await supa.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name },
    });
    if (error || !created.user) return { error: 'We could not create your account: ' + (error?.message || 'unknown error') };
    userId = created.user.id;
    await supa.from('profiles').insert({ id: userId, full_name: name, email, phone, role: 'student', status: 'pending' });
  }

  const total = courses.reduce((s, c) => s + c.price_pkr, 0);
  const { data: receiptNo } = await supa.rpc('next_receipt_no');

  const { data: order, error: orderErr } = await supa
    .from('orders')
    .insert({ receipt_no: receiptNo, user_id: userId, total_pkr: total, method })
    .select('id, receipt_no')
    .single();
  if (orderErr || !order) return { error: 'Could not save your order. Please try again.' };

  const ext = (shot.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'png';
  const path = `receipts/${order.id}.${ext}`;
  const up = await supa.storage.from('uploads').upload(path, Buffer.from(await shot.arrayBuffer()), { contentType: shot.type, upsert: true });
  if (!up.error) await supa.from('orders').update({ screenshot_path: path }).eq('id', order.id);

  await supa.from('order_items').insert(courses.map((c) => ({ order_id: order.id, course_id: c.id, price_pkr: c.price_pkr })));

  for (const c of courses) {
    const { data: has } = await supa
      .from('enrollments')
      .select('id, status')
      .eq('user_id', userId)
      .eq('course_id', c.id)
      .eq('kind', 'recorded')
      .is('batch_id', null)
      .maybeSingle();
    if (!has) await supa.from('enrollments').insert({ user_id: userId, course_id: c.id, kind: 'recorded', status: 'pending', order_id: order.id });
  }

  await notifyAdmin(
    `New payment to approve: ${order.receipt_no}`,
    `<p style="font-size:15px;line-height:1.6"><b>${name}</b> (${email}) paid <b>${pkr(total)}</b> by ${method} for: ${courses.map((c) => c.name).join(', ')}.</p>
     <p><a href="${process.env.SITE_URL}/admin/payments">Open payments in the LMS</a></p>`
  );

  redirect(`/enrol/done?o=${order.id}`);
}
