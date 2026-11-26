import { notFound } from 'next/navigation';
import { db } from '@/lib/supabase';
import { fmtDate, pkr, usd } from '@/lib/constants';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: o } = await db()
    .from('orders')
    .select('receipt_no, total_pkr, method, status, created_at, profiles!orders_user_id_fkey(full_name, email, phone), order_items(price_pkr, courses(name))')
    .eq('id', id)
    .maybeSingle();
  if (!o) notFound();
  const p: any = o.profiles;
  const items: any[] = o.order_items || [];

  return (
    <main className="wrap" style={{ maxWidth: 720 }}>
      <div className="receipt">
        <div className="top" style={{ background: '#fff', color: 'var(--ink)', borderBottom: '1px solid var(--line)' }}>
          <img src="/logo.png" alt="Healthcare Hustlers" style={{ width: 200 }} />
          <div style={{ textAlign: 'right' }}>
            <b style={{ fontSize: 20 }}>Payment receipt</b>
            <div className="small mono muted">{o.receipt_no} · {fmtDate(o.created_at)}</div>
          </div>
        </div>
        <div className="body">
          <div className="line"><span className="muted">Student</span><span>{p?.full_name}</span></div>
          <div className="line"><span className="muted">Email</span><span>{p?.email}</span></div>
          <div className="line"><span className="muted">WhatsApp</span><span>{p?.phone}</span></div>
          {items.map((i, k) => (
            <div key={k} className="line"><span>{i.courses?.name} · Offline lectures</span><b>{pkr(i.price_pkr)}</b></div>
          ))}
          <div className="line"><span className="muted">Payment method</span><span>{o.method}</span></div>
          <div className="line"><span className="muted">Status</span><span>{o.status === 'approved' ? 'Approved' : o.status === 'rejected' ? 'Rejected' : 'Pending approval'}</span></div>
          <div className="total"><b style={{ fontSize: 18 }}>Total</b><span style={{ textAlign: 'right' }}><b className="big">{pkr(o.total_pkr)}</b><span className="muted" style={{ display: 'block' }}>{usd(o.total_pkr)}</span></span></div>
          <p className="small muted" style={{ marginTop: 18 }}>Healthcare Hustlers (SMC-Private) Limited · SECP Reg. No. 0329783 · info@healthcarehustlers.org · +92 335 0340888</p>
        </div>
      </div>
      <PrintButton />
    </main>
  );
}
