import { JWT } from 'google-auth-library';

let client: JWT | null = null;

function google(): JWT {
  if (!client) {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON is not set');
    const key = JSON.parse(raw);
    client = new JWT({
      email: key.client_email,
      key: String(key.private_key).replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/drive'],
    });
  }
  return client;
}

export function serviceAccountEmail(): string {
  try {
    return JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '{}').client_email || '';
  } catch {
    return '';
  }
}

async function call(path: string, init?: RequestInit) {
  const { token } = await google().getAccessToken();
  const res = await fetch(`https://www.googleapis.com/drive/v3/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Google Drive ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

/** Accepts a folder link or a bare ID. */
export function folderIdFromLink(input: string): string | null {
  const v = input.trim();
  if (!v) return null;
  const m = v.match(/folders\/([A-Za-z0-9_-]{10,})/) || v.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{10,}$/.test(v)) return v;
  return null;
}

export type DriveVideo = { id: string; name: string; createdTime: string };

/** Lists every video in a folder (and its sub-folders, one level deep). */
export async function listVideos(folderId: string): Promise<DriveVideo[]> {
  const out: DriveVideo[] = [];
  const folders = [folderId];
  const q0 = `'${folderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const subs = await call(`files?q=${encodeURIComponent(q0)}&fields=files(id)&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true`);
  for (const f of subs.files || []) folders.push(f.id);

  for (const fid of folders) {
    let pageToken = '';
    do {
      const q = `'${fid}' in parents and mimeType contains 'video/' and trashed = false`;
      const r = await call(
        `files?q=${encodeURIComponent(q)}&fields=nextPageToken,files(id,name,createdTime)&pageSize=200&supportsAllDrives=true&includeItemsFromAllDrives=true${pageToken ? `&pageToken=${pageToken}` : ''}`
      );
      out.push(...(r.files || []));
      pageToken = r.nextPageToken || '';
    } while (pageToken);
  }
  return out;
}

export type AccessRequest = { proposalId: string; requesterEmail: string; createTime?: string };

/** People who pressed "Request access" on a folder. Needs the service account to be an editor of it. */
export async function listAccessRequests(fileId: string): Promise<AccessRequest[]> {
  const r = await call(`files/${fileId}/accessproposals?pageSize=100`);
  return (r.accessProposals || []).map((p: any) => ({
    proposalId: p.proposalId,
    requesterEmail: String(p.requesterEmailAddress || '').toLowerCase(),
    createTime: p.createTime,
  }));
}

export async function resolveAccessRequest(fileId: string, proposalId: string, accept: boolean) {
  return call(`files/${fileId}/accessproposals/${proposalId}:resolve`, {
    method: 'POST',
    body: JSON.stringify(accept ? { action: 'ACCEPT', role: ['reader'], sendNotification: true } : { action: 'DENY', sendNotification: false }),
  });
}

/** Removes a person's access to a folder (used when an admin revokes a student). */
export async function removeAccess(fileId: string, email: string) {
  const r = await call(`files/${fileId}/permissions?fields=permissions(id,emailAddress)&supportsAllDrives=true`);
  for (const p of r.permissions || []) {
    if (String(p.emailAddress || '').toLowerCase() === email.toLowerCase()) {
      await call(`files/${fileId}/permissions/${p.id}?supportsAllDrives=true`, { method: 'DELETE' });
    }
  }
}

export function folderUrl(id: string) {
  return `https://drive.google.com/drive/folders/${id}`;
}
export function previewUrl(fileId: string) {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}
