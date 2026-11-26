import Link from 'next/link';

export default function TopBar({ right }: { right?: React.ReactNode }) {
  return (
    <header className="noprint" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap', padding: '14px 24px', background: 'var(--indigo-deep)' }}>
      <Link href="/" style={{ background: '#fff', borderRadius: 12, padding: '6px 12px', display: 'block' }}>
        <img src="/logo.png" alt="Healthcare Hustlers — home" style={{ display: 'block', width: 150, height: 'auto' }} />
      </Link>
      {right ?? <Link href="/login" style={{ color: '#D3D5F2', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>Already enrolled? Sign in</Link>}
    </header>
  );
}
