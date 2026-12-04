import { Document, renderToBuffer } from '@react-pdf/renderer'
import type { PoukazData } from '../data'
import { registrujPisma } from './styl'
import { Klasik } from './Klasik'
import { Skladaci } from './Skladaci'
import { Hravy } from './Hravy'

/**
 * Vyrenderuje poukaz do PDF (Buffer). Čisté JS (react-pdf), žádný prohlížeč:
 * na Vercelu běží v běžné Node funkci.
 */
export async function renderPoukazPdf(d: PoukazData): Promise<Buffer> {
  registrujPisma()
  const stranky = d.design === 'skladaci' ? <Skladaci d={d} /> : d.design === 'hravy' ? <Hravy d={d} /> : <Klasik d={d} />
  return renderToBuffer(
    <Document
      title={`Dárkový poukaz Weeks ${d.cislo}`}
      author="Weeks s.r.o."
      subject="Dárkový poukaz na letní IT tábor"
      creator="weeks.cz"
      producer="weeks.cz"
      language="cs"
    >
      {stranky}
    </Document>
  )
}

/** Název souboru přílohy / stažení: „darkovy-poukaz-weeks-W-7K3M9Q.pdf“. */
export function nazevSouboru(cislo: string): string {
  return `darkovy-poukaz-weeks-${cislo}.pdf`
}
