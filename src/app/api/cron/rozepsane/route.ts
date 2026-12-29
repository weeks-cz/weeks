import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { isEmailConfigured, sendEmail } from '@/lib/email'
import { reportMessage } from '@/lib/observability'
import { getLocationById } from '@/lib/locations'
import { getTrustedProgramName } from '@/lib/payment-pricing'
import { getTurnusById, isBookable } from '@/lib/turnusy'
import { pragueIsoDate } from '@/lib/dates'
import { rozepsanaZapnuta } from '@/lib/rozepsana/pravidla'
import { rozesliDavku } from '@/lib/rozepsana/davka'
import { buildRozepsanaEmail } from '@/lib/rozepsana/email'
import { novyOdkaz } from '@/lib/rozepsana/token'
import {
  chybiTabulka,
  kandidati,
  maPrihlasku,
  smazProsle,
  smazRadek,
  uvolniOdeslani,
  zaberOdeslani,
  zapisOdkaz,
} from '@/lib/rozepsana/db'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

/**
 * Denní cron rozepsaných přihlášek (vercel.json, 16:00 UTC = 17:00 v zimě,
 * 18:00 v létě). Nejdřív smaže prošlé, pak pošle e-maily.
 *
 * Mazání běží i při vypnutém přepínači: slib „po 30 dnech smažeme“ platí
 * i pro to, co se uložilo před vypnutím.
 */
export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET
  // Fail closed: bez CRON_SECRET se endpoint nesmí otevřít veřejnosti.
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServerClient()
  const ted = new Date()
  const zapnuto = rozepsanaZapnuta()

  let smazano = 0
  try {
    smazano = await smazProsle(supabase, ted)
  } catch (e) {
    // Před migrací 023 není co mazat. Po zapnutí už je chybějící tabulka chyba.
    if (!zapnuto && chybiTabulka(e)) return NextResponse.json({ ok: true, zapnuto, smazano })
    reportMessage('Rozepsané přihlášky: mazání prošlých selhalo', { kod: (e as { kod?: string })?.kod ?? 'neznámá' })
    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 })
  }
  if (!zapnuto) return NextResponse.json({ ok: true, zapnuto, smazano })
  if (!isEmailConfigured()) return NextResponse.json({ error: 'Resend not configured' }, { status: 500 })

  try {
    const dnes = pragueIsoDate(ted)
    const vysledek = await rozesliDavku(
      {
        kandidati: () => kandidati(supabase, ted),
        vProdeji: (termId) => {
          const t = getTurnusById(termId)
          return !!t && isBookable(t) && (t.start as string) > dnes
        },
        maPrihlasku: (r) => maPrihlasku(supabase, r),
        smaz: (r) => smazRadek(supabase, r.email_hash),
        zaber: (r, druh) => zaberOdeslani(supabase, r.email_hash, druh, ted),
        uvolni: (r, druh) => uvolniOdeslani(supabase, r.email_hash, druh),
        novyOdkaz,
        zapisOdkaz: (r, druh, odkaz) => zapisOdkaz(supabase, r, druh, odkaz),
        posli: async (r, druh, odkaz) => {
          const turnus = getTurnusById(r.term_id)!
          const { subject, html } = buildRozepsanaEmail({
            druh,
            programName: getTrustedProgramName(r.term_id),
            start: turnus.start as string,
            end: turnus.end as string,
            locationName: getLocationById(turnus.city).name,
            darek: r.is_gift,
            odkaz,
            platiDo: r.expires_at,
          })
          await sendEmail({ to: r.parent_email, subject, html })
        },
        hlas: (druh, kod) => reportMessage('Rozepsaná přihláška: e-mail neodešel', { druh, kod }),
        // Resend pouští jen pár požadavků za sekundu.
        pauza: () => new Promise((r) => setTimeout(r, 600)),
      },
      ted
    )
    if (vysledek.strop) reportMessage('Rozepsané přihlášky: dosažen strop e-mailů na běh', { ...vysledek }, 'warning')
    console.log('[rozepsane] heartbeat', { smazano, ...vysledek })
    return NextResponse.json({ ok: true, zapnuto, smazano, ...vysledek })
  } catch (e) {
    reportMessage('Rozepsané přihlášky: rozesílka selhala', { kod: (e as { kod?: string })?.kod ?? 'neznámá' })
    return NextResponse.json({ error: 'Send failed' }, { status: 500 })
  }
}
