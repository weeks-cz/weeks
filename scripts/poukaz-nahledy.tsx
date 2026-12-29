/**
 * Vyrenderuje vzorové poukazy všech grafik v obou edicích do PDF — na kontrolu sazby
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
  {
    // Na hraně validace (`darekSchema`): jméno 60 znaků, věnování 280 znaků ve 4 řádcích.
    nazev: 'maximalni',
    termId: 'kv-2027-cervenec',
    recipientName: 'Maximiliána Šárka Wittgensteinová-Dvořáková-Šťastná Mmmmmmmm',
    dedication:
      'Milá Maximiliáno, přejeme ti léto plné nápadů, vlastních modelů a nových kamarádů.\nAť tě baví každý den a ať si domů odneseš spoustu výtisků, které ti doma vystavíme.\nS láskou a velkým objetím od babičky Wilhelminy a dědy Maxmiliána.\nVeselé Vánoce a šťastný nový rok, Wilmo!',
  },
] as const

async function main() {
  for (const [edice, design] of (['celorocni', 'vanocni'] as const).flatMap((e) => DESIGNY.map((d) => [e, d] as const))) {
    for (const v of VZORY) {
      const start = Date.now()
      const pdf = await renderPoukazPdf(
        sestavPoukazData({
          termId: v.termId,
          cislo: 'W-7K3M9Q',
          design,
          edice,
          recipientName: v.recipientName,
          dedication: v.dedication,
        })
      )
      const soubor = join(vystup, `poukaz-${edice}-${design}-${v.nazev}.pdf`)
      writeFileSync(soubor, pdf)
      console.log(`${soubor}  ${(pdf.length / 1024).toFixed(0)} kB  ${Date.now() - start} ms`)
    }
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
