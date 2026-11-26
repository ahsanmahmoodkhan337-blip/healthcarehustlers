import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { folderIdFromLink, folderUrl, serviceAccountEmail } from '@/lib/drive';
import { syncCourse } from '@/lib/sync';
import { fmtDateTime } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function saveCourse(form: FormData) {
  'use server';
  await requireRole('admin');
  const id = Number(form.get('id'));
  const link = String(form.get('folder') || '');
  const price = Number(form.get('price'));
  const folder = link ? folderIdFromLink(link) : null;
  await db().from('courses').update({ recorded_folder_id: folder, ...(price > 0 ? { price_pkr: price } : {}) }).eq('id', id);
  if (folder) { try { await syncCourse(id); } catch (e) { console.error(e); } }
  revalidatePath('/admin/courses');
}

async function syncNow(form: FormData) {
  'use server';
  await requireRole('admin');
  try { await syncCourse(Number(form.get('id'))); } catch (e) { console.error(e); }
  revalidatePath('/admin/courses');
}

async function saveLesson(form: FormData) {
  'use server';
  await requireRole('admin');
  await db().from('lessons').update({
    title: String(form.get('title') || '').slice(0, 200),
    description: String(form.get('description') || '').slice(0, 1000),
    position: Number(form.get('position')) || 0,
    hidden: form.get('hidden') === 'on',
  }).eq('id', Number(form.get('id')));
  revalidatePath('/admin/courses');
}

export default async function Courses({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const me = await requireRole('admin');
  const { c } = await searchParams;
  const { data: courses } = await db().from('courses').select('*').order('sort');
  const { data: lessons } = await db().from('lessons').select('id, course_id, title, description, position, hidden, file_name').is('batch_id', null).order('position');
  const { data: en } = await db().from('enrollments').select('course_id').eq('kind', 'recorded').eq('status', 'active');
  const open = (courses || []).find((x) => String(x.id) === c);

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="courses" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Courses &amp; folders</h1>
        <p>Paste each course's Google Drive folder link once. Then just upload videos into that folder, named with a number first (for example <span className="mono">01 - Introduction.mp4</span>), and they appear as lessons automatically.</p>
      </div>
      <div className="notice info">Share every lecture folder with <b className="mono">{serviceAccountEmail() || '(service account not set up yet)'}</b> as <b>Editor</b> so the LMS can read new videos and handle access requests.</div>

      {open ? (
        <>
          <Link href="/admin/courses" style={{ fontWeight: 700, textDecoration: 'none' }}>← All courses</Link>
          <h2 style={{ fontSize: 22 }}>{open.name} · lessons</h2>
          <div className="card tight scroll">
            {(lessons || []).filter((l) => l.course_id === open.id).map((l) => (
              <form key={l.id} action={saveLesson} className="item">
                <input type="hidden" name="id" value={l.id} />
                <input name="position" type="number" defaultValue={l.position} style={{ width: 80, height: 38 }} aria-label="Order" />
                <div className="grow stack" style={{ gap: 6 }}>
                  <input name="title" defaultValue={l.title} style={{ height: 38 }} aria-label="Title" />
                  <input name="description" defaultValue={l.description || ''} placeholder="Short description (optional)" style={{ height: 38 }} />
                  <span className="small muted mono">{l.file_name}</span>
                </div>
                <label className="small" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" name="hidden" defaultChecked={l.hidden} style={{ height: 16, width: 16 }} /> Hidden</label>
                <button className="btn ghost sm">Save</button>
              </form>
            ))}
            {(lessons || []).filter((l) => l.course_id === open.id).length === 0 && <p className="muted" style={{ padding: 16 }}>No videos found yet. Upload to the folder, then press "Check for new videos".</p>}
          </div>
        </>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))' }}>
          {(courses || []).map((x) => (
            <div key={x.id} className="card">
              <div className="row between"><b style={{ fontSize: 17 }}>{x.name}</b><span className="small muted">{(en || []).filter((e) => e.course_id === x.id).length} students</span></div>
              <form action={saveCourse} className="stack">
                <input type="hidden" name="id" value={x.id} />
                <label className="f">Recorded lectures folder link<input name="folder" defaultValue={x.recorded_folder_id ? folderUrl(x.recorded_folder_id) : ''} placeholder="https://drive.google.com/drive/folders/…" /></label>
                <label className="f">Price (PKR)<input name="price" type="number" defaultValue={x.price_pkr} /></label>
                <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }}>Save</button>
              </form>
              <div className="row between">
                <span className="small muted">{(lessons || []).filter((l) => l.course_id === x.id).length} lessons{x.last_synced_at ? ' · checked ' + fmtDateTime(x.last_synced_at) : ''}</span>
                <div className="row" style={{ gap: 6 }}>
                  {x.recorded_folder_id && <form action={syncNow}><input type="hidden" name="id" value={x.id} /><button className="btn sm">Check for new videos</button></form>}
                  <Link className="btn ghost sm" href={`/admin/courses?c=${x.id}`}>Manage lessons</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}
