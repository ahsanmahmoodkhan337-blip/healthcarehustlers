'use client';

export default function PrintButton() {
  return (
    <button className="btn noprint" style={{ alignSelf: 'flex-start' }} onClick={() => window.print()}>
      Print or save as PDF
    </button>
  );
}
