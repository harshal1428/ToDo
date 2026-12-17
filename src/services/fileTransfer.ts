import * as RNFS from '@dr.pogodin/react-native-fs';
import Share from 'react-native-share';
import type { BackupPayload } from '../types/backup';
import { toBase64Utf8 } from '../utils/base64';

const BACKUP_MIME = 'application/json';

export function serializeBackup(backup: BackupPayload): string {
  return JSON.stringify(backup, null, 2);
}

function backupFilename(backup: BackupPayload): string {
  const stamp = backup.exportedAt.replace(/[:.]/g, '-');
  return `todo-backup-${stamp}.json`;
}

function isUserCancellation(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /cancel|dismiss/i.test(message);
}

/**
 * Shares the JSON as a base64 attachment. `useInternalStorage` lets
 * react-native-share create the temp file in app-specific storage, which is
 * required on Android 11+ and avoids manual FileProvider/storage permissions.
 */
export async function shareBackupFile(backup: BackupPayload): Promise<void> {
  const base64 = toBase64Utf8(serializeBackup(backup));

  try {
    await Share.open({
      title: 'ToDo backup',
      subject: 'ToDo backup',
      message: 'My ToDo data backup',
      url: `data:${BACKUP_MIME};base64,${base64}`,
      type: BACKUP_MIME,
      filename: backupFilename(backup),
      failOnCancel: false,
      useInternalStorage: true,
    });
  } catch (error) {
    if (isUserCancellation(error)) {
      return;
    }
    throw new Error(
      error instanceof Error
        ? `Could not share backup: ${error.message}`
        : 'Could not share backup.',
    );
  }
}

/** Uses the native document picker; the returned path can be read with RNFS. */
export async function pickBackupFile(): Promise<string | null> {
  const paths = await RNFS.pickFile({
    mimeTypes: [BACKUP_MIME, 'text/plain'],
  });
  return paths[0] ?? null;
}

export async function readBackupFile(path: string): Promise<string> {
  return RNFS.readFile(path, 'utf8');
}
