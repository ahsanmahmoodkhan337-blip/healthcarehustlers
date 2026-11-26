import Link from 'next/link';
import { signOut } from '@/app/login/actions';

export type NavItem = { href: string; label: string; key: string };

export default function Shell({
  label,
  nav,
  active,
  name,
  sub,
  children,
}: {
  label: string;
  nav: NavItem[];
  active: string;
  name: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="shell">
      <nav className="side noprint">
        <Link href="/" className="brand"><img src="/logo.png" alt="Healthcare Hustlers" /></Link>
        <div className="label">{label}</div>
        {nav.map((n) => (
          <Link key={n.key} href={n.href} className={'nav' + (n.key === active ? ' on' : '')}>{n.label}</Link>
        ))}
        <div className="me">
          <b>{name}</b>
          {sub && <small>{sub}</small>}
          <form action={signOut} style={{ marginTop: 10 }}>
            <button style={{ background: 'none', border: 'none', color: '#D3D5F2', padding: 0, cursor: 'pointer', font: 'inherit', fontSize: 13, textDecoration: 'underline' }}>Sign out</button>
          </form>
        </div>
      </nav>
      <main className="main">{children}</main>
    </div>
  );
}

export const STUDENT_NAV: NavItem[] = [
  { key: 'learn', href: '/learn', label: 'Recorded courses' },
  { key: 'classroom', href: '/classroom', label: 'Live classes' },
  { key: 'ask', href: '/ask', label: 'Ask my tutor' },
  { key: 'homework', href: '/homework', label: 'Homework' },
];

export const TUTOR_NAV: NavItem[] = [
  { key: 'inbox', href: '/tutor', label: 'Inbox' },
  { key: 'class', href: '/tutor/class', label: "Today's class" },
  { key: 'homework', href: '/tutor/homework', label: 'Homework' },
];

export const ADMIN_NAV: NavItem[] = [
  { key: 'payments', href: '/admin', label: 'Payments' },
  { key: 'students', href: '/admin/students', label: 'Students' },
  { key: 'live', href: '/admin/live', label: 'Add live students' },
  { key: 'drive', href: '/admin/drive', label: 'Drive requests' },
  { key: 'courses', href: '/admin/courses', label: 'Courses & folders' },
  { key: 'batches', href: '/admin/batches', label: 'Live batches' },
  { key: 'staff', href: '/admin/staff', label: 'Tutors & admins' },
  { key: 'inbox', href: '/tutor', label: 'Tutor view' },
];
