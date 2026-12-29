import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { reportMessage } from '@/lib/observability'
import { sendEmail, type DarekEmail, type EmailAttachment } from '@/lib/email'
import { sestavPoukazData } from './data'
import { renderPoukazPdf, nazevSouboru } from './pdf'
import { poukazRegistrace, type PoukazRadek } from './db'
import { edicePodleTokenu } from './token'

/**
 * Poukaz v e-mailech: PDF příloha + dárkový blok. Používá ho Comgate callback
 * (potvrzení po zaplacení) a „ztratil jsem e-mail“.
 */

const WEB = 'https://weeks.cz'

export function odkazPoukazu(token: string): string {
  return `${WEB}/poukaz/${token}`
}

export async function pdfPoukazu(poukaz: PoukazRadek, termId: string): Promise<Buffer> {
  return renderPoukazPdf(
    sestavPoukazData({
      termId,
      cislo: poukaz.cislo,
      design: poukaz.design,
      edice: edicePodleTokenu(poukaz.token),
      recipientName: poukaz.recipient_name,
      dedication: poukaz.dedication,
    })
  )
}

export interface PoukazDoEmailu {
  darek: DarekEmail
  prilohy: EmailAttachment[]
}

/**
 * Dárková část e-mailu k registraci, nebo `null`, když registrace dárek není.
 * Render PDF, který selže, e-mail nezastaví: blok pak odkazuje na stažení.
 */
export async function poukazDoEmailu(
  supabase: SupabaseClient,
  registrationId: string,
  termId: string
): Promise<PoukazDoEmailu | null> {
  let poukaz: PoukazRadek | null
  try {
    poukaz = await poukazRegistrace(supabase, registrationId)
  } catch (e) {
    // Tabulka chybí (migrace 022 neaplikovaná) nebo výpadek DB: potvrzení
    // platby je důležitější než poukaz, e-mail odejde bez něj a chyba se nahlásí.
    reportMessage('Gift voucher lookup failed', { registrationId, error: e instanceof Error ? e.message : String(e) })
    return null
  }
  if (!poukaz) return null
  return pripravPoukaz(poukaz, termId)
}

export async function pripravPoukaz(poukaz: PoukazRadek, termId: string): Promise<PoukazDoEmailu> {
  const darek: DarekEmail = { cislo: poukaz.cislo, odkaz: odkazPoukazu(poukaz.token), prilohaPdf: false }
  try {
    const pdf = await pdfPoukazu(poukaz, termId)
    return { darek: { ...darek, prilohaPdf: true }, prilohy: [{ filename: nazevSouboru(poukaz.cislo), content: pdf }] }
  } catch (e) {
    reportMessage('Gift voucher PDF render failed', {
      registrationId: poukaz.registration_id,
      error: e instanceof Error ? e.message : String(e),
    })
    return { darek, prilohy: [] }
  }
}

/**
 * Odešle e-mail s poukazem. Když Resend odmítne zprávu s přílohou, zkusí to
 * jednou bez ní (s odkazem na stažení) — callback Comgate se po potvrzení
 * nikdo jiný nezopakuje, tak ať rodič dostane aspoň potvrzení a odkaz.
 */
export async function posliSPoukazem(
  zprava: { to: string; build: (darek: DarekEmail) => { subject: string; html: string } },
  poukaz: PoukazDoEmailu
): Promise<void> {
  const prvni = zprava.build(poukaz.darek)
  try {
    await sendEmail({ to: zprava.to, subject: prvni.subject, html: prvni.html, attachments: poukaz.prilohy })
    return
  } catch (e) {
    if (poukaz.prilohy.length === 0) throw e
    reportMessage('Email with voucher attachment failed, retrying without attachment', {
      error: e instanceof Error ? e.message : String(e),
    })
  }
  const druhy = zprava.build({ ...poukaz.darek, prilohaPdf: false })
  await sendEmail({ to: zprava.to, subject: druhy.subject, html: druhy.html })
}
