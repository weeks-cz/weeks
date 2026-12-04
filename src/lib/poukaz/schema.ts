import { z } from 'zod'
import { DESIGNY, MAX_JMENO, MAX_VENOVANI, VYCHOZI_DESIGN } from './typy'

/**
 * Validace dárkové části přihlášky a úprav poukazu. Sdílí ji formulář
 * (klient) i API (server) — server je ta autorita.
 *
 * Volný text se ořízne, prázdný se uloží jako `null` (PDF pak nakreslí linky
 * k vepsání rukou). Řídicí znaky ven — text jde do PDF a do e-mailu.
 */

// eslint-disable-next-line no-control-regex
const RIDICI = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g

function volnyText(max: number, zprava: string) {
  return z
    .string()
    .optional()
    .nullable()
    .transform((v) => {
      const t = (v ?? '').replace(RIDICI, '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
      return t === '' ? null : t
    })
    .refine((v) => v === null || v.length <= max, zprava)
}

export const jmenoSchema = volnyText(MAX_JMENO, `Jméno může mít nejvýše ${MAX_JMENO} znaků`)
  // Jméno je jeden řádek.
  .transform((v) => (v === null ? null : v.replace(/\s+/g, ' ')))

export const venovaniSchema = volnyText(MAX_VENOVANI, `Věnování může mít nejvýše ${MAX_VENOVANI} znaků`)
  // Věnování smí mít nejvýš 4 řádky — víc se do políčka na poukazu nevejde.
  .refine((v) => v === null || v.split('\n').length <= 4, 'Věnování může mít nejvýše 4 řádky')

export const darekSchema = z.object({
  design: z.enum(DESIGNY).default(VYCHOZI_DESIGN),
  recipient_name: jmenoSchema,
  dedication: venovaniSchema,
})

/** Úprava poukazu na jeho stránce — stejná pole jako ve formuláři. */
export const upravaPoukazuSchema = darekSchema

export const znovuOdeslatSchema = z.object({
  cislo: z.string().trim().min(1, 'Vyplňte číslo objednávky').max(20),
  email: z.string().trim().email('Zadejte platný e-mail').max(200),
})
