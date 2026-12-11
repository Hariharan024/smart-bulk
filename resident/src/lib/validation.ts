/** Shared form rules for resident auth (and reused by later modules). */

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function normalisePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  // Tolerate a +91 / 0 prefix without storing it twice.
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function isValidPhone(value: string): boolean {
  return /^[6-9]\d{9}$/.test(normalisePhone(value));
}

export function usernameProblem(value: string): string | null {
  const clean = value.trim().toLowerCase();
  if (!clean) return 'Choose a username.';
  if (clean.length < 3) return 'Use at least 3 characters.';
  if (clean.length > 30) return 'Keep it to 30 characters.';
  if (!/^[a-z0-9_]+$/.test(clean)) return 'Use only letters, numbers and underscores.';
  return null;
}

export function normaliseUsername(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export function isValidLoginIdentifier(value: string): boolean {
  const clean = value.trim();
  if (!clean) return false;
  if (clean.includes('@')) return isValidEmail(clean);
  return !usernameProblem(clean);
}

export function passwordProblem(value: string): string | null {
  if (value.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(value)) return 'Include at least one letter.';
  if (!/\d/.test(value)) return 'Include at least one number.';
  return null;
}

export function isValidPin(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}
