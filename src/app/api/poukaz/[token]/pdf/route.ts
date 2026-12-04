import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { API_ERRORS } from '@/lib/api-messages'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportError } from '@/lib/observability'
import { jeToken } from '@/lib/poukaz/token'
import { poukazPodleTokenu } from '@/lib/poukaz/db'
import { poukazPlati } from '@/lib/poukaz/platnost'
import { pdfPoukazu } from '@/lib/poukaz/sluzba'
import { pdfOdpoved, POUKAZ_CHYBY } from '@/lib/poukaz/odpoved'

export const dynamic = 'force-dynamic'

/** Stažení PDF poukazu z jeho stránky (`/poukaz/<token>`). `?zobrazit=1` otevře v prohlížeči. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!jeToken(token)) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })

  const limited = await rateLimit(`poukaz-pdf:${clientIp(request)}`, 30, 600)
  if (!limited.ok) return NextResponse.json({ error: API_ERRORS.rateLimited }, { status: 429 })

  try {
    const supabase = createServerClient()
    const nalez = await poukazPodleTokenu(supabase, token)
    if (!nalez) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })
    if (!poukazPlati(nalez.reg)) return NextResponse.json({ error: POUKAZ_CHYBY.neplati }, { status: 409 })
    const pdf = await pdfPoukazu(nalez.poukaz, nalez.reg.term_id)
    return pdfOdpoved(pdf, nalez.poukaz.cislo, request.nextUrl.searchParams.get('zobrazit') === '1')
  } catch (e) {
    reportError(e, { route: 'poukaz/[token]/pdf', reason: 'render' })
    return NextResponse.json({ error: POUKAZ_CHYBY.pdf }, { status: 500 })
  }
}
