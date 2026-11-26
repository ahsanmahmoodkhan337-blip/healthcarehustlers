import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import Shell, { ADMIN_NAV } from '@/components/Shell';
import { requireRole } from '@/lib/auth';
import { db } from '@/lib/supabase';
import { approveOrder, rejectOrder } from '@/lib/admin';
import { fmtDateTime, pkr, usd } from '@/lib/constants';

export const dynamic = 'force-dynamic';

async function approve(form: FormData) {
  'use server';
  const me = await requireRole('admin');
  await approveOrder(String(form.get('id')), me.id);
  revalidatePath('/admin');
}
async function reject(form: FormData) {
  'use server';
  await requireRole('admin');
  await rejectOrder(String(form.get('id')), String(form.get('reason') || ''));
  revalidatePath('/admin');
}

export default async function Payments({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const me = await requireRole('admin');
  const { s } = await searchParams;
  const status = s === 'approved' || s === 'rejected' ? s : 'pending';
  const { data: orders } = await db()
    .from('orders')
    .select('id, receipt_no, total_pkr, method, screenshot_path, status, created_at, approved_at, profiles!orders_user_id_fkey(full_name, email, phone), order_items(price_pkr, courses(name))')
    .eq('status', status)
    .order('created_at', { ascending: status === 'pending' })
    .limit(100);
  const { count: pendingCount } = await db().from('orders').select('id', { count: 'exact', head: true }).eq('status', 'pending');

  return (
    <Shell label="Admin" nav={ADMIN_NAV} active="payments" name={me.full_name} sub={me.email}>
      <div className="head">
        <h1>Payments</h1>
        <p>Approving activates the student's chosen email and password for those courses only, and emails them automatically.</p>
      </div>
      <div className="tabs">
        <Link className={'tab' + (status === 'pending' ? ' on' : '')} href="/admin">Waiting · {pendingCount ?? 0}</Link>
        <Link className={'tab' + (status === 'approved' ? ' on' : '')} href="/admin?s=approved">Approved</Link>
        <Link className={'tab' + (status === 'rejected' ? ' on' : '')} href="/admin?s=rejected">Rejected</Link>
      </div>
      {(orders || []).length === 0 && <div className="notice ok">Nothing here.</div>}
      {(orders || []).map((o: any) => (
        <div key={o.id} className="card">
          <div className="row between">
            <div className="grow">
              <b style={{ fontSize: 16 }}>{o.profiles?.full_name}</b> <span className="small muted">{o.profiles?.email} · {o.profiles?.phone}</span>
              <div className="small muted">{o.receipt_no} · {fmtDateTime(o.created_at)} · paid by <b>{o.method}</b></div>
            </div>
            <div style={{ textAlign: 'right' }}><b style={{ fontSize: 20 }}>{pkr(o.total_pkr)}</b><div className="small muted">{usd(o.total_pkr)}</div></div>
          </div>
          <div className="row">{(o.order_items || []).map((i: any, k: number) => <span key={k} className="pill info">{i.courses?.name}</span>)}</div>
          <div className="row">
            {o.screenshot_path ? <a className="btn ghost sm" href={`/api/file?path=${encodeURIComponent(o.screenshot_path)}`} target="_blank" rel="noreferrer">View screenshot</a> : <span className="pill bad">No screenshot</span>}
            <Link className="btn ghost sm" href={`/receipt/${o.id}`} target="_blank">Receipt</Link>
            {status === 'pending' && (
              <>
                <form action={approve}><input type="hidden" name="id" value={o.id} /><button className="btn sm">Approve &amp; send welcome email</button></form>
                <form action={reject} className="row" style={{ gap: 6 }}>
                  <input type="hidden" name="id" value={o.id} />
                  <input name="reason" placeholder="Reason (optional)" style={{ height: 36, width: 180 }} />
                  <button className="btn danger sm">Reject</button>
                </form>
              </>
            )}
            {status === 'approved' && <span className="pill ok">Approved {fmtDateTime(o.approved_at)}</span>}
          </div>
        </div>
      ))}
    </Shell>
  );
}
