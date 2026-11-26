'use client';

import { useActionState, useState } from 'react';
import { submitEnrolment, type EnrolState } from './actions';
import { PAYMENT_METHODS, PKR_PER_USD } from '@/lib/constants';

type Course = { id: number; name: string; price_pkr: number; lessons: number; owned: boolean };

const fmt = (n: number) => n.toLocaleString('en-US');

export default function EnrolForm({ courses, signedInAs }: { courses: Course[]; signedInAs: string | null }) {
  const [state, action, pending] = useActionState<EnrolState, FormData>(submitEnrolment, {});
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const [method, setMethod] = useState('');
  const [shot, setShot] = useState('');

  const chosen = courses.filter((c) => picked[c.id]);
  const total = chosen.reduce((s, c) => s + c.price_pkr, 0);
  const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <form action={action} className="stack" style={{ gap: 20 }}>
      {signedInAs ? (
        <div className="notice info">Enrolling as <b>{signedInAs}</b>. New courses are added to your existing account.</div>
      ) : (
        <div className="card">
          <h2>1 · Your details</h2>
          <div className="row" style={{ alignItems: 'stretch' }}>
            <label className="f">Full name<input name="full_name" required placeholder="As it should appear on your certificate" /></label>
            <label className="f">Email · this becomes your login<input name="email" type="email" required placeholder="Use your Gmail so you can open the Drive folder" /></label>
            <label className="f">WhatsApp number<input name="phone" type="tel" required placeholder="03xx xxxxxxx" /></label>
            <label className="f">Choose a password<input name="password" type="password" required minLength={8} placeholder="At least 8 characters" /></label>
            <label className="f">Confirm password<input name="confirm" type="password" required minLength={8} placeholder="Type it again" /></label>
          </div>
        </div>
      )}

      <div className="card">
        <h2>{signedInAs ? '1' : '2'} · Choose your courses (one or more)</h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
          {courses.map((c) => (
            <label key={c.id} className="choice" style={c.owned ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}>
              <input
                type="checkbox"
                name="course"
                value={c.id}
                disabled={c.owned}
                checked={!!picked[c.id]}
                onChange={(e) => setPicked({ ...picked, [c.id]: e.target.checked })}
                style={{ accentColor: 'var(--lime-dark)' }}
              />
              <span>
                <b>{c.name}</b>
                <span className="small muted">{c.owned ? 'Already in your account' : c.lessons ? `${c.lessons} video lessons` : 'Full recorded course'}</span>
                <span style={{ display: 'block', fontWeight: 800, marginTop: 4 }}>PKR {fmt(c.price_pkr)} · ≈ US${Math.round(c.price_pkr / PKR_PER_USD)}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="receipt">
        <div className="top">
          <div><b style={{ fontSize: 17 }}>{signedInAs ? '2' : '3'} · Your payment receipt</b><div className="small" style={{ color: '#C9CCF0' }}>Updates as you choose courses</div></div>
          <span className="small mono" style={{ color: '#C9CCF0' }}>{today}</span>
        </div>
        <div className="body">
          {chosen.length === 0 && <p className="muted" style={{ padding: '20px 0', textAlign: 'center' }}>Choose at least one course above to see what you'll pay.</p>}
          {chosen.map((c) => (
            <div key={c.id} className="line">
              <span><b>{c.name}</b><span className="small muted" style={{ display: 'block' }}>Offline lectures</span></span>
              <b>PKR {fmt(c.price_pkr)}</b>
            </div>
          ))}
          <div className="line" style={{ borderBottom: 'none' }}><span className="muted">Courses</span><span>{chosen.length}</span></div>
          <div className="total">
            <b style={{ fontSize: 18 }}>Total to pay</b>
            <span style={{ textAlign: 'right' }}>
              <b className="big">PKR {fmt(total)}</b>
              <span className="muted" style={{ display: 'block' }}>≈ US${fmt(Math.round(total / PKR_PER_USD))}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>{signedInAs ? '3' : '4'} · Pay PKR {fmt(total)} with</h2>
        {PAYMENT_METHODS.map((m) => (
          <label key={m.id} className="choice">
            <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} />
            <span><b>{m.name}</b><span className="small muted mono">{m.detail}</span></span>
          </label>
        ))}
      </div>

      <div className="card">
        <h2>{signedInAs ? '4' : '5'} · Upload payment screenshot</h2>
        <label htmlFor="shot" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 28, border: '2px dashed #C9CCFA', borderRadius: 14, background: '#F8F8FE', cursor: 'pointer', textAlign: 'center' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2E35D8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>
          <b>{shot ? 'Attached: ' + shot : 'Tap to attach your screenshot'}</b>
          <span className="small muted">PNG, JPG or PDF of your transfer receipt</span>
        </label>
        <input id="shot" name="screenshot" type="file" accept="image/*,application/pdf" required onChange={(e) => setShot(e.target.files?.[0]?.name || '')} />
        <div className="notice info">Your account works on <b>one computer and one phone only</b>, the first two you sign in from. Sharing your login will lock the account.</div>
        {state.error && <div className="notice bad" role="alert">{state.error}</div>}
        <button className="btn" style={{ alignSelf: 'flex-end', height: 50 }} disabled={pending || !chosen.length || !method || !shot}>
          {pending ? 'Submitting…' : 'Submit for approval'}
        </button>
      </div>
    </form>
  );
}
