import { previewUrl } from '@/lib/drive';

export function openInDriveUrl(fileId: string) {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

/** Drive video in a locked frame with a moving watermark of the student's identity. */
export default function Player({ fileId, email, phone }: { fileId: string; email: string; phone?: string }) {
  return (
    <div className="player">
      <iframe src={previewUrl(fileId)} allow="autoplay; fullscreen" title="Lesson video" />
      {/* Covers Drive's "open in new window" button so the file isn't opened outside the LMS. */}
      <div className="shield" aria-hidden="true" />
      <div className="wm" aria-hidden="true">{email}{phone ? ' · ' + phone : ''}</div>
    </div>
  );
}
