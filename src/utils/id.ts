/**
 * Generates a collision-resistant local id.
 * Format: timestamp(base36)-random(base36). No network/crypto dependency.
 */
export function createId(prefix = ''): string {
  const time = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 10);
  const random2 = Math.random().toString(36).slice(2, 8);
  const body = `${time}-${random}${random2}`;
  return prefix ? `${prefix}_${body}` : body;
}

export function nowIso(): string {
  return new Date().toISOString();
}
