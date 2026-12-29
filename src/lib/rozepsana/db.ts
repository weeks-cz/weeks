import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { RozepsanaData, RozepsanaVstup } from './schema'
import { jeTokenOdkazu, normalizujEmail, otiskEmailu, otiskTokenu } from './token'
import {
  PLATNOST_MS,
  PRIPOMENUTI_NEJPOZDEJI_MS,
  PRIPOMENUTI_PO_MS,
  PRVNI_EMAIL_NEJPOZDEJI_MS,
  PRVNI_EMAIL_PO_MS,
  type DruhEmailu,
} from './pravidla'

/**
 * Přístup k `registration_drafts` a `registration_draft_emails` (migrace 023).
 * Jen service role.
 *
 * Chyba databáze umí v textu nést hodnotu sloupce („Key (…)=(jan@…)“), proto
 * se odsud ven dostane jen její kód.
 */

const ROZEPSANE = 'registration_drafts'
const EVIDENCE = 'registration_draft_emails'
/** Víc řádků PostgREST v Supabase na jeden dotaz ve výchozím nastavení nevrátí. */
const MAX_RADKU = 1000

export class ChybaRozepsane extends Error {
  constructor(
    readonly krok: string,
    readonly kod: string
  ) {
    super(`Rozepsaná přihláška: ${krok} selhalo (${kod})`)
    this.name = 'ChybaRozepsane'
  }
}

function over(krok: string, error: { code?: string } | null): void {
  if (error) throw new ChybaRozepsane(krok, error.code || 'neznámá')
}

/** Tabulka ještě neexistuje (migrace 023 neproběhla). */
export function chybiTabulka(e: unknown): boolean {
  return e instanceof ChybaRozepsane && (e.kod === 'PGRST205' || e.kod === '42P01')
}

const kteryKlic = (otisky: string[]) =>
  ['browser_key_hash', 'first_link_hash', 'reminder_link_hash']
    .map((s) => `${s}.in.(${otisky.join(',')})`)
    .join(',')

export interface RozepsanaRadek {
  email_hash: string
  parent_email: string
  term_id: string
  is_gift: boolean
  saved_at: string
  expires_at: string
}
const RADEK = 'email_hash, parent_email, term_id, is_gift, saved_at, expires_at'

/** Uloží 1. krok. Na jeden e-mail existuje nejvýš jeden řádek. */
export async function ulozRozepsanou(supabase: SupabaseClient, d: RozepsanaVstup, ted: Date): Promise<void> {
  const emailHash = otiskEmailu(d.parent_email)

  // Rodič se vrátil a opravil e-mail: řádek se starou (třeba překlepnutou,
  // tedy cizí) adresou musí pryč, jinak by odkaz dostal někdo jiný.
  const otisky = [d.klic, d.odkaz].filter((k): k is string => !!k).map(otiskTokenu)
  const stare = await supabase.from(ROZEPSANE).delete().or(kteryKlic(otisky)).neq('email_hash', emailHash)
  over('smazání staré adresy', stare.error)

  const radek = {
    parent_name: d.parent_name,
    parent_email: d.parent_email.trim(),
    parent_phone: d.parent_phone,
    term_id: d.term_id,
    is_gift: d.darek,
    marketing_consent: d.marketing_consent,
    marketing_consent_at: d.marketing_consent ? ted.toISOString() : null,
    browser_key_hash: otiskTokenu(d.klic),
    saved_at: ted.toISOString(),
    expires_at: new Date(ted.getTime() + PLATNOST_MS).toISOString(),
  }
  // Jakmile na adresu odešel odkaz, přepíše záznam jen ten, kdo má jeho klíč
  // nebo odkaz. Jinak by držitel staršího odkazu uviděl údaje člověka, který
  // později zadal stejnou adresu, a cizí člověk by mohl záznam znehodnotit.
  // Podmínka je součástí UPDATE, takže ji nepředběhne ani souběžný cron.
  const { data, error } = await supabase
    .from(ROZEPSANE)
    .update(radek)
    .eq('email_hash', emailHash)
    .or(`${kteryKlic(otisky)},and(first_link_hash.is.null,reminder_link_hash.is.null)`)
    .select('email_hash, browser_key_hash, first_link_hash, reminder_link_hash')
  over('uložení', error)
  if (data?.length) return

  const novy = await supabase
    .from(ROZEPSANE)
    .upsert({ email_hash: emailHash, ...radek }, { onConflict: 'email_hash', ignoreDuplicates: true })
  over('uložení', novy.error)
}

