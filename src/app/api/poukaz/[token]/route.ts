import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { API_ERRORS } from '@/lib/api-messages'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportError } from '@/lib/observability'
import { jeToken } from '@/lib/poukaz/token'
import { upravaPoukazuSchema } from '@/lib/poukaz/schema'
import { poukazPodleTokenu, upravPoukaz } from '@/lib/poukaz/db'
import { poukazPlati } from '@/lib/poukaz/platnost'
import { POUKAZ_CHYBY } from '@/lib/poukaz/odpoved'

export const dynamic = 'force-dynamic'

/**
 * Úprava poukazu z jeho stránky: grafika, jméno obdarovaného, věnování.
 * Oprávnění = token z odkazu. Vrací jen pole poukazu, nic o rodiči ani dítěti.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!jeToken(token)) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })

  const limited = await rateLimit(`poukaz-uprava:${clientIp(request)}`, 30, 600)
  if (!limited.ok) return NextResponse.json({ error: API_ERRORS.rateLimited }, { status: 429 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: API_ERRORS.invalidRequest }, { status: 400 })
  }
  const parsed = upravaPoukazuSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: API_ERRORS.validation, details: parsed.error.flatten().fieldErrors }, { status: 400 })
  }

  try {
    const supabase = createServerClient()
    const nalez = await poukazPodleTokenu(supabase, token)
    if (!nalez) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })
    if (!poukazPlati(nalez.reg)) return NextResponse.json({ error: POUKAZ_CHYBY.neplati }, { status: 409 })
    const p = await upravPoukaz(supabase, nalez.poukaz.registration_id, parsed.data)
    return NextResponse.json(
      { poukaz: { design: p.design, recipient_name: p.recipient_name, dedication: p.dedication } },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (e) {
    reportError(e, { route: 'poukaz/[token]', reason: 'update' })
    return NextResponse.json({ error: API_ERRORS.invalidRequest }, { status: 500 })
  }
}
