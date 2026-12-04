import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { verifyRegistrationToken } from '@/lib/registration-token'
import { poukazRegistrace } from '@/lib/poukaz/db'
import { poukazPlati } from '@/lib/poukaz/platnost'
import { pdfPoukazu } from '@/lib/poukaz/sluzba'
import { pdfOdpoved, POUKAZ_CHYBY } from '@/lib/poukaz/odpoved'

export const dynamic = 'force-dynamic'

/**
 * Stažení poukazu ze stránky potvrzení po zaplacení (`/registrace/[id]`).
 * Oprávnění stejné jako ta stránka: HMAC token registrace (`?t=`), který
 * server přidává do návratové adresy z Comgate.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!verifyRegistrationToken(id, request.nextUrl.searchParams.get('t'))) {
    return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 403 })
  }
  try {
    const supabase = createServerClient()
    const { data: reg } = await supabase
      .from('registrations')
      .select('id, status, payment_status, term_id')
      .eq('id', id)
      .maybeSingle()
    if (!reg) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })
    const poukaz = await poukazRegistrace(supabase, id)
    if (!poukaz) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })
    if (!poukazPlati(reg)) return NextResponse.json({ error: POUKAZ_CHYBY.neplati }, { status: 409 })
    const pdf = await pdfPoukazu(poukaz, reg.term_id as string)
    return pdfOdpoved(pdf, poukaz.cislo)
  } catch (e) {
    reportError(e, { route: 'poukaz/registrace/[id]/pdf', reason: 'render' })
    return NextResponse.json({ error: POUKAZ_CHYBY.pdf }, { status: 500 })
  }
}