/** Údaje pro odkaz z e-mailu. Klíč prohlížeče sem nepustí, ten číst neumí. */
export async function nactiPodleOdkazu(
  supabase: SupabaseClient,
  odkaz: string,
  ted: Date
): Promise<RozepsanaData | null> {
  const o = otiskTokenu(odkaz)
  const { data, error } = await supabase
    .from(ROZEPSANE)
    .select('parent_name, parent_email, parent_phone, term_id, is_gift')
    .or(`first_link_hash.eq.${o},reminder_link_hash.eq.${o}`)
    .gt('expires_at', ted.toISOString())
    .maybeSingle()
  over('načtení', error)
  if (!data) return null
  const { is_gift, ...zbytek } = data
  return { ...zbytek, darek: is_gift } as RozepsanaData
}

/** Smazání z odkazu v e-mailu. `false` = k odkazu už nic nemáme. */
export async function smazPodleOdkazu(supabase: SupabaseClient, odkaz: string): Promise<boolean> {
  const o = otiskTokenu(odkaz)
  const { data, error } = await supabase
    .from(ROZEPSANE)
    .delete()
    .or(`first_link_hash.eq.${o},reminder_link_hash.eq.${o}`)
    // PostgREST u DELETE s `or` chce filtrované sloupce i ve výběru, jinak 42703.
    .select('email_hash, first_link_hash, reminder_link_hash')
  over('smazání', error)
  return (data?.length ?? 0) > 0
}

/** Přihláška je dokončená: rozepsaná se maže podle e-mailu i podle klíčů z formuláře. */
export async function smazDokoncenou(supabase: SupabaseClient, email: string, klice: unknown): Promise<void> {
  const podleEmailu = await supabase.from(ROZEPSANE).delete().eq('email_hash', otiskEmailu(email))
  over('smazání po dokončení', podleEmailu.error)
  const otisky = (Array.isArray(klice) ? klice.slice(0, 2) : []).filter(jeTokenOdkazu).map(otiskTokenu)
  if (otisky.length === 0) return
  const podleKlice = await supabase.from(ROZEPSANE).delete().or(kteryKlic(otisky))
  over('smazání po dokončení', podleKlice.error)
}

export async function smazRadek(supabase: SupabaseClient, emailHash: string): Promise<void> {
  const { error } = await supabase.from(ROZEPSANE).delete().eq('email_hash', emailHash)
  over('smazání', error)
}

/** Automatické mazání po 30 dnech. Vrací počet smazaných rozepsaných přihlášek. */
export async function smazProsle(supabase: SupabaseClient, ted: Date): Promise<number> {
  const { data, error } = await supabase
    .from(ROZEPSANE)
    .delete()
    .lte('expires_at', ted.toISOString())
    .select('email_hash')
  over('mazání prošlých', error)
  const evidence = await supabase
    .from(EVIDENCE)
    .delete()
    .lte('first_sent_at', new Date(ted.getTime() - PLATNOST_MS).toISOString())
  over('mazání evidence', evidence.error)
  return data?.length ?? 0
}

export interface Kandidat {
  radek: RozepsanaRadek
  odeslano: { prvni: Date; pripomenuti: Date | null } | null
}

