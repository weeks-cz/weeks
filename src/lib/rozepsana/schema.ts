import { z } from 'zod'
import { parentSchema } from '../registration'

/** Klíč prohlížeče i token z e-mailu: 32 náhodných bajtů v base64url. */
export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

/**
 * Co smí po 1. kroku na server. Fakturační adresa schválně ne: k odkazu není
 * potřeba a při překlepu v e-mailu by ji uviděl cizí člověk. Zod neznámá pole
 * zahodí, takže se do databáze nedostane ona ani údaje o dítěti.
 */
export const rozepsanaSchema = z.object({
  parent_name: parentSchema.shape.parent_name.max(200),
  parent_email: parentSchema.shape.parent_email.max(254),
  parent_phone: parentSchema.shape.parent_phone,
  term_id: z.string().min(1).max(100),
  darek: z.boolean().default(false),
  marketing_consent: z.boolean().default(false),
  /** Klíč, který si vygeneroval prohlížeč. Umí jen přepsat a smazat, ne číst. */
  klic: z.string().regex(TOKEN_RE),
  /** Token z e-mailu, když rodič přišel z odkazu. */
  odkaz: z.string().regex(TOKEN_RE).optional(),
})

export type RozepsanaVstup = z.infer<typeof rozepsanaSchema>

/** Co se vrací po otevření odkazu: jen kontakt z 1. kroku, termín a „jako dárek“. */
export interface RozepsanaData {
  parent_name: string
  parent_email: string
  parent_phone: string
  term_id: string
  darek: boolean
}
