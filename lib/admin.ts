import { db } from './supabase';
import { sendWelcome, sendLiveInvite, sendMail } from './mail';
import { removeAccess } from './drive';

export async function approveOrder(orderId: string, adminId: string) {
  const supa = db();
  const { data: order } = await supa
    .from('orders')
    .select('id, status, user_id, profiles!orders_user_id_fkey(full_name, email, status), order_items(courses(name))')
    .eq('id', orderId)
    .maybeSingle();
  if (!order || order.status === 'approved') return;
  await supa.from('orders').update({ status: 'approved', approved_at: new Date().toISOString(), approved_by: adminId }).eq('id', orderId);
  await supa.from('enrollments').update({ status: 'active' }).eq('order_id', orderId);
  const p: any = order.profiles;
  if (p?.status === 'pending') await supa.from('profiles').update({ status: 'active' }).eq('id', order.user_id);
  const names = ((order.order_items as any[]) || []).map((i) => i.courses?.name).filter(Boolean);
  await sendWelcome(p.email, p.full_name, names, 'recorded');
}

export async function rejectOrder(orderId: string, reason: string) {
  const supa = db();
  const { data: order } = await supa.from('orders').select('id, user_id, profiles!orders_user_id_fkey(full_name, email)').eq('id', orderId).maybeSingle();
  if (!order) return;
  await supa.from('orders').update({ status: 'rejected' }).eq('id', orderId);
  await supa.from('enrollments').delete().eq('order_id', orderId).eq('status', 'pending');
  const p: any = order.profiles;
  await sendMail(
    p.email,
    'About your Healthcare Hustlers payment',
    'We could not confirm your payment',
    `<p style="font-size:15px;line-height:1.6">Hi ${p.full_name}, we couldn't match your payment screenshot to a received payment.${reason ? ' Reason: ' + reason.replace(/</g, '') : ''}</p><p style="font-size:15px;line-height:1.6">Please message us on WhatsApp at 0335 0340888 and we'll sort it out.</p>`
  );
}

function randomPassword() {
  return crypto.randomUUID() + 'Aa1!';
}

async function setPasswordLink(email: string) {
  const { data } = await db().auth.admin.generateLink({ type: 'recovery', email });
  const hash = data?.properties?.hashed_token;
  return `${process.env.SITE_URL}/auth/confirm?type=recovery&token_hash=${hash}`;
}

/** Adds a student to a live batch. Creates the account if needed and emails a "set your password" link. */
export async function addLiveStudent(input: { name: string; email: string; phone: string; batchId: number }) {
  const supa = db();
  const email = input.email.trim().toLowerCase();
  const { data: batch } = await supa.from('batches').select('id, course_id, name, courses(name)').eq('id', input.batchId).maybeSingle();
  if (!batch) return { error: 'Batch not found' };
  let { data: profile } = await supa.from('profiles').select('id, full_name, status, role').eq('email', email).maybeSingle();
  let isNew = false;
  if (!profile) {
    const { data: created, error } = await supa.auth.admin.createUser({ email, password: randomPassword(), email_confirm: true, user_metadata: { full_name: input.name } });
    if (error || !created.user) return { error: error?.message || 'Could not create account' };
    await supa.from('profiles').insert({ id: created.user.id, full_name: input.name, email, phone: input.phone, role: 'student', status: 'active' });
    profile = { id: created.user.id, full_name: input.name, status: 'active', role: 'student' };
    isNew = true;
  } else if (profile.status === 'pending') {
    await supa.from('profiles').update({ status: 'active' }).eq('id', profile.id);
  }
  const { data: has } = await supa.from('enrollments').select('id').eq('user_id', profile.id).eq('batch_id', batch.id).maybeSingle();
  if (has) await supa.from('enrollments').update({ status: 'active' }).eq('id', has.id);
  else await supa.from('enrollments').insert({ user_id: profile.id, course_id: batch.course_id, batch_id: batch.id, kind: 'live', status: 'active' });

  const courseName = (batch as any).courses?.name + ' · ' + batch.name;
  if (isNew) await sendLiveInvite(email, input.name, courseName, await setPasswordLink(email));
  else await sendWelcome(email, profile.full_name, [courseName + ' (live)'], 'live');
  return { ok: true, isNew };
}

export async function resendPasswordLink(email: string, name: string) {
  await sendLiveInvite(email, name, 'Healthcare Hustlers LMS', await setPasswordLink(email));
}

/** Blocks a student and removes their email from every course/batch Drive folder they had. */
export async function revokeStudent(userId: string) {
  const supa = db();
  await supa.from('profiles').update({ status: 'revoked' }).eq('id', userId);
  await supa.from('devices').delete().eq('user_id', userId);
  const { data: p } = await supa.from('profiles').select('email').eq('id', userId).single();
  const { data: en } = await supa.from('enrollments').select('courses(recorded_folder_id), batches(drive_folder_id)').eq('user_id', userId);
  const folders = new Set<string>();
  (en || []).forEach((e: any) => {
    if (e.courses?.recorded_folder_id) folders.add(e.courses.recorded_folder_id);
    if (e.batches?.drive_folder_id) folders.add(e.batches.drive_folder_id);
  });
  const problems: string[] = [];
  for (const f of folders) {
    try { await removeAccess(f, p!.email); } catch (e: any) { problems.push(e.message); }
  }
  // Sign them out everywhere.
  try { await supa.auth.admin.signOut(userId); } catch { /* not supported on all versions */ }
  return problems;
}
