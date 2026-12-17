import {
  applyBackup,
  type ImportMode,
} from '../repositories/backupRepository';
import type { BackupPayload } from '../types/backup';
import { parseBackupJson } from '../utils/backupValidation';

/** Validates first, then applies. Invalid files never touch the database. */
export function importBackupFromJson(
  json: string,
  mode: ImportMode,
): BackupPayload {
  const backup = parseBackupJson(json);
  applyBackup(backup, mode);
  return backup;
}
