import { revalidatePath } from 'next/cache';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { listAccessRequests, resolveAccessRequest, folderUrl, serviceAccountEmail } from '@/lib/drive';
import { fmtDateTime } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function resolve(form: FormData) {
  'use server';
  await requireRole('admin');
  try {
    await resolveAccessRequest(String(form.get('folder')), String(form.get('proposal')), form.get('accept') === '1');
  } catch (e) {
    console.error(e);
  }
  revalidatePath('/admin/drive');
}

type Folder = { id: string; label: string; courseId: number; batchId: number | null };

export default async function DriveRequests() {
  const me = await requireRole('admin');
  const supa = db();
  const { data: courses } = await supa.from('courses').select('id, name, recorded_folder_id').order('sort');
  const { data: batches } = await supa.from('batches').select('id, name, course_id, drive_folder_id, courses(name)').eq('active', true);
  const folders: Folder[] = [
    ...(courses || []).filter((c) => c.recorded_folder_id).map((c) => ({ id: c.recorded_folder_id!, label: c.name + ' · Recorded', courseId: c.id, batchId: null })),
    ...(batches || []).filter((b) => b.drive_folder_id).map((b: any) => ({ id: b.drive_folder_id, label: b.courses?.name + ' · ' + b.name, courseId: b.course_id, batchId: b.id })),
  ];

  const { data: active } = await supa.from('enrollments').select('course_id, batch_id, kind, profiles(email)').eq('status', 'active');
  const allowed = (f: Folder, email: string) =>
    (active || []).some((e: any) =>
      e.profiles?.email?.toLowerCase() === email &&
      e.course_id === f.courseId &&
      (f.batchId ? e.batch_id === f.batchId : e.kind === 'recorded')
    );

  const results = await Promise.all(
    folders.map(async (f) => {
      try {
        return { f, reqs: await listAccessRequests(f.id), error: '' };
      } catch (e: any) {
        return { f, reqs: [], error: e.message as string };
      }
    })
  );
  const total = results.reduce((n, r) => n + r.reqs.length, 0);

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="drive" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Drive access requests</h1>
        <p>Everyone who pressed "Request access" on a lecture folder. Approve only emails the LMS shows as enrolled. Google then emails the student automatically.</p>
      </div>
      {folders.length === 0 && <div className="notice wait">No Drive folders are linked yet. Add them in "Courses &amp; folders" and "Live batches".</div>}
      {folders.length > 0 && total === 0 && results.every((r) => !r.error) && <div className="notice ok">No requests waiting.</div>}
      {results.map(({ f, reqs, error }) => (
        <div key={f.id} className="card tight">
          <div className="row between" style={{ padding: '14px 0' }}>
            <h2>{f.label}</h2>
            <a className="small" href={folderUrl(f.id)} target="_blank" rel="noreferrer">Open in Drive ↗</a>
          </div>
          {error && (
            <div className="notice wait" style={{ marginBottom: 14 }}>
              Can't read requests for this folder. Share the folder with <b className="mono">{serviceAccountEmail() || 'the service account'}</b> as <b>Editor</b>, or approve requests from Google Drive directly. <span className="small">({error.slice(0, 120)})</span>
            </div>
          )}
          {reqs.map((r) => {
            const ok = allowed(f, r.requesterEmail);
            return (
              <div key={r.proposalId} className="item">
                <div className="grow"><b>{r.requesterEmail}</b><div className="small muted">{fmtDateTime(r.createTime)}</div></div>
                <span className={'pill ' + (ok ? 'ok' : 'bad')}>{ok ? 'Enrolled in this course' : 'Not enrolled'}</span>
                {ok && (
                  <form action={resolve}><input type="hidden" name="folder" value={f.id} /><input type="hidden" name="proposal" value={r.proposalId} /><input type="hidden" name="accept" value="1" /><button className="btn sm">Approve</button></form>
                )}
                <form action={resolve}><input type="hidden" name="folder" value={f.id} /><input type="hidden" name="proposal" value={r.proposalId} /><input type="hidden" name="accept" value="0" /><button className="btn danger sm">Decline</button></form>
              </div>
            );
          })}
          {!error && reqs.length === 0 && <p className="small muted" style={{ paddingBottom: 14 }}>No requests.</p>}
        </div>
      ))}
    </Shell>
  );
}
