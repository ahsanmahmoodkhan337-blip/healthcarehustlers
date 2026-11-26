import { folderUrl } from '@/lib/drive';

export default function DriveRequestCard({ folders, email, title }: { folders: { id: string; name: string }[]; email: string; title: string }) {
  if (!folders.length) return null;
  return (
    <div className="card" style={{ border: '2px solid #C9CCFA', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
      <div style={{ width: 52, height: 52, flex: 'none', borderRadius: 14, background: 'var(--blue-tint)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2E35D8" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg>
      </div>
      <div className="grow" style={{ minWidth: 240 }}>
        <b style={{ fontSize: 16 }}>{title}</b>
        <p className="small muted" style={{ marginTop: 4 }}>
          All lectures are uploaded to this Google Drive folder. Open it while signed in to Google as <b style={{ color: 'var(--ink)' }}>{email}</b> and press <b>Request access</b>. You'll get an email from Google once approved, and the videos below will play.
        </p>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        {folders.map((f) => (
          <a key={f.id} className="btn" href={folderUrl(f.id)} target="_blank" rel="noreferrer">{folders.length > 1 ? f.name + ' folder ↗' : 'Open folder & request access ↗'}</a>
        ))}
      </div>
    </div>
  );
}
