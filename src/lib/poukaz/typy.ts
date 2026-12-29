/**
 * Dárkový poukaz — sdílené typy a konstanty (klient i server).
 *
 * Poukaz je **zaplacená přihláška na konkrétní turnus**, ne poukaz na částku.
 * V databázi je to řádek `gift_vouchers` navázaný 1 : 1 na `registrations`
 * (migrace 022). Přihláška bez řádku je běžná přihláška.
 */

/**
 * Tři rozvržení poukazu. Hodnoty hlídá CHECK v databázi (migrace 022), nové id
 * by zápis odmítlo a dárková přihláška by skončila chybou. Nový vzhled se proto
 * přidává jako edice, ne jako další hodnota tady.
 */

export const DESIGNY = ['klasik', 'skladaci', 'hravy'] as const
export type PoukazDesign = (typeof DESIGNY)[number]

/**
 * Edice ilustrací. Nové objednávky dostávají celoroční, poukazy vydané do konce
 * roku 2026 zůstávají ve vánoční (stromek, vločky, robot v čepici). Edici
 * konkrétního poukazu pozná server z tokenu (`edicePodleTokenu` v `token.ts`).
 */
export type Edice = 'celorocni' | 'vanocni'

/** Grafika, která je ve formuláři předvybraná. */
export const VYCHOZI_DESIGN: PoukazDesign = 'klasik'

export const MAX_JMENO = 60
export const MAX_VENOVANI = 280

export interface DesignPopis {
  id: PoukazDesign
  nazev: string
  popis: string
  /** Náhled do formuláře a na /darek (vyrenderovaný z PDF, `public/images/poukaz/`). */
  nahled: string
}

export const DESIGN_POPIS: Record<PoukazDesign, DesignPopis> = {
  klasik: {
    id: 'klasik',
    nazev: 'Klasický',
    popis: 'A4, jednostranný, raketa s dárky. Vytisknete a hotovo.',
    nahled: '/images/poukaz/klasik-celorocni.webp',
  },
  skladaci: {
    id: 'skladaci',
    nazev: 'Přáníčko A5',
    popis: 'Oboustranný tisk, po přeložení přáníčko A5. Uvnitř text a věnování.',
    nahled: '/images/poukaz/skladaci-celorocni.webp',
  },
  hravy: {
    id: 'hravy',
    nazev: 'Hravý',
    popis: 'Veselý robot s 3D tiskárnou. Pro děti, které baví hry a technika.',
    nahled: '/images/poukaz/hravy-celorocni.webp',
  },
}

/** Vánoční edice: jen pro poukazy, které v ní už vyšly (stránka `/poukaz/<token>`). */
const DESIGN_POPIS_VANOCNI: Record<PoukazDesign, DesignPopis> = {
  klasik: {
    ...DESIGN_POPIS.klasik,
    popis: 'A4, jednostranný, vánoční stromek. Vytisknete a hotovo.',
    nahled: '/images/poukaz/klasik.webp',
  },
  skladaci: { ...DESIGN_POPIS.skladaci, nahled: '/images/poukaz/skladaci.webp' },
  hravy: { ...DESIGN_POPIS.hravy, nahled: '/images/poukaz/hravy.webp' },
}

export function popisDesignu(design: PoukazDesign, edice: Edice): DesignPopis {
  return (edice === 'vanocni' ? DESIGN_POPIS_VANOCNI : DESIGN_POPIS)[design]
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
