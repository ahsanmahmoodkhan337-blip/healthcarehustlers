import { revalidatePath } from 'next/cache';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { folderIdFromLink, folderUrl } from '@/lib/drive';
import { syncBatch } from '@/lib/sync';

export const dynamic = 'force-dynamic';

function fields(form: FormData) {
  const link = String(form.get('folder') || '');
  return {
    course_id: Number(form.get('course')),
    name: String(form.get('name') || '').trim().slice(0, 80),
    schedule: String(form.get('schedule') || '').slice(0, 120),
    drive_folder_id: link ? folderIdFromLink(link) : null,
    tutor_id: String(form.get('tutor') || '') || null,
  };
}

async function create(form: FormData) {
  'use server';
  await requireRole('admin');
  const f = fields(form);
  if (!f.name || !f.course_id) return;
  const { data } = await db().from('batches').insert(f).select('id').single();
  if (data && f.drive_folder_id) { try { await syncBatch(data.id); } catch (e) { console.error(e); } }
  revalidatePath('/admin/batches');
}

async function update(form: FormData) {
  'use server';
  await requireRole('admin');
  const id = Number(form.get('id'));
  const f = fields(form);
  await db().from('batches').update({ ...f, active: form.get('active') === 'on' }).eq('id', id);
  if (f.drive_folder_id) { try { await syncBatch(id); } catch (e) { console.error(e); } }
  revalidatePath('/admin/batches');
}

export default async function Batches() {
  const me = await requireRole('admin');
  const { data: courses } = await db().from('courses').select('id, name').order('sort');
  const { data: tutors } = await db().from('profiles').select('id, full_name').in('role', ['tutor', 'admin']).order('full_name');
  const { data: batches } = await db().from('batches').select('*').order('active', { ascending: false }).order('course_id');
  const { data: counts } = await db().from('enrollments').select('batch_id').eq('kind', 'live').eq('status', 'active');

  const Fields = ({ b }: { b?: any }) => (
    <div className="row" style={{ alignItems: 'stretch' }}>
      <label className="f" style={{ flex: '1 1 180px' }}>Course
        <select name="course" defaultValue={b?.course_id}>{(courses || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </label>
      <label className="f" style={{ flex: '1 1 140px' }}>Batch name<input name="name" required defaultValue={b?.name} placeholder="Batch 15" /></label>
      <label className="f" style={{ flex: '1 1 180px' }}>Schedule<input name="schedule" defaultValue={b?.schedule} placeholder="Mon–Fri · 9:00 PM" /></label>
      <label className="f" style={{ flex: '1 1 180px' }}>Tutor
        <select name="tutor" defaultValue={b?.tutor_id || ''}><option value="">— none —</option>{(tutors || []).map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select>
      </label>
      <label className="f" style={{ flex: '2 1 300px' }}>Recordings folder link<input name="folder" defaultValue={b?.drive_folder_id ? folderUrl(b.drive_folder_id) : ''} placeholder="https://drive.google.com/drive/folders/…" /></label>
    </div>
  );

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="batches" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Live batches</h1>
        <p>Each batch belongs to one course and has its own classroom, tutor and Drive folder for daily recordings. Students only see the batches they're added to.</p>
      </div>
      <form action={create} className="card">
        <h2>New batch</h2>
        <Fields />
        <button className="btn" style={{ alignSelf: 'flex-end' }}>Create batch</button>
      </form>
      {(batches || []).map((b) => (
        <form key={b.id} action={update} className="card" style={b.active ? undefined : { opacity: 0.6 }}>
          <input type="hidden" name="id" value={b.id} />
          <div className="row between">
            <h2>{(courses || []).find((c) => c.id === b.course_id)?.name} · {b.name}</h2>
            <span className="small muted">{(counts || []).filter((c) => c.batch_id === b.id).length} students</span>
          </div>
          <Fields b={b} />
          <div className="row between">
            <label className="small" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="active" defaultChecked={b.active} style={{ height: 16, width: 16 }} /> Active (untick when the batch finishes)</label>
            <button className="btn ghost sm">Save</button>
          </div>
        </form>
      ))}
    </Shell>
  );
}
