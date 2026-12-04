import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * FAQ na /vanoce odkazuje na konkrétní články obchodních podmínek (čl. 19.4
 * dárkový poukaz, čl. 22 storno). Kdo v /podminky článek přečísluje, musí
 * upravit i odkaz – jinak rodič hledá v podmínkách něco, co tam pod tím
 * číslem není.
 */
const koren = path.join(__dirname, '..')
const vanoce = readFileSync(path.join(koren, 'vanoce', 'page.tsx'), 'utf-8')
const podminky = readFileSync(path.join(koren, 'podminky', 'page.tsx'), 'utf-8')

describe('odkazy z /vanoce do obchodních podmínek', () => {
  const odkazy = [...vanoce.matchAll(/čl\. (\d+(?:\.\d+)?)/g)].map((m) => m[1])

  it('nějaké odkazy existují', () => {
    expect(odkazy).toContain('19.4')
    expect(odkazy).toContain('22')
  })

  it.each([...new Set(odkazy)])('čl. %s v podmínkách existuje', (cislo) => {
    const nadpis = cislo.includes('.') ? `<h3>${cislo} ` : `<h2>${cislo}. `
    expect(podminky).toContain(nadpis)
  })

  it('čl. 19.4 je o dárkovém poukazu a čl. 22 o stornu', () => {
    expect(podminky).toContain('<h3>19.4 Dárkový poukaz</h3>')
    expect(podminky).toContain('<h2>22. Storno podmínky</h2>')
  })
})
