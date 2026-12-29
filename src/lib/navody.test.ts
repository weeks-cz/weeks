import { existsSync, readFileSync, readdirSync } from 'fs'
import { join } from 'path'
import { describe, expect, it } from 'vitest'
import sitemap from '@/app/sitemap'
import { sazbaNavodu } from '@/components/navody/Text'
import { llmsTxt } from './llms'
import { KURZ, LEKCE, NAVODY, doUcebny, navodUrl } from './navody'

const KOREN = join(__dirname, '..', '..')
const APP = join(KOREN, 'src', 'app', 'navody')

describe('rejstřík návodů', () => {
  it('každý návod má stránku a každá stránka je v rejstříku', () => {
    const stranky = readdirSync(APP, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    expect(stranky.sort()).toEqual(NAVODY.map((n) => n.slug).sort())
  })

  it('každý návod je v sitemapě i v llms.txt', () => {
    const adresy = sitemap().map((p) => p.url)
    expect(adresy).toContain('https://weeks.cz/navody')
    for (const n of NAVODY) {
      expect(adresy).toContain(navodUrl(n.slug))
      expect(llmsTxt()).toContain(`(${navodUrl(n.slug)})`)
    }
  })

  it('titulek, popis a obrázek jsou použitelné ve vyhledávači', () => {
    for (const n of NAVODY) {
      expect(`${n.titulek} | Weeks`.length, n.slug).toBeLessThanOrEqual(60)
      expect(n.popis.length, n.slug).toBeLessThanOrEqual(160)
      expect(n.obrazek.alt.length, n.slug).toBeGreaterThan(20)
      expect(existsSync(join(KOREN, 'public', n.obrazek.src)), n.obrazek.src).toBe(true)
    }
  })

  it('text o délce kurzu sedí se seznamem lekcí', () => {
    const minuty = KURZ.map((l) => l.minut)
    const text = readFileSync(join(APP, 'arduino-pro-deti', 'page.tsx'), 'utf8')
    expect(text).toContain(`má ${KURZ.length} lekcí po ${Math.min(...minuty)} až ${Math.max(...minuty)} minutách`)
  })

  it('žádný odkaz do učebny není bez značky', () => {
    // Adresy učebny smí stát jen v `LEKCE`; do stránek jdou přes `doUcebny()` nebo `OdkazUcebna`.
    const soubory = [join(APP, 'page.tsx'), ...NAVODY.map((n) => join(APP, n.slug, 'page.tsx'))]
    for (const s of soubory) expect(readFileSync(s, 'utf8'), s).not.toContain('ucebna.weeks.cz')
  })

  it('odkaz do učebny nese značku návodu', () => {
    expect(doUcebny(LEKCE.prvni, 'x')).toBe(`${LEKCE.prvni}?utm_source=weeks.cz&utm_medium=navod&utm_campaign=x`)
  })
})

describe('text návodů', () => {
  it('nepoužívá dlouhou pomlčku', () => {
    for (const n of NAVODY) {
      expect(readFileSync(join(APP, n.slug, 'page.tsx'), 'utf8'), n.slug).not.toContain('—')
    }
  })

  it('číslo se od jednotky neodlomí', () => {
    expect(sazbaNavodu('rezistor 220 Ω, 10 kΩ, 5 V, 20 minut, 7 lekcí, 1 859 Kč, pin 9')).toBe(
      'rezistor 220\u00a0Ω, 10\u00a0kΩ, 5\u00a0V, 20\u00a0minut, 7\u00a0lekcí, 1\u00a0859\u00a0Kč, pin\u00a09'
    )
  })
})
