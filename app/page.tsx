import Link from 'next/link';
import './landing.css';

const Tick = ({ color }: { color: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
    <path d="M5 12l5 5 9-10" />
  </svg>
);

export default function Home() {
  return (
    <div className="land">
      <div className="ring" style={{ width: 720, height: 720, top: -360, border: '1px solid #262A8A' }} />
      <div className="ring" style={{ width: 1080, height: 1080, top: -540, border: '1px solid #1D2178' }} />

      <header>
        <a href="https://healthcarehustlers.org" className="logo"><img src="/logo.png" alt="Healthcare Hustlers — Be a Med Hero!" /></a>
        <Link href="/login" className="btn ghost" style={{ background: 'transparent', color: '#fff', borderColor: '#3A3FA8' }}>Student sign in</Link>
      </header>

      <section className="hero">
        <div className="kicker">Be a Med Hero!</div>
        <h1>Healthcare Hustlers Learning Portal</h1>
        <p>Two ways to train in Medical Billing, Coding, Scribing, Prior Authorization, AR and Dental Billing. Choose yours.</p>
      </section>

      <section className="paths">
        <div className="path">
          <div className="bar" style={{ background: 'var(--lime)' }} />
          <div className="in">
            <div className="row between">
              <div className="icon" style={{ background: 'var(--lime-tint)' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3F8A0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 9l5 3-5 3z" /></svg>
              </div>
              <span className="pill ok">SELF-PACED</span>
            </div>
            <div>
              <h2>Access Offline Lectures</h2>
              <p className="muted">Complete recorded courses, already uploaded. Start the day you're approved and learn at your own pace.</p>
            </div>
            <ul>
              <li><Tick color="#3F8A0B" />Full course videos, lesson by lesson</li>
              <li><Tick color="#3F8A0B" />Choose one course or several</li>
              <li><Tick color="#3F8A0B" />Ask tutors questions privately</li>
            </ul>
            <div style={{ flex: 1 }} />
            <div className="row" style={{ alignItems: 'baseline' }}>
              <b style={{ fontSize: 30, fontWeight: 800 }}>PKR 10,000</b>
              <span className="muted">≈ US$36 per course</span>
            </div>
            <div className="row">
              <Link href="/enrol" className="btn lime">Enrol in offline lectures</Link>
              <Link href="/login" className="btn ghost" style={{ height: 54 }}>Sign in</Link>
            </div>
          </div>
        </div>

        <div className="path">
          <div className="bar" style={{ background: 'var(--blue)' }} />
          <div className="in">
            <div className="row between">
              <div className="icon" style={{ background: 'var(--blue-tint)' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2E35D8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" /></svg>
              </div>
              <span className="pill info">● LIVE DAILY</span>
            </div>
            <div>
              <h2>Access Live LMS</h2>
              <p className="muted">Join a batch with daily live classes, your course's own classroom, homework and tutor support.</p>
            </div>
            <ul>
              <li><Tick color="#2E35D8" />Daily class link posted in your classroom</li>
              <li><Tick color="#2E35D8" />Lecture recording uploaded the same day</li>
              <li><Tick color="#2E35D8" />Homework, grading and private Q&amp;A</li>
            </ul>
            <div style={{ flex: 1 }} />
            <p className="muted small">Enrol on our official website. Your LMS login is created for you automatically.</p>
            <div className="row">
              <Link href="/live" className="btn">Join a live batch</Link>
              <Link href="/login" className="btn ghost" style={{ height: 54 }}>Sign in</Link>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <span>One account = one student, one computer and one phone</span>
        <span>Videos are view-only</span>
        <span>Healthcare Hustlers (SMC-Private) Limited</span>
      </footer>
    </div>
  );
}
