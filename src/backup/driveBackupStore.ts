import { BackupFile } from '../types/backup';
import { BackupStore, BackupStoreError } from './BackupStore';
import { BackupFormatError, parseBackupFile } from './schema';

// The backup in the Drive app-data folder: hidden from the user's Drive and
// readable only by Vinaya. Plain fetch to the Drive v3 REST API.

export const CURRENT_FILE = 'vinaya-backup.json';
export const PREVIOUS_FILE = 'vinaya-backup.prev.json';

const FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD_URL =
  'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
const BOUNDARY = 'vinaya-backup-boundary';

interface DriveFile {
  id: string;
  name: string;
}

// Each name's files, newest first. Two backups running at once on an older
// build could leave more than one file with the same name.
interface BackupFiles {
  current: DriveFile[];
  previous: DriveFile[];
}

async function failure(response: Response): Promise<BackupStoreError> {
  let reason = '';
  try {
    const body = await response.json();
    reason = body?.error?.errors?.[0]?.reason ?? '';
  } catch {}
  if (response.status === 401) {
    return new BackupStoreError('unauthorized', 'Drive access token rejected');
  }
  if (reason === 'storageQuotaExceeded') {
    return new BackupStoreError('full', 'Google Drive is full');
  }
  if (response.status === 403 && reason.startsWith('insufficient')) {
    return new BackupStoreError('unauthorized', `Drive refused: ${reason}`);
  }
  return new BackupStoreError(
    'other',
    `Drive request failed: ${response.status} ${reason}`,
  );
}

export class DriveBackupStore implements BackupStore {
  constructor(
    private readonly getAccessToken: () => Promise<string>,
    private readonly clearAccessToken: (token: string) => Promise<void>,
  ) {}

  // Retries once with a new token when Google rejects the cached one
  private async request(
    url: string,
    init: RequestInit = {},
  ): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      const token = await this.getAccessToken();
      let response: Response;
      try {
        response = await fetch(url, {
          ...init,
          headers: { ...init.headers, Authorization: `Bearer ${token}` },
        });
      } catch (error) {
        throw new BackupStoreError('offline', String(error));
      }
      if (response.status === 401 && attempt === 0) {
        await this.clearAccessToken(token);
        continue;
      }
      if (!response.ok) throw await failure(response);
      return response;
    }
  }

  private async list(): Promise<BackupFiles> {
    const q = encodeURIComponent(
      `name = '${CURRENT_FILE}' or name = '${PREVIOUS_FILE}'`,
    );
    const response = await this.request(
      `${FILES_URL}?spaces=appDataFolder&q=${q}&orderBy=modifiedTime%20desc&fields=files(id,name)`,
    );
    const { files } = (await response.json()) as { files: DriveFile[] };
    return {
      current: files.filter(file => file.name === CURRENT_FILE),
      previous: files.filter(file => file.name === PREVIOUS_FILE),
    };
  }

  private async remove(file: DriveFile): Promise<void> {
    await this.request(`${FILES_URL}/${file.id}`, { method: 'DELETE' });
  }

  // The newest readable backup: the current file, else the previous one. An
  // unreadable file is skipped so it can't block every backup; when none can
  // be read it's as if there were no backup, and the next write replaces them.
  async read(): Promise<BackupFile | null> {
    const { current, previous } = await this.list();
    for (const file of [current[0], previous[0]]) {
      if (!file) continue;
      const response = await this.request(`${FILES_URL}/${file.id}?alt=media`);
      try {
        return parseBackupFile(await response.text());
      } catch (error) {
        if (!(error instanceof BackupFormatError)) throw error;
      }
    }
    return null;
  }

  // The current file becomes the previous one before the new one is uploaded,
  // so a failed upload still leaves the previous backup to read. With no
  // current file, the previous one stays until the upload succeeds.
  async write(backup: BackupFile): Promise<void> {
    const { current, previous } = await this.list();
    const [latest, ...duplicates] = current;
    if (latest) {
      for (const file of previous) await this.remove(file);
      await this.request(`${FILES_URL}/${latest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: PREVIOUS_FILE }),
      });
      for (const file of duplicates) await this.remove(file);
    }

    const metadata = { name: CURRENT_FILE, parents: ['appDataFolder'] };
    const body = [
      `--${BOUNDARY}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(metadata),
      `--${BOUNDARY}`,
      'Content-Type: application/json',
      '',
      JSON.stringify(backup),
      `--${BOUNDARY}--`,
    ].join('\r\n');
    await this.request(UPLOAD_URL, {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${BOUNDARY}` },
      body,
    });
  }

  async delete(): Promise<void> {
    const { current, previous } = await this.list();
    for (const file of [...current, ...previous]) await this.remove(file);
  }
}
