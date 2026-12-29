import { NextRequest, NextResponse } from 'next/server'
import { API_ERRORS } from '@/lib/api-messages'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportError } from '@/lib/observability'
import { getTurnusy, isBookable } from '@/lib/turnusy'
import { jeDesign } from '@/lib/poukaz/typy'
import { sestavPoukazData } from '@/lib/poukaz/data'
import { renderPoukazPdf } from '@/lib/poukaz/pdf'
import { pdfOdpoved, POUKAZ_CHYBY } from '@/lib/poukaz/odpoved'

export const dynamic = 'force-dynamic'

/**
 * Vzorový poukaz bez databáze: „Ukázka v PDF“ u výběru grafiky a kontrola
 * renderu na Vercelu. Jen veřejná data turnusu + vzorové jméno a věnování.
 *
 *   /api/poukaz/nahled/klasik?termin=praha-2027-3d-tisk&prazdny=1
 *   …&edice=vanocni   jen pro stránku poukazu vydaného ve vánoční edici
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ design: string }> }) {
  const { design } = await params
  if (!jeDesign(design)) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })

  const limited = await rateLimit(`poukaz-nahled:${clientIp(request)}`, 30, 600)
  if (!limited.ok) return NextResponse.json({ error: API_ERRORS.rateLimited }, { status: 429 })

  const prodejne = getTurnusy().filter(isBookable)
  const chteny = request.nextUrl.searchParams.get('termin')
  const turnus = prodejne.find((t) => t.id === chteny) ?? prodejne[0]
  if (!turnus) return NextResponse.json({ error: POUKAZ_CHYBY.nenalezen }, { status: 404 })
  const prazdny = request.nextUrl.searchParams.get('prazdny') === '1'

  try {
    const start = Date.now()
    const pdf = await renderPoukazPdf(
      sestavPoukazData({
        termId: turnus.id,
        cislo: 'UKÁZKA',
        design,
        edice: request.nextUrl.searchParams.get('edice') === 'vanocni' ? 'vanocni' : 'celorocni',
        recipientName: prazdny ? null : 'Tomáš',
        dedication: prazdny ? null : 'Ať tě v létě baví každý den. Těšíme se, co nám ukážeš!',
      })
    )
    const res = pdfOdpoved(pdf, 'ukazka', true)
    res.headers.set('Server-Timing', `pdf;dur=${Date.now() - start}`)
    return res
  } catch (e) {
    reportError(e, { route: 'poukaz/nahled', reason: 'render' })
    return NextResponse.json({ error: POUKAZ_CHYBY.pdf }, { status: 500 })
  }
}
