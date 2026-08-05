/**
 * Normalizes user input toward E.164 (server also validates).
 * Strips spaces; ensures a leading + when digits are present.
 */
export function normalizePhoneInput(raw: string): string {
  let s = raw.trim().replace(/\s+/g, '');
  if (s.length === 0) return s;
  if (!s.startsWith('+')) {
    s = `+${s.replace(/^\+/, '')}`;
  }
  return s;
}
