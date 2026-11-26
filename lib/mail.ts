import nodemailer from 'nodemailer';

function transport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function layout(title: string, body: string) {
  const site = process.env.SITE_URL || '';
  return `<!doctype html><html><body style="margin:0;background:#F4F5FB;font-family:Arial,sans-serif;color:#1B1F6B">
  <div style="max-width:560px;margin:0 auto;padding:24px">
    <div style="background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E3E5F2">
      <div style="background:#1B1F6B;padding:20px 24px;text-align:center"><img src="${site}/logo.png" alt="Healthcare Hustlers" width="200" style="background:#fff;border-radius:10px;padding:6px 10px"></div>
      <div style="padding:28px 24px">
        <h1 style="margin:0 0 16px;font-size:22px">${esc(title)}</h1>
        ${body}
      </div>
    </div>
    <p style="font-size:12px;color:#6A6E8E;text-align:center;margin-top:16px">Healthcare Hustlers (SMC-Private) Limited · WhatsApp 0335 0340888</p>
  </div></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="background:#2E35D8;color:#fff;text-decoration:none;padding:14px 24px;border-radius:10px;font-weight:bold;display:inline-block">${esc(label)}</a></p>`;

export async function sendMail(to: string, subject: string, title: string, bodyHtml: string) {
  if (!process.env.SMTP_HOST) {
    console.warn('[mail] SMTP not configured, skipped:', subject, '→', to);
    return;
  }
  try {
    await transport().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html: layout(title, bodyHtml) });
  } catch (e) {
    console.error('[mail] failed', e);
  }
}

export async function sendWelcome(to: string, name: string, courses: string[], kind: 'recorded' | 'live') {
  const site = process.env.SITE_URL || '';
  const list = courses.map((c) => `<li style="margin:4px 0">${esc(c)}</li>`).join('');
  await sendMail(
    to,
    'You are approved — welcome to Healthcare Hustlers LMS',
    `Welcome, ${name || 'student'}!`,
    `<p style="font-size:15px;line-height:1.6">Your enrolment has been approved. You now have access to:</p>
     <ul style="font-size:15px;line-height:1.6">${list}</ul>
     <p style="font-size:15px;line-height:1.6"><b>Your login:</b> ${esc(to)}<br>Use the password you chose when you enrolled.</p>
     ${kind === 'recorded' ? '<p style="font-size:15px;line-height:1.6">After signing in, open your course and press <b>Request access</b> on the lecture folder, using this same Gmail address.</p>' : ''}
     ${button(site + '/login', 'Sign in to the LMS')}
     <p style="font-size:13px;line-height:1.6;color:#4A4F75">Your account works on one computer and one phone, the first two you sign in from. Please don't share your login.</p>`
  );
}

export async function sendLiveInvite(to: string, name: string, course: string, setPasswordLink: string) {
  await sendMail(
    to,
    'Your Healthcare Hustlers live classroom is ready',
    `Welcome, ${name || 'student'}!`,
    `<p style="font-size:15px;line-height:1.6">You're enrolled in the <b>${esc(course)}</b> live batch. Set your password to open your classroom.</p>
     ${button(setPasswordLink, 'Set my password')}
     <p style="font-size:13px;line-height:1.6;color:#4A4F75">Your account works on one computer and one phone, the first two you sign in from.</p>`
  );
}

export async function notifyAdmin(subject: string, html: string) {
  const to = process.env.ADMIN_NOTIFY_EMAIL;
  if (to) await sendMail(to, subject, subject, html);
}
