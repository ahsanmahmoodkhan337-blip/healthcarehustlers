export const PAYMENT_METHODS = [
  { id: 'UBL', name: 'UBL', detail: 'Account Title: HEALTHCARE HUSTLERS SMC PVT LTD — Account #: PK04UNIL0109000402460895' },
  { id: 'EasyPaisa', name: 'EasyPaisa', detail: 'Account Title: Ahsan Mahmood Khan — Account #: 03105265337' },
  { id: 'PayPal', name: 'PayPal (international transfers)', detail: 'Account #: 333591114926 — Routing #: 031101279' },
];

/** Approximate rate used only to show a US$ figure next to PKR prices. Update when needed. */
export const PKR_PER_USD = 279;

export const WHATSAPP = '923350340888';
export const WHATSAPP_DISPLAY = '0335 0340888';
export const OFFICIAL_SITE = 'https://healthcarehustlers.org';

export const pkr = (n: number) => 'PKR ' + n.toLocaleString('en-US');
export const usd = (n: number) => '≈ US$' + Math.round(n / PKR_PER_USD).toLocaleString('en-US');

export function fmtDate(d: string | null | undefined) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' });
}
export function fmtDateTime(d: string | null | undefined) {
  if (!d) return '';
  return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
}
