import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import { noveCislo, novyToken } from './token'
import type { DarekVstup, PoukazDesign } from './typy'

/**
 * Přístup k tabulce `gift_vouchers` (migrace 022). Jen service role.
 * Žádná funkce odsud nevrací údaje rodiče ani dítěte klientovi — volající
 * route si vybírá, co pošle ven.
 */

export interface PoukazRadek {
  registration_id: string
  token: string
  cislo: string
  design: PoukazDesign
  recipient_name: string | null
  dedication: string | null
  resent_at: string | null
}

/** Pole registrace, která poukaz potřebuje (bez zdravotních a kontaktních údajů dítěte). */
export interface RegistracePoukazu {
  id: string
  status: string | null
  payment_status: string | null
  term_id: string
  term_start: string
  term_end: string
  parent_email: string
}

const POUKAZ = 'registration_id, token, cislo, design, recipient_name, dedication, resent_at'
const REG = 'id, status, payment_status, term_id, term_start, term_end, parent_email'

const POKUSU_O_CISLO = 5

/**
 * Založí poukaz k právě vytvořené registraci. Číslo objednávky je náhodné
 * (31^6 ≈ 887 mil. kombinací); při vzácné kolizi (23505) se zkusí jiné.
 */
export async function vlozPoukaz(
  supabase: SupabaseClient,
  registrationId: string,
  darek: DarekVstup
): Promise<PoukazRadek> {
  let posledniChyba: unknown = null
  for (let i = 0; i < POKUSU_O_CISLO; i++) {
    const { data, error } = await supabase
      .from('gift_vouchers')
      .insert({
        registration_id: registrationId,
        token: novyToken(),
        cislo: noveCislo(),
        design: darek.design,
        recipient_name: darek.recipient_name,
        dedication: darek.dedication,
      })
      .select(POUKAZ)
      .single()
    if (!error && data) return data as PoukazRadek
    posledniChyba = error
    if ((error as { code?: string } | null)?.code !== '23505') break
  }
  throw posledniChyba instanceof Error ? posledniChyba : new Error(`gift_vouchers insert failed: ${JSON.stringify(posledniChyba)}`)
}

export async function poukazRegistrace(supabase: SupabaseClient, registrationId: string): Promise<PoukazRadek | null> {
  const { data, error } = await supabase.from('gift_vouchers').select(POUKAZ).eq('registration_id', registrationId).maybeSingle()
  if (error) throw error
  return (data as PoukazRadek | null) ?? null
}

async function registrace(supabase: SupabaseClient, id: string): Promise<RegistracePoukazu | null> {
  const { data, error } = await supabase.from('registrations').select(REG).eq('id', id).maybeSingle()
  if (error) throw error
  return (data as RegistracePoukazu | null) ?? null
}

export async function poukazPodleTokenu(
  supabase: SupabaseClient,
  token: string
): Promise<{ poukaz: PoukazRadek; reg: RegistracePoukazu } | null> {
  const { data, error } = await supabase.from('gift_vouchers').select(POUKAZ).eq('token', token).maybeSingle()
  if (error) throw error
  if (!data) return null
  const reg = await registrace(supabase, (data as PoukazRadek).registration_id)
  return reg ? { poukaz: data as PoukazRadek, reg } : null
}

export async function poukazPodleCisla(
  supabase: SupabaseClient,
  cislo: string
): Promise<{ poukaz: PoukazRadek; reg: RegistracePoukazu } | null> {
  const { data, error } = await supabase.from('gift_vouchers').select(POUKAZ).eq('cislo', cislo).maybeSingle()
  if (error) throw error
  if (!data) return null
  const reg = await registrace(supabase, (data as PoukazRadek).registration_id)
  return reg ? { poukaz: data as PoukazRadek, reg } : null
}

export async function upravPoukaz(
  supabase: SupabaseClient,
  registrationId: string,
  zmena: DarekVstup
): Promise<PoukazRadek> {
  const { data, error } = await supabase
    .from('gift_vouchers')
    .update({ ...zmena, updated_at: new Date().toISOString() })
    .eq('registration_id', registrationId)
    .select(POUKAZ)
    .single()
  if (error || !data) throw error ?? new Error('gift_vouchers update returned no row')
  return data as PoukazRadek
}

/**
 * Atomicky si „zabere“ opakované odeslání: projde jen tehdy, když poukaz
 * nebyl poslaný znovu posledních `cooldownMin` minut. Vrací `false`, když
 * cooldown běží (volající pak nic neposílá, ale odpovídá stejně).
 */
export async function zaberZnovuOdeslani(
  supabase: SupabaseClient,
  registrationId: string,
  cooldownMin: number,
  ted = new Date()
): Promise<boolean> {
  const hranice = new Date(ted.getTime() - cooldownMin * 60_000).toISOString()
  const { data, error } = await supabase
    .from('gift_vouchers')
    .update({ resent_at: ted.toISOString() })
    .eq('registration_id', registrationId)
    .or(`resent_at.is.null,resent_at.lt.${hranice}`)
    .select('registration_id')
  if (error) throw error
  return (data?.length ?? 0) > 0
}

/** Vrátí claim, když odeslání selže — ať to jde zkusit znovu hned. */
export async function uvolniZnovuOdeslani(supabase: SupabaseClient, registrationId: string, puvodni: string | null) {
  await supabase.from('gift_vouchers').update({ resent_at: puvodni }).eq('registration_id', registrationId)
}
