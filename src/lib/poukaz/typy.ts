/**
 * Dárkový poukaz — sdílené typy a konstanty (klient i server).
 *
 * Poukaz je **zaplacená přihláška na konkrétní turnus**, ne poukaz na částku.
 * V databázi je to řádek `gift_vouchers` navázaný 1 : 1 na `registrations`
 * (migrace 022). Přihláška bez řádku je běžná přihláška.
 */

export const DESIGNY = ['klasik', 'skladaci', 'hravy'] as const
export type PoukazDesign = (typeof DESIGNY)[number]

/** Grafika, která je ve formuláři předvybraná. */
export const VYCHOZI_DESIGN: PoukazDesign = 'klasik'

export const MAX_JMENO = 60
export const MAX_VENOVANI = 280

export interface DesignPopis {
  id: PoukazDesign
  nazev: string
  popis: string
  /** Náhled do formuláře a na /vanoce (vyrenderovaný z PDF, `public/images/poukaz/`). */
  nahled: string
}

export const DESIGN_POPIS: Record<PoukazDesign, DesignPopis> = {
  klasik: {
    id: 'klasik',
    nazev: 'Klasický',
    popis: 'A4, jednostranný, vánoční stromek. Vytisknete a hotovo.',
    nahled: '/images/poukaz/klasik.webp',
  },
  skladaci: {
    id: 'skladaci',
    nazev: 'Přáníčko A5',
    popis: 'Oboustranný tisk, po přeložení přáníčko A5. Uvnitř text a věnování.',
    nahled: '/images/poukaz/skladaci.webp',
  },
  hravy: {
    id: 'hravy',
    nazev: 'Hravý',
    popis: 'Veselý robot s 3D tiskárnou. Pro děti, které baví hry a technika.',
    nahled: '/images/poukaz/hravy.webp',
  },
}

export function jeDesign(v: unknown): v is PoukazDesign {
  return typeof v === 'string' && (DESIGNY as readonly string[]).includes(v)
}

/** Dárková část přihlášky, jak ji posílá formulář. */
export interface DarekVstup {
  design: PoukazDesign
  recipient_name: string | null
  dedication: string | null
}
