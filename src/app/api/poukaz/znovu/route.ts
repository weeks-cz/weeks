import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { API_ERRORS } from '@/lib/api-messages'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportError, reportMessage } from '@/lib/observability'
import { buildPoukazZnovuEmail, isEmailConfigured } from '@/lib/email'
import { getTrustedProgramName } from '@/lib/payment-pricing'
import { formatTermLabel } from '@/lib/dates'
import { znovuOdeslatSchema } from '@/lib/poukaz/schema'
import { poukazPodleCisla, poukazRegistrace, zaberZnovuOdeslani, uvolniZnovuOdeslani } from '@/lib/poukaz/db'
import { pripravPoukaz, posliSPoukazem } from '@/lib/poukaz/sluzba'
import { znovuOdeslat, ODPOVED, COOLDOWN_MIN } from '@/lib/poukaz/znovu'

export const dynamic = 'force-dynamic'

/**
 * „Ztratil jsem e-mail“: číslo objednávky + e-mail → poukaz znovu na e-mail
 * z objednávky. Odpověď je vždy stejná (viz `src/lib/poukaz/znovu.ts`).
 */
export async function POST(request: NextRequest) {
  const limited = await rateLimit(`poukaz-znovu:${clientIp(request)}`, 5, 600)
  if (!limited.ok) return NextResponse.json({ error: API_ERRORS.rateLimited }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: API_ERRORS.invalidRequest }, { status: 400 })
  }
  const parsed = znovuOdeslatSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: API_ERRORS.validation, details: parsed.error.flatten().fieldErrors }, { status: 400 })
  }
  if (!isEmailConfigured()) {
    reportMessage('Poukaz znovu: e-mail není nakonfigurovaný', {})
    return NextResponse.json({ zprava: ODPOVED })
  }

  try {
    const supabase = createServerClient()
    const vysledek = await znovuOdeslat(
      {
        najdi: async (cislo) => {
          const n = await poukazPodleCisla(supabase, cislo)
          if (!n) return null
          return {
            registrationId: n.poukaz.registration_id,
            termId: n.reg.term_id,
            email: n.reg.parent_email,
            resentAt: n.poukaz.resent_at,
            status: n.reg.status,
            payment_status: n.reg.payment_status,
          }
        },
        zaber: (id) => zaberZnovuOdeslani(supabase, id, COOLDOWN_MIN),
        uvolni: (id, puvodni) => uvolniZnovuOdeslani(supabase, id, puvodni),
        posli: async (id, email, termId) => {
          const poukaz = await poukazRegistrace(supabase, id)
          if (!poukaz) throw new Error('poukaz zmizel')
          const { data: reg } = await supabase.from('registrations').select('term_start, term_end').eq('id', id).single()
          const priprava = await pripravPoukaz(poukaz, termId)
          let programName: string
          try {
            programName = getTrustedProgramName(termId)
          } catch {
            programName = 'Letní příměstský tábor'
          }
          await posliSPoukazem(
            {
              to: email,
              build: (darek) =>
                buildPoukazZnovuEmail({
                  programName,
                  termLabel: reg ? formatTermLabel(reg.term_start as string, reg.term_end as string) : '',
                  cislo: darek.cislo,
                  odkaz: darek.odkaz,
                  prilohaPdf: darek.prilohaPdf,
                }),
            },
            priprava
          )
        },
      },
      parsed.data
    )
    // Do monitoringu jen výsledek, žádné číslo ani e-mail.
    if (vysledek === 'chyba-odeslani') reportMessage('Poukaz znovu: odeslání selhalo', { vysledek })
    return NextResponse.json({ zprava: ODPOVED }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (e) {
    reportError(e, { route: 'poukaz/znovu', reason: 'unhandled' })
    return NextResponse.json({ zprava: ODPOVED }, { headers: { 'Cache-Control': 'no-store' } })
  }
}
