import Link from 'next/link';
import TopBar from '@/components/TopBar';
import { db } from '@/lib/supabase';
import { fmtDate, pkr, usd, WHATSAPP, WHATSAPP_DISPLAY } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function Done({ searchParams }: { searchParams: Promise<{ o?: string }> }) {
  const { o } = await searchParams;
  const valid = /^[0-9a-f-]{36}$/i.test(o || '');
  const { data: order } = await db()
    .from('orders')
    .select('id, receipt_no, total_pkr, method, created_at, profiles!orders_user_id_fkey(full_name, email), order_items(price_pkr, courses(name))')
    .eq('id', valid ? o! : '00000000-0000-0000-0000-000000000000')
    .maybeSingle();

  if (!order) {
    return (<><TopBar /><main className="wrap"><h1>Receipt not found</h1><Link href="/enrol">Back to enrolment</Link></main></>);
  }
  const p: any = order.profiles;
  const items: any[] = order.order_items || [];
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Payment screenshot for receipt ${order.receipt_no} (${p?.email})`)}`;

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="card" style={{ padding: 32, gap: 16 }}>
          <span className="pill wait" style={{ alignSelf: 'flex-start' }}>Pending admin approval</span>
          <h1>You're almost in</h1>
          <p className="muted">We've received your payment screenshot. You'll get an email at <b style={{ color: 'var(--ink)' }}>{p?.email}</b> as soon as you're approved. Then sign in with that email and the password you chose.</p>

          <div className="receipt">
            <div className="top"><b>Receipt {order.receipt_no}</b><span className="small mono" style={{ color: '#C9CCF0' }}>{fmtDate(order.created_at)}</span></div>
            <div className="body">
              <div className="line"><span className="muted">Student</span><span>{p?.full_name}</span></div>
              {items.map((i, k) => (
                <div key={k} className="line"><span>{i.courses?.name} · Offline lectures</span><b>{pkr(i.price_pkr)}</b></div>
              ))}
              <div className="line"><span className="muted">Paid by</span><span>{order.method}</span></div>
              <div className="total"><b style={{ fontSize: 18 }}>Total</b><span style={{ textAlign: 'right' }}><b className="big">{pkr(order.total_pkr)}</b><span className="muted" style={{ display: 'block' }}>{usd(order.total_pkr)}</span></span></div>
            </div>
          </div>

          <p className="muted">Please also send the same screenshot on WhatsApp so we can approve it faster.</p>
          <div className="row noprint">
            <a className="btn lime" href={wa}>Send screenshot on WhatsApp · {WHATSAPP_DISPLAY}</a>
            <Link className="btn ghost" href={`/receipt/${order.id}`}>Print / save receipt</Link>
          </div>
        </div>
      </main>
    </>
  );
}
