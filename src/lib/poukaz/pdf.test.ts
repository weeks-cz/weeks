import { describe, expect, it } from 'vitest'
import { renderPoukazPdf, nazevSouboru } from './pdf'
import { sestavPoukazData } from './data'
import { DESIGNY } from './typy'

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

describe('PDF poukazu', () => {
  for (const design of DESIGNY) {
    for (const [nazev, texty] of [
      ['prázdný', { recipientName: null, dedication: null }],
      ['dlouhý', DLOUHE],
    ] as const) {
      it(`${design} – ${nazev}`, async () => {
        const start = Date.now()
        const pdf = await renderPoukazPdf(
          sestavPoukazData({ termId: 'kv-2027-cervenec', cislo: 'W-7K3M9Q', design, ...texty })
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
