import Link from 'next/link';
import TopBar from '@/components/TopBar';
import { currentProfile } from '@/lib/auth';
import { signOut } from '../login/actions';
import { WHATSAPP, WHATSAPP_DISPLAY } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export default async function Pending() {
  const me = await currentProfile();
  return (
    <>
      <TopBar right={<form action={signOut}><button className="btn ghost sm">Sign out</button></form>} />
      <main className="wrap" style={{ maxWidth: 640 }}>
        <div className="card" style={{ padding: 32, gap: 16 }}>
          <span className="pill wait" style={{ alignSelf: 'flex-start' }}>Waiting for approval</span>
          <h1>Your payment is being checked</h1>
          <p className="muted">Hi {me?.full_name || 'there'}, we've got your enrolment. You'll receive an email at <b style={{ color: 'var(--ink)' }}>{me?.email}</b> as soon as an admin approves it, usually within a few hours.</p>
          <div className="row">
            <a className="btn lime" href={`https://wa.me/${WHATSAPP}`}>WhatsApp us · {WHATSAPP_DISPLAY}</a>
            <Link className="btn ghost" href="/">Back to home</Link>
          </div>
        </div>
      </main>
    </>
  );
}
