import { normalizujCislo } from './token'
import { poukazPlati } from './platnost'

/**
 * „Ztratil jsem e-mail s poukazem“ — rozhodovací logika bez I/O (testovatelná).
 *
 * Bezpečnost:
 * - Odpověď je **vždy stejná** (`ODPOVED`), ať objednávka existuje nebo ne,
 *   e-mail sedí nebo ne. Formulář tak neprozradí, které objednávky existují.
 * - Poukaz se posílá **jen na e-mail z objednávky**. Adresa z formuláře slouží
 *   jen k ověření, nikdy jako příjemce.
 * - Cooldown na poukaz (`COOLDOWN_MIN`) + rate limit na IP v route.
 */

export const ODPOVED =
  'Pokud objednávka s tímto číslem a e-mailem existuje, poslali jsme poukaz znovu na e-mail z objednávky. Zkontrolujte i složku hromadné pošty nebo spamu.'

export const COOLDOWN_MIN = 10

export type VysledekZnovu =
  | 'odeslano'
  | 'spatne-cislo'
  | 'nenalezeno'
  | 'jiny-email'
  | 'neplati'
  | 'cooldown'
  | 'chyba-odeslani'

export interface ZnovuZavislosti {
  najdi: (cislo: string) => Promise<{
    registrationId: string
    termId: string
    email: string
    resentAt: string | null
    status: string | null
    payment_status: string | null
  } | null>
  zaber: (registrationId: string) => Promise<boolean>
  uvolni: (registrationId: string, puvodni: string | null) => Promise<void>
  posli: (registrationId: string, email: string, termId: string) => Promise<void>
}

export function stejnyEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

export async function znovuOdeslat(
  deps: ZnovuZavislosti,
  vstup: { cislo: string; email: string }
): Promise<VysledekZnovu> {
  const cislo = normalizujCislo(vstup.cislo)
  if (!cislo) return 'spatne-cislo'
  const nalez = await deps.najdi(cislo)
  if (!nalez) return 'nenalezeno'
  if (!stejnyEmail(nalez.email, vstup.email)) return 'jiny-email'
  if (!poukazPlati(nalez)) return 'neplati'
  if (!(await deps.zaber(nalez.registrationId))) return 'cooldown'
  try {
    await deps.posli(nalez.registrationId, nalez.email, nalez.termId)
    return 'odeslano'
  } catch {
    await deps.uvolni(nalez.registrationId, nalez.resentAt)
    return 'chyba-odeslani'
  }
}
