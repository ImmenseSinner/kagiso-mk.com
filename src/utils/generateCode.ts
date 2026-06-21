/**
 * Code generators: OTP, order numbers, appointment codes, tokens, ticket numbers.
 */
import crypto from 'crypto';

/** Random numeric OTP of given length (default 6). */
export function generateOtp(length = 6): string {
  const max = Math.pow(10, length);
  const n = crypto.randomInt(0, max);
  return String(n).padStart(length, '0');
}

/** One-way hash for storing OTPs / codes. */
export function hashCode(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

/** Random hex token. */
export function randomToken(length = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/** Order number like KGS-20260619-AB12. */
export function generateOrderNumber(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `KGS-${ymd}-${suffix}`;
}

/** Ticket number like ENQ-AB12CD. */
export function generateTicketNumber(): string {
  return `ENQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/** Certificate number like KGS-CERT-2026-AB12CD. */
export function generateCertificateNumber(): string {
  const y = new Date().getUTCFullYear();
  const rnd = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `KGS-CERT-${y}-${rnd}`;
}

/** A random session id for anonymous chat. */
export function generateSessionId(): string {
  return crypto.randomBytes(12).toString('hex');
}

/** Normalise a South African phone number to international (no +). */
export function normalisePhone(input?: string): string {
  if (!input) return '';
  let p = String(input).replace(/[^\d+]/g, '');
  if (p.startsWith('+')) p = p.slice(1);
  if (p.startsWith('00')) p = p.slice(2);
  if (p.startsWith('0')) p = '27' + p.slice(1);
  return p;
}

/** Validate an email loosely. */
export function isValidEmail(email?: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

/**
 * Generate a UNIQUE 10-digit numeric appointment booking code, checking a
 * collision-tester function against the DB.
 */
export async function generateUniqueBookingCode(
  exists: (code: string) => Promise<boolean>
): Promise<string> {
  const maxAttempts = 20;
  for (let i = 0; i < maxAttempts; i++) {
    const first = crypto.randomInt(1, 10); // 1-9 keeps it 10 digits
    let rest = '';
    for (let j = 0; j < 9; j++) rest += crypto.randomInt(0, 10);
    const code = `${first}${rest}`;
    if (!(await exists(code))) return code;
  }
  throw new Error('Could not generate a unique booking code.');
}
