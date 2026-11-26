import Link from 'next/link';
import LoginForm from './LoginForm';
import { WHATSAPP } from '@/lib/constants';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const notice = e === 'revoked' ? 'Your access has been removed. Please contact Healthcare Hustlers on WhatsApp.' : e === 'link' ? 'That link has expired or was already used. Ask us on WhatsApp for a new one.' : undefined;
  return (
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px', background: 'var(--indigo-deep)' }}>
      <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 24, padding: 32, display: 'flex', flexDirection: 'column', gap: 20, boxShadow: '0 24px 60px rgba(6,8,40,.45)' }}>
        <Link href="/" style={{ alignSelf: 'center' }}><img src="/logo.png" alt="Healthcare Hustlers — home" style={{ width: 200, display: 'block' }} /></Link>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: 26, marginBottom: 6 }}>Sign in</h1>
          <p className="muted small">Use the email and password you chose when you enrolled. You can sign in once your enrolment is approved.</p>
        </div>
        <LoginForm notice={notice} />
        <div className="notice info small">This device will be registered to your account. Each account works on one computer and one phone.</div>
        <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi, I forgot my LMS password.')}`} style={{ textAlign: 'center', fontSize: 14, fontWeight: 600 }}>Forgot password? Message us on WhatsApp</a>
      </div>
    </main>
  );
}
