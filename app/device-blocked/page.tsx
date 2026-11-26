import TopBar from '@/components/TopBar';
import { signOut } from '../login/actions';
import { WHATSAPP } from '@/lib/constants';
import { currentProfile } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DeviceBlocked() {
  const me = await currentProfile();
  const msg = encodeURIComponent(`Hi, please reset my LMS devices. My email: ${me?.email || ''}`);
  return (
    <>
      <TopBar right={<form action={signOut}><button className="btn ghost sm">Sign out</button></form>} />
      <main className="wrap" style={{ maxWidth: 560 }}>
        <div className="card" style={{ padding: 32, gap: 16 }}>
          <div className="notice bad" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <b style={{ fontSize: 18 }}>This device isn't registered</b>
            <span>Your account is already in use on one computer and one phone. For your security, it can't be opened on any other device.</span>
          </div>
          <p className="muted">Changed your phone or laptop? Ask us to reset your devices, then sign in again from the new one.</p>
          <a className="btn lime" href={`https://wa.me/${WHATSAPP}?text=${msg}`}>Request a device reset on WhatsApp</a>
        </div>
      </main>
    </>
  );
}
