/**
 * Vyrenderuje vzorové poukazy všech grafik do PDF — na kontrolu sazby
 * a na náhledy do `public/images/poukaz/` (PNG se z PDF dělá zvlášť).
 *
 *   npx tsx scripts/poukaz-nahledy.tsx <výstupní složka>
 *
 * Bez databáze: data jsou vzorová, turnus je ostrý z `turnusy.ts`.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderPoukazPdf } from '../src/lib/poukaz/pdf'
import { sestavPoukazData } from '../src/lib/poukaz/data'
import { DESIGNY } from '../src/lib/poukaz/typy'

const vystup = process.argv[2] ?? 'poukaz-nahledy'
mkdirSync(vystup, { recursive: true })

const VZORY = [
  {
    nazev: 'vyplneny',
    termId: 'praha-2027-3d-tisk',
    recipientName: 'Tomáš',
    dedication:
      'Milý Tomáši, ať si v létě vytiskneš všechno, co tě napadne. A pak nám to doma ukážeš! Babička a děda',
  },
  { nazev: 'prazdny', termId: 'kv-2027-cervenec', recipientName: null, dedication: null },
  {
    nazev: 'dlouhy',
    termId: 'praha-2027-umela-inteligence',
    recipientName: 'Maximilián Šťastný-Dvořák',
    dedication:
      'Ať tě v létě baví každý den. Přejeme hodně radosti, nových kamarádů a chytrých nápadů, ať si postavíš vlastního asistenta a naučíš ho vtipkovat.\nS láskou\nmáma a táta',
  },
] as const

async function main() {
  for (const design of DESIGNY) {
    for (const v of VZORY) {
      const start = Date.now()
      const pdf = await renderPoukazPdf(
        sestavPoukazData({
          termId: v.termId,
          cislo: 'W-7K3M9Q',
          design,
          recipientName: v.recipientName,
          dedication: v.dedication,
        })
      )
      const soubor = join(vystup, `poukaz-${design}-${v.nazev}.pdf`)
      writeFileSync(soubor, pdf)
      console.log(`${soubor}  ${(pdf.length / 1024).toFixed(0)} kB  ${Date.now() - start} ms`)
    }
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