/** Rozepsané přihlášky, u kterých by dnes mohl odejít e-mail. Rozhoduje `dalsiEmail`. */
export async function kandidati(supabase: SupabaseClient, ted: Date): Promise<Kandidat[]> {
  const pred = (ms: number) => new Date(ted.getTime() - ms).toISOString()
  const evidence = await supabase
    .from(EVIDENCE)
    .select('email_hash, first_sent_at, reminder_sent_at')
    .gte('first_sent_at', pred(PRIPOMENUTI_NEJPOZDEJI_MS))
    .limit(MAX_RADKU)
  over('čtení evidence', evidence.error)
  const odeslano = new Map(
    (evidence.data ?? []).map((e) => [
      e.email_hash as string,
      {
        prvni: new Date(e.first_sent_at as string),
        pripomenuti: e.reminder_sent_at ? new Date(e.reminder_sent_at as string) : null,
      },
    ])
  )

  const cerstve = await supabase
    .from(ROZEPSANE)
    .select(RADEK)
    .gt('expires_at', ted.toISOString())
    .lte('saved_at', pred(PRVNI_EMAIL_PO_MS))
    .gte('saved_at', pred(PRVNI_EMAIL_NEJPOZDEJI_MS))
    .order('saved_at')
    .limit(MAX_RADKU)
  over('čtení', cerstve.error)
  const radky = new Map((cerstve.data as RozepsanaRadek[] | null ?? []).map((r) => [r.email_hash, r]))

  // Připomenutí patří i starším uložením. Po dávkách, ať se otisky vejdou do adresy.
  const kPripomenuti = [...odeslano]
    .filter(([h, o]) => !radky.has(h) && !o.pripomenuti && ted.getTime() - o.prvni.getTime() >= PRIPOMENUTI_PO_MS)
    .map(([h]) => h)
  for (let i = 0; i < kPripomenuti.length; i += 50) {
    const { data, error } = await supabase
      .from(ROZEPSANE)
      .select(RADEK)
      .in('email_hash', kPripomenuti.slice(i, i + 50))
      .gt('expires_at', ted.toISOString())
    over('čtení', error)
    for (const r of (data as RozepsanaRadek[] | null) ?? []) radky.set(r.email_hash, r)
  }
  return [...radky.values()].map((radek) => ({ radek, odeslano: odeslano.get(radek.email_hash) ?? null }))
}

/**
 * Dorazila od uložení skutečná přihláška se stejným e-mailem? Druhá pojistka
 * vedle mazání v /api/register. Vybírá se jen podle času a adresa se porovná
 * tady: filtr by ji poslal v adrese dotazu, tedy do logu databáze.
 */
export async function maPrihlasku(supabase: SupabaseClient, r: RozepsanaRadek): Promise<boolean> {
  const { data, error } = await supabase
    .from('registrations')
    .select('parent_email')
    .gte('created_at', r.saved_at)
    .limit(MAX_RADKU)
  over('kontrola přihlášek', error)
  const hledany = normalizujEmail(r.parent_email)
  if ((data ?? []).some((x) => normalizujEmail(x.parent_email as string) === hledany)) return true
  // Neúplný výběr: radši neposlat než psát někomu, kdo už dokončil.
  if ((data?.length ?? 0) >= MAX_RADKU) throw new ChybaRozepsane('kontrola přihlášek', 'příliš mnoho řádků')
  return false
}

/**
 * Atomicky si zabere odeslání. Primární klíč evidence nepustí druhý první
 * e-mail na stejnou adresu ani při souběhu, ani po smazání a novém uložení.
 */
export async function zaberOdeslani(
  supabase: SupabaseClient,
  emailHash: string,
  druh: DruhEmailu,
  ted: Date
): Promise<boolean> {
  if (druh === 'prvni') {
    const { error } = await supabase.from(EVIDENCE).insert({ email_hash: emailHash, first_sent_at: ted.toISOString() })
    if (error?.code === '23505') return false
    over('zabrání odeslání', error)
    return true
  }
  const { data, error } = await supabase
    .from(EVIDENCE)
    .update({ reminder_sent_at: ted.toISOString() })
    .eq('email_hash', emailHash)
    .is('reminder_sent_at', null)
    .select('email_hash')
  over('zabrání odeslání', error)
  return (data?.length ?? 0) > 0
}

export async function uvolniOdeslani(supabase: SupabaseClient, emailHash: string, druh: DruhEmailu): Promise<void> {
  const { error } =
    druh === 'prvni'
      ? await supabase.from(EVIDENCE).delete().eq('email_hash', emailHash)
      : await supabase.from(EVIDENCE).update({ reminder_sent_at: null }).eq('email_hash', emailHash)
  over('uvolnění odeslání', error)
}

/** Zapíše otisk nového odkazu. `false` = řádek mezitím zmizel nebo ho rodič znovu uložil. */
export async function zapisOdkaz(
  supabase: SupabaseClient,
  r: RozepsanaRadek,
  druh: DruhEmailu,
  odkaz: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from(ROZEPSANE)
    .update({ [druh === 'prvni' ? 'first_link_hash' : 'reminder_link_hash']: otiskTokenu(odkaz) })
    .eq('email_hash', r.email_hash)
    .eq('saved_at', r.saved_at)
    .select('email_hash')
  over('zápis odkazu', error)
  return (data?.length ?? 0) > 0
}
