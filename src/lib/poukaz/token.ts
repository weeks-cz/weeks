import { randomBytes, randomInt } from 'node:crypto'
import type { Edice } from './typy'

/**
 * Token a číslo poukazu.
 *
 * - **Token** je tajemství v odkazu `/poukaz/<token>` (32 náhodných bajtů,
 *   base64url = 43 znaků). Pouští jen k poukazu: změna grafiky, jména,
 *   věnování a stažení PDF. Žádné údaje rodiče ani dítěte za ním nejsou.
 * - **Číslo objednávky** („W-7K3M9Q“) je pro lidi: stojí na poukazu, v e-mailu
 *   a na stránce potvrzení a s e-mailem z objednávky slouží k „ztratil jsem
 *   e-mail“. Samo nic neotevře — poukaz se vždy pošle jen na e-mail z objednávky.
 */

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

/** Abeceda čísla bez znaků, které se pletou (0/O, 1/I/L) — diktuje se do telefonu. */
export const ABECEDA_CISLA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const DELKA_CISLA = 6
const CISLO_RE = new RegExp(`^W-[${ABECEDA_CISLA}]{${DELKA_CISLA}}$`)

/**
 * Poslední znak tokenu nese edici grafiky.
 *
 * Do konce roku 2026 byl token čisté `randomBytes(32).toString('base64url')`:
 * 256 bitů ve 43 znacích, poslední znak má proto dva nulové bity a vyjde vždy
 * jen jako jeden z 16 (A E I M Q U Y c g k o s w 0 4 8). „C“ mezi nimi není,
 * takže starý token s novým zaměnit nejde.
 *
 * Proč ne sloupec v databázi: `design` má CHECK na tři hodnoty a schéma sdílí
 * hub. Proč ne `created_at`: hranice by musela přesně sednout na okamžik
 * nasazení. Kdo token přepisuje ručně (zneplatnění odkazu), ať zachová
 * poslední znak, jinak se poukazu změní ilustrace.
 */
const ZNAK_CELOROCNI = 'C'

/** Token nového poukazu (celoroční edice): 42 náhodných znaků (252 bitů) + znak edice. */
export function novyToken(): string {
  return randomBytes(32).toString('base64url').slice(0, 42) + ZNAK_CELOROCNI
}

export function edicePodleTokenu(token: string): Edice {
  return token.endsWith(ZNAK_CELOROCNI) ? 'celorocni' : 'vanocni'
}

export function jeToken(v: unknown): v is string {
  return typeof v === 'string' && TOKEN_RE.test(v)
}

export function noveCislo(): string {
  let s = ''
  for (let i = 0; i < DELKA_CISLA; i++) s += ABECEDA_CISLA[randomInt(ABECEDA_CISLA.length)]
  return `W-${s}`
}

/**
 * Číslo, jak ho člověk opíše: „w 7k3m9q“, „W7K3M9Q“, „w-7k3-m9q“ → „W-7K3M9Q“.
 * Pletoucí se znaky převede (O→0 se v abecedě nevyskytuje, takže O zůstane O
 * a číslo prostě nebude platné). Vrací `null`, když to číslo poukazu není.
 */
export function normalizujCislo(vstup: string): string | null {
  const s = vstup.toUpperCase().replace(/[\s-]/g, '')
  const bezW = s.startsWith('W') ? s.slice(1) : s
  const cislo = `W-${bezW}`
  return CISLO_RE.test(cislo) ? cislo : null
}

export function jeCislo(v: unknown): v is string {
  return typeof v === 'string' && CISLO_RE.test(v)
}
