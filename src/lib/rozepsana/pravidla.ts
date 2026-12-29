/**
 * Rozepsaná přihláška: přepínač, lhůty a rozhodování bez I/O.
 *
 * Rodič po 1. kroku přihlášky dostane možnost dokončit ji později z e-mailu.
 * Rozepsaná přihláška není přihláška: nedrží místo a nikde se nepočítá.
 */

const HODINA = 60 * 60 * 1000
const DEN = 24 * HODINA

/** Jak dlouho se rozepsaná přihláška drží od posledního uložení. */
export const PLATNOST_MS = 30 * DEN
export const PLATNOST_DNI = 30

/**
 * Nejkratší nečinnost před prvním e-mailem. Vyplnění pěti kroků trvá minuty;
 * tři hodiny pokryjí i toho, kdo si odskočí nebo se jde zeptat druhého rodiče.
 * Cron běží jednou denně, takže e-mail přijde 3 až 27 hodin po uložení.
 */
export const PRVNI_EMAIL_PO_MS = 3 * HODINA

/**
 * Starší uložení už první e-mail nedostane. Chrání před zprávou „z ničeho nic“
 * po delším vypnutí i po smazání evidence odeslaných e-mailů (30 dní).
 */
export const PRVNI_EMAIL_NEJPOZDEJI_MS = 3 * DEN

/** Připomenutí: nejdřív tři dny po prvním e-mailu, po deseti dnech už ne. */
export const PRIPOMENUTI_PO_MS = 3 * DEN
export const PRIPOMENUTI_NEJPOZDEJI_MS = 10 * DEN

/**
 * Strop e-mailů na jeden běh cronu. Resend je společný s potvrzením platby;
 * nával rozepsaných přihlášek (i podvržených) nesmí vyčerpat jeho limit.
 */
export const MAX_EMAILU_NA_BEH = 40

/**
 * Přepínač celé funkce, výchozí stav je vypnuto. Na náhledu Vercelu se zapnout
 * nedá: náhled píše do ostré databáze a posílá přes ostrý Resend.
 */
export function rozepsanaZapnuta(env: Record<string, string | undefined> = process.env): boolean {
  return env.ROZEPSANA_PRIHLASKA?.trim() === '1' && env.VERCEL_ENV !== 'preview'
}

export type DruhEmailu = 'prvni' | 'pripomenuti'

/**
 * Který e-mail má teď odejít. `odeslano` je řádek evidence pro stejnou adresu,
 * `null` = na adresu za posledních 30 dní nic neodešlo.
 */
export function dalsiEmail(
  ulozeno: Date,
  odeslano: { prvni: Date; pripomenuti: Date | null } | null,
  ted: Date
): DruhEmailu | null {
  const necinnost = ted.getTime() - ulozeno.getTime()
  if (necinnost < PRVNI_EMAIL_PO_MS) return null
  if (!odeslano) return necinnost <= PRVNI_EMAIL_NEJPOZDEJI_MS ? 'prvni' : null
  if (odeslano.pripomenuti) return null
  const odPrvniho = ted.getTime() - odeslano.prvni.getTime()
  return odPrvniho >= PRIPOMENUTI_PO_MS && odPrvniho <= PRIPOMENUTI_NEJPOZDEJI_MS ? 'pripomenuti' : null
}
