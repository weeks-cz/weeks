import 'server-only'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { TOKEN_RE } from './schema'

/** Token do odkazu v e-mailu. Vzniká až při odeslání, v databázi je jen otisk. */
export function novyOdkaz(): string {
  return randomBytes(32).toString('base64url')
}

export function jeTokenOdkazu(v: unknown): v is string {
  return typeof v === 'string' && TOKEN_RE.test(v)
}

/** Token má 256 náhodných bitů, obyčejný SHA-256 tedy stačí. */
export function otiskTokenu(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function normalizujEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * Otisk adresy. Adresy se dají uhodnout, proto HMAC s klíčem, který má jen
 * server (stejný zdroj klíče jako `registrationToken`), ne holý SHA-256.
 */
export function otiskEmailu(email: string): string {
  const klic = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!klic) throw new Error('SUPABASE_SERVICE_ROLE_KEY chybí, otisk e-mailu nejde spočítat')
  return createHmac('sha256', klic).update(`rozepsana:${normalizujEmail(email)}`).digest('hex')
}
