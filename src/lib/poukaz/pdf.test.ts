import { describe, expect, it } from 'vitest'
import { renderPoukazPdf, nazevSouboru } from './pdf'
import { sestavPoukazData } from './data'
import { DESIGNY, MAX_JMENO, type Edice } from './typy'
import { darekSchema } from './schema'
import { velikostJmena } from './pdf/styl'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Render všech grafik s vyplněnými i prázdnými poli: platné PDF, rozumná
 * velikost a čas, správný počet stran (skládací = 2, ostatní 1 — přetečení
 * obsahu na další stranu je chyba sazby), vložená písma bez záložní Helveticy.
 */

function pocetStran(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length
}

const DLOUHE = {
  recipientName: 'Maximilián Šťastný-Dvořák',
  dedication:
    'Ať tě v létě baví každý den. Přejeme hodně radosti, nových kamarádů a chytrých nápadů, ať si postavíš vlastního asistenta.\nS láskou\nmáma a táta',
}

/** Na hraně validace: jméno 60 znaků, věnování ~280 znaků ve 4 řádcích. */
const MAXIMALNI = {
  recipientName: 'Maximiliána Šárka Wittgensteinová-Dvořáková-Šťastná Mmmmmmmm',
  dedication:
    'Milá Maximiliáno, přejeme ti léto plné nápadů, vlastních modelů a nových kamarádů.\nAť tě baví každý den a ať si domů odneseš spoustu výtisků, které ti doma vystavíme.\nS láskou a velkým objetím od babičky Wilhelminy a dědy Maxmiliána.\nVeselé Vánoce a šťastný nový rok, Wilmo!',
}

describe('PDF poukazu', () => {
  // Vánoční edice se už neprodává, ale vydané poukazy se z ní dál kreslí.
  for (const [edice, design] of (['celorocni', 'vanocni'] as Edice[]).flatMap((e) => DESIGNY.map((d) => [e, d] as const))) {
    for (const [nazev, texty] of [
      ['prázdný', { recipientName: null, dedication: null }],
      ['dlouhý', DLOUHE],
      ['maximální', MAXIMALNI],
    ] as const) {
      it(`${edice} ${design} – ${nazev}`, async () => {
        const start = Date.now()
        const pdf = await renderPoukazPdf(
          sestavPoukazData({ termId: 'kv-2027-cervenec', cislo: 'W-7K3M9Q', design, edice, ...texty })
        )
        const ms = Date.now() - start
        expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
        expect(pdf.length).toBeLessThan(600 * 1024)
        expect(ms).toBeLessThan(8000)
        expect(pocetStran(pdf)).toBe(design === 'skladaci' ? 2 : 1)
        const text = pdf.toString('latin1')
        expect(text).toMatch(/Outfit/)
        expect(text).toMatch(/DMSans/)
        expect(text).not.toMatch(/Helvetica/)
      }, 20000)
    }
  }

  it('název souboru nese číslo objednávky', () => {
    expect(nazevSouboru('W-7K3M9Q')).toBe('darkovy-poukaz-weeks-W-7K3M9Q.pdf')
  })
})

describe('sazba poukazu', () => {
  it('maximální texty projdou validací (test opravdu zkouší hranu)', () => {
    expect(MAXIMALNI.recipientName.length).toBe(MAX_JMENO)
    const v = darekSchema.safeParse({ design: 'klasik', ...MAXIMALNI })
    expect(v.success).toBe(true)
  })

  it('běžné jméno má plnou velikost, dlouhé se zmenší', () => {
    expect(velikostJmena('Tomáš', 26)).toBe(26)
    expect(velikostJmena('Maximilián Šťastný-Dvořák', 26)).toBe(26)
    expect(velikostJmena('x'.repeat(40), 26)).toBeLessThan(26)
    expect(velikostJmena('x'.repeat(MAX_JMENO), 26)).toBeLessThan(velikostJmena('x'.repeat(40), 26))
  })

  it('hravý poukaz nemluví herním slovníkem (Lukáš 2026-12-04)', () => {
    const zdroj = readFileSync(join(__dirname, 'pdf', 'Hravy.tsx'), 'utf8')
    // Jen text v JSX, ne komentář, který zákaz vysvětluje.
    const jsx = zdroj.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    for (const slovo of ['Hráč', 'Odemčeno', 'Mise na', 'Zpráva pro', 'Odměna']) expect(jsx).not.toContain(slovo)
  })
})
