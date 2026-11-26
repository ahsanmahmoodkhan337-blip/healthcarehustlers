import Link from 'next/link';
import TopBar from '@/components/TopBar';
import { OFFICIAL_SITE } from '@/lib/constants';

const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
  <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
    <span style={{ flex: 'none', width: 30, height: 30, borderRadius: '50%', background: 'var(--blue-tint)', color: 'var(--blue-dark)', fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>
    <span>{children}</span>
  </div>
);

export default function LivePage() {
  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="head">
          <span className="pill info" style={{ alignSelf: 'flex-start' }}>LIVE LMS</span>
          <h1 style={{ fontSize: 32 }}>Join a live batch</h1>
          <p>Live batches are enrolled on our official website. Once you're enrolled there, your LMS access is set up for you automatically.</p>
        </div>
        <div className="card" style={{ padding: 28, gap: 16 }}>
          <Step n={1}>Enrol in your course on <b>healthcarehustlers.org</b>.</Step>
          <Step n={2}>You'll get an email from us with a link to set your LMS password.</Step>
          <Step n={3}>Sign in to open your course's live classroom: the daily class link, recordings, homework and your tutor.</Step>
          <div className="row" style={{ marginTop: 4 }}>
            <a className="btn" href={OFFICIAL_SITE}>Enrol on healthcarehustlers.org ↗</a>
            <Link className="btn ghost" href="/login">Already enrolled? Sign in</Link>
          </div>
        </div>
        <div className="notice info">Each course has its own classroom. You'll only see the classroom for the course you enrolled in.</div>
      </main>
    </>
  );
}
