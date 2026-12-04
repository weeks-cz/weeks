import 'server-only'
import { NextResponse } from 'next/server'
import { nazevSouboru } from './pdf'

/** PDF poukazu jako stažení. Soukromé, necachovat, neindexovat. */
export function pdfOdpoved(pdf: Buffer, cislo: string, inline = false): NextResponse {
  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${nazevSouboru(cislo)}"`,
      'Content-Length': String(pdf.length),
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'Referrer-Policy': 'no-referrer',
    },
  })
}

export const POUKAZ_CHYBY = {
  nenalezen: 'Poukaz jsme nenašli. Zkontrolujte prosím odkaz z e-mailu.',
  neplati: 'Poukaz teď není k dispozici.',
  pdf: 'Poukaz se nepodařilo vytvořit. Zkuste to prosím za chvíli znovu, nebo nám napište na info@weeks.cz.',
} as const
