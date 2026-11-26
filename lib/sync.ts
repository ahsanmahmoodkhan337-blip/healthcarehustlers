import { db } from './supabase';
import { listVideos } from './drive';

/** "01 - Introduction to billing.mp4" → position 1, title "Introduction to billing" */
export function parseName(fileName: string) {
  const base = fileName.replace(/\.[A-Za-z0-9]{2,4}$/, '');
  const m = base.match(/^\s*(\d{1,4})\s*[-_.):]*\s*(.*)$/);
  if (m) return { position: Number(m[1]), title: (m[2] || base).replace(/[_]+/g, ' ').trim() || base };
  return { position: 9999, title: base.replace(/[_]+/g, ' ').trim() };
}

async function syncFolder(folderId: string, courseId: number, batchId: number | null) {
  const videos = await listVideos(folderId);
  const supa = db();
  let q = supa.from('lessons').select('id, drive_file_id, file_name').eq('course_id', courseId);
  q = batchId ? q.eq('batch_id', batchId) : q.is('batch_id', null);
  const { data: existing } = await q;
  const known = new Map((existing || []).map((l) => [l.drive_file_id, l]));
  const seen = new Set<string>();
  let added = 0;

  for (const v of videos) {
    seen.add(v.id);
    const parsed = parseName(v.name);
    const row = known.get(v.id);
    if (!row) {
      await supa.from('lessons').insert({
        course_id: courseId,
        batch_id: batchId,
        drive_file_id: v.id,
        file_name: v.name,
        title: parsed.title,
        position: parsed.position === 9999 ? 5000 + added : parsed.position,
        created_at: v.createdTime,
      });
      added++;
    } else if (row.file_name !== v.name) {
      // File renamed in Drive: follow the new name.
      await supa.from('lessons').update({ file_name: v.name, title: parsed.title, position: parsed.position }).eq('id', row.id);
    }
  }
  // Files deleted from Drive disappear from the LMS.
  const gone = (existing || []).filter((l) => !seen.has(l.drive_file_id)).map((l) => l.id);
  if (gone.length) await supa.from('lessons').delete().in('id', gone);
  return { added, removed: gone.length, total: videos.length };
}

export async function syncCourse(courseId: number) {
  const { data: c } = await db().from('courses').select('id, recorded_folder_id').eq('id', courseId).single();
  if (!c?.recorded_folder_id) return { added: 0, removed: 0, total: 0 };
  const r = await syncFolder(c.recorded_folder_id, c.id, null);
  await db().from('courses').update({ last_synced_at: new Date().toISOString() }).eq('id', c.id);
  return r;
}

export async function syncBatch(batchId: number) {
  const { data: b } = await db().from('batches').select('id, course_id, drive_folder_id').eq('id', batchId).single();
  if (!b?.drive_folder_id) return { added: 0, removed: 0, total: 0 };
  const r = await syncFolder(b.drive_folder_id, b.course_id, b.id);
  await db().from('batches').update({ last_synced_at: new Date().toISOString() }).eq('id', b.id);
  return r;
}

/** Re-checks a folder if it hasn't been checked in the last few minutes. Never throws. */
export async function syncIfStale(kind: 'course' | 'batch', id: number, lastSynced: string | null, minutes = 5) {
  if (lastSynced && Date.now() - new Date(lastSynced).getTime() < minutes * 60_000) return;
  try {
    if (kind === 'course') await syncCourse(id);
    else await syncBatch(id);
  } catch (e) {
    console.error('[sync]', e);
  }
}

export async function syncAll() {
  const { data: courses } = await db().from('courses').select('id').not('recorded_folder_id', 'is', null);
  const { data: batches } = await db().from('batches').select('id').eq('active', true).not('drive_folder_id', 'is', null);
  const results: string[] = [];
  for (const c of courses || []) {
    try { const r = await syncCourse(c.id); results.push(`course ${c.id}: +${r.added}`); } catch (e: any) { results.push(`course ${c.id}: ${e.message}`); }
  }
  for (const b of batches || []) {
    try { const r = await syncBatch(b.id); results.push(`batch ${b.id}: +${r.added}`); } catch (e: any) { results.push(`batch ${b.id}: ${e.message}`); }
  }
  return results;
}
