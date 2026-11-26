import { redirect } from 'next/navigation';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { addLiveStudent } from '@/lib/admin';

export const dynamic = 'force-dynamic';

async function add(form: FormData) {
  'use server';
  await requireRole('admin');
  const batchId = Number(form.get('batch'));
  const lines = String(form.get('people') || '').split('\n').map((l) => l.trim()).filter(Boolean);
  let ok = 0;
  const failed: string[] = [];
  for (const line of lines.slice(0, 200)) {
    const [name, email, phone] = line.split(/[,\t;]/).map((x) => (x || '').trim());
    if (!email || !email.includes('@')) { failed.push(line); continue; }
    const r = await addLiveStudent({ name: name || email.split('@')[0], email, phone: phone || '', batchId });
    if ('error' in r && r.error) failed.push(`${email} (${r.error})`); else ok++;
  }
  redirect(`/admin/live?ok=${ok}&fail=${encodeURIComponent(failed.join(' | '))}`);
}

export default async function AddLive({ searchParams }: { searchParams: Promise<{ ok?: string; fail?: string }> }) {
  const me = await requireRole('admin');
  const { ok, fail } = await searchParams;
  const { data: batches } = await db().from('batches').select('id, name, courses(name)').eq('active', true).order('course_id');

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="live" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Add live students</h1>
        <p>For students who enrolled on healthcarehustlers.org. Each person gets an account for that batch only and an email with a link to set their password. Existing students simply get the batch added.</p>
      </div>
      {ok && <div className="notice ok">{ok} student(s) added and emailed.</div>}
      {fail && <div className="notice bad">Not added: {fail}</div>}
      {(batches || []).length === 0 ? (
        <div className="notice wait">Create a live batch first in "Live batches".</div>
      ) : (
        <form action={add} className="card">
          <label className="f">Batch
            <select name="batch">{(batches || []).map((b: any) => <option key={b.id} value={b.id}>{b.courses?.name} · {b.name}</option>)}</select>
          </label>
          <label className="f">Students, one per line: name, email, phone
            <textarea name="people" rows={8} required placeholder={'Ayesha Khan, ayesha.khan@gmail.com, 03001234567\nBilal Ahmed, bilal@gmail.com, 03111234567'} />
          </label>
          <p className="small muted">Tip: you can paste straight from a spreadsheet (name, email and phone columns).</p>
          <button className="btn" style={{ alignSelf: 'flex-end' }}>Add &amp; send emails</button>
        </form>
      )}
    </Shell>
  );
}
