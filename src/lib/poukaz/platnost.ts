/**
 * Kdy je poukaz „živý“: přihláška je zaplacená (celá, nebo záloha) a není
 * zrušená ani vrácená.
 *
 * Záloha (`partial`) poukaz pouští: místo dítěte drží už zaplacená záloha,
 * doplatek řeší dárce běžnou cestou (připomínky doplatku). Obchodně je to
 * rozhodnutí pro Lukáše — viz plán `docs/plans/2026-12-04-darkove-poukazy.md`.
 */
export function poukazPlati(reg: { status: string | null; payment_status: string | null }): boolean {
  if (reg.status === 'cancelled') return false
  return reg.payment_status === 'completed' || reg.payment_status === 'partial'
}

/** Text pro stránku poukazu, když neplatí. */
export function procNeplati(reg: { status: string | null; payment_status: string | null }): string {
  if (reg.status === 'cancelled' || reg.payment_status === 'refunded') {
    return 'Přihláška k tomuto poukazu byla zrušena, poukaz proto neplatí.'
  }
  return 'Poukaz bude k dispozici hned po zaplacení přihlášky.'
}
