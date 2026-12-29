import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { dalsiEmail, MAX_EMAILU_NA_BEH, rozepsanaZapnuta } from './pravidla'
import { rozepsanaSchema } from './schema'
import { jeTokenOdkazu, novyOdkaz, otiskEmailu, otiskTokenu } from './token'
import { rozesliDavku, type DavkaZavislosti } from './davka'
import { buildRozepsanaEmail } from './email'
import { novyKlic, SKRIPT_ODKAZU } from './prohlizec'
import type { Kandidat, RozepsanaRadek } from './db'

const H = 3_600_000
const D = 24 * H
const TED = new Date('2027-02-10T16:00:00Z')
const pred = (ms: number) => new Date(TED.getTime() - ms)

describe('přepínač', () => {
  it('výchozí stav je vypnuto, zapne ho jen „1“', () => {
    for (const v of [undefined, '', '0', 'true', 'ano']) expect(rozepsanaZapnuta({ ROZEPSANA_PRIHLASKA: v })).toBe(false)
    expect(rozepsanaZapnuta({ ROZEPSANA_PRIHLASKA: '1' })).toBe(true)
  })
  it('na náhledu Vercelu se zapnout nedá (píše do ostré databáze)', () => {
    expect(rozepsanaZapnuta({ ROZEPSANA_PRIHLASKA: '1', VERCEL_ENV: 'preview' })).toBe(false)
    expect(rozepsanaZapnuta({ ROZEPSANA_PRIHLASKA: '1', VERCEL_ENV: 'production' })).toBe(true)
  })
})

describe('kdy odejde e-mail', () => {
  it('první až po třech hodinách nečinnosti a nejpozději do tří dnů', () => {
    expect(dalsiEmail(pred(3 * H - 1), null, TED)).toBeNull()
    expect(dalsiEmail(pred(3 * H), null, TED)).toBe('prvni')
    expect(dalsiEmail(pred(3 * D), null, TED)).toBe('prvni')
    expect(dalsiEmail(pred(3 * D + 1), null, TED)).toBeNull()
  })
  it('připomenutí po třech dnech od prvního, po deseti už ne, a jen jednou', () => {
    const s = (ms: number, pripomenuti: Date | null = null) => ({ prvni: pred(ms), pripomenuti })
    expect(dalsiEmail(pred(20 * D), s(3 * D - 1), TED)).toBeNull()
    expect(dalsiEmail(pred(20 * D), s(3 * D), TED)).toBe('pripomenuti')
    expect(dalsiEmail(pred(20 * D), s(10 * D + 1), TED)).toBeNull()
    expect(dalsiEmail(pred(20 * D), s(4 * D, pred(D)), TED)).toBeNull()
  })
  it('kdo se do přihlášky právě vrátil, připomenutí nedostane', () => {
    expect(dalsiEmail(pred(H), { prvni: pred(4 * D), pripomenuti: null }, TED)).toBeNull()
  })
})

describe('co se smí uložit', () => {
  const vstup = {
    parent_name: 'Jana Nováková',
    parent_email: 'jana@example.com',
    parent_phone: '+420 601 111 222',
    parent_address: 'Dlouhá 1, 110 00 Praha',
    term_id: 'praha-2027-herni-vyvoj',
    klic: novyOdkaz(),
  }
  it('adresu a údaje o dítěti schéma zahodí, i kdyby je někdo poslal', () => {
    const r = rozepsanaSchema.parse({ ...vstup, child_name: 'Tomáš', child_health_notes: 'alergie', pickup_persons: 'babička' })
    expect(Object.keys(r).sort()).toEqual(
      ['darek', 'klic', 'marketing_consent', 'parent_email', 'parent_name', 'parent_phone', 'term_id'].sort()
    )
  })
  it('novinky a dárek jsou bez volby vypnuté', () => {
    expect(rozepsanaSchema.parse(vstup)).toMatchObject({ marketing_consent: false, darek: false })
  })
  it('odmítne neplatný klíč, e-mail i přehnaně dlouhé údaje', () => {
    expect(rozepsanaSchema.safeParse({ ...vstup, klic: 'x' }).success).toBe(false)
    expect(rozepsanaSchema.safeParse({ ...vstup, parent_email: 'jana' }).success).toBe(false)
    expect(rozepsanaSchema.safeParse({ ...vstup, parent_name: 'a'.repeat(201) }).success).toBe(false)
  })
  it('tabulka nemá sloupec pro údaje o dítěti a má zavřený přístup', () => {
    const sql = readFileSync(path.join(process.cwd(), 'supabase/migrations/023_registration_drafts.sql'), 'utf8')
      .replace(/--.*$/gm, '')
    expect(sql).not.toMatch(/child_|health|pickup|address/i)
    expect(sql).not.toMatch(/CREATE POLICY|ALTER TABLE registrations\b|create_registration/i)
    expect(sql.match(/ENABLE ROW LEVEL SECURITY/g)).toHaveLength(2)
    expect(sql).toMatch(/REVOKE ALL ON registration_drafts, registration_draft_emails FROM PUBLIC, anon, authenticated/)
  })
})

describe('token', () => {
  beforeEach(() => void vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test'))
  afterEach(() => vi.unstubAllEnvs())
  it('je náhodný, 256 bitů, a otisk ho neprozradí', () => {
    const a = novyOdkaz()
    expect(jeTokenOdkazu(a)).toBe(true)
    expect(a).not.toBe(novyOdkaz())
    expect(otiskTokenu(a)).toMatch(/^[0-9a-f]{64}$/)
    expect(otiskTokenu(a)).not.toContain(a)
    expect(jeTokenOdkazu(novyKlic())).toBe(true)
  })
  it('stejná adresa má stejný otisk bez ohledu na velikost písmen a mezery', () => {
    expect(otiskEmailu(' Jana@Example.com ')).toBe(otiskEmailu('jana@example.com'))
    expect(otiskEmailu('jana@example.com')).not.toBe(otiskEmailu('jan@example.com'))
  })
  it('skript ho z adresy odstraní a nechá si ho v paměti', () => {
    const w = { __odkazPrihlasky: undefined as string | undefined }
    const replaceState = vi.fn()
    new Function('window', 'location', 'history', SKRIPT_ODKAZU)(
      w,
      { hash: '#abc', pathname: '/registrace/pokracovat', search: '' },
      { replaceState }
    )
    expect(w.__odkazPrihlasky).toBe('abc')
    expect(replaceState).toHaveBeenCalledWith(null, '', '/registrace/pokracovat')
  })
})

describe('rozesílka', () => {
  const radek = (i = 0): RozepsanaRadek => ({
    email_hash: String(i).padStart(64, '0'),
    parent_email: `rodic${i}@example.com`,
    term_id: 't',
    is_gift: false,
    saved_at: pred(5 * H).toISOString(),
    expires_at: new Date(TED.getTime() + 29 * D).toISOString(),
  })
  const deps = (k: Kandidat[], zmena: Partial<DavkaZavislosti> = {}) =>
    ({
      kandidati: async () => k,
      vProdeji: vi.fn(() => true),
      maPrihlasku: vi.fn(async () => false),
      smaz: vi.fn(async () => {}),
      zaber: vi.fn(async () => true),
      uvolni: vi.fn(async () => {}),
      novyOdkaz,
      zapisOdkaz: vi.fn(async () => true),
      posli: vi.fn(async () => {}),
      hlas: vi.fn(),
      pauza: async () => {},
      ...zmena,
    }) satisfies DavkaZavislosti
  const jeden = [{ radek: radek(), odeslano: null }]

  it('pošle první e-mail', async () => {
    const d = deps(jeden)
    expect(await rozesliDavku(d, TED)).toMatchObject({ prvni: 1, selhalo: 0 })
    expect(d.posli).toHaveBeenCalledTimes(1)
  })
  it('kdo přihlášku dokončil, nedostane nic a rozepsaná se smaže', async () => {
    const d = deps(jeden, { maPrihlasku: vi.fn(async () => true) })
    expect(await rozesliDavku(d, TED)).toMatchObject({ prvni: 0, dokoncene: 1 })
    expect(d.posli).not.toHaveBeenCalled()
    expect(d.smaz).toHaveBeenCalledTimes(1)
  })
  it('na termín, který už se neprodává, neposílá', async () => {
    const d = deps(jeden, { vProdeji: () => false })
    await rozesliDavku(d, TED)
    expect(d.posli).not.toHaveBeenCalled()
  })
  it('když si odeslání zabral jiný běh, neposílá', async () => {
    const d = deps(jeden, { zaber: async () => false })
    await rozesliDavku(d, TED)
    expect(d.posli).not.toHaveBeenCalled()
  })
  it('když rodič přihlášku mezitím změnil nebo smazal, neposílá a odeslání uvolní', async () => {
    const d = deps(jeden, { zapisOdkaz: async () => false })
    await rozesliDavku(d, TED)
    expect(d.posli).not.toHaveBeenCalled()
    expect(d.uvolni).toHaveBeenCalledTimes(1)
  })
  it('odmítnutý e-mail se uvolní pro další běh a adresa se nedostane do hlášení', async () => {
    const d = deps(jeden, {
      posli: async () => {
        throw new Error('Resend send failed: 422 Invalid to: rodic0@example.com')
      },
    })
    expect(await rozesliDavku(d, TED)).toMatchObject({ prvni: 0, selhalo: 1 })
    expect(d.uvolni).toHaveBeenCalledTimes(1)
    expect(d.hlas).toHaveBeenCalledWith('prvni', '422')
  })
  it('při výpadku sítě neví, jestli e-mail odešel, a znovu ho neposílá', async () => {
    const d = deps(jeden, {
      posli: async () => {
        throw new TypeError('fetch failed')
      },
    })
    await rozesliDavku(d, TED)
    expect(d.uvolni).not.toHaveBeenCalled()
  })
  it('chyba u jednoho rodiče nezastaví ostatní', async () => {
    let n = 0
    const d = deps([0, 1].map((i) => ({ radek: radek(i), odeslano: null })), {
      maPrihlasku: async () => {
        if (n++ === 0) throw new Error('db')
        return false
      },
    })
    expect(await rozesliDavku(d, TED)).toMatchObject({ prvni: 1, selhalo: 1 })
  })
  it('drží strop na jeden běh', async () => {
    const d = deps(Array.from({ length: MAX_EMAILU_NA_BEH + 5 }, (_, i) => ({ radek: radek(i), odeslano: null })))
    expect(await rozesliDavku(d, TED)).toMatchObject({ prvni: MAX_EMAILU_NA_BEH, strop: true })
  })
})

describe('texty e-mailů', () => {
  const odkaz = novyOdkaz()
  const p = {
    programName: 'Letní příměstský tábor (vývoj her)',
    start: '2027-07-12',
    end: '2027-07-16',
    locationName: 'Praha',
    darek: false,
    odkaz,
    platiDo: '2027-03-12T10:00:00Z',
  }
  const maily = [buildRozepsanaEmail({ ...p, druh: 'prvni' }), buildRozepsanaEmail({ ...p, druh: 'pripomenuti' })]

  it.each(maily)('$subject: odkaz, smazání, kontakt a věta o místu', ({ html }) => {
    expect(html).toContain(`https://weeks.cz/registrace/pokracovat#${odkaz}`)
    expect(html).toContain(`https://weeks.cz/registrace/smazat#${odkaz}`)
    expect(html).toContain('Smazat rozepsanou přihlášku')
    expect(html).toContain('Rozepsaná přihláška nedrží místo.')
    expect(html).toContain('info@weeks.cz')
    expect(html).toContain('Odkaz platí do 11.\u00a03.\u00a02027')
  })
  it.each(maily)('$subject: bez nabídek, tlaku, ceny, emoji a dlouhé pomlčky', ({ subject, html }) => {
    const text = subject + html.replace(/<[^>]+>/g, ' ')
    expect(text).not.toMatch(/slev|akce|nabíd|poslední|rychle|neváhejte|pospěš|Kč|volných míst|—/i)
    expect(text).not.toMatch(/\p{Extended_Pictographic}/u)
  })
  it('dárek se v e-mailu pozná', () => {
    expect(buildRozepsanaEmail({ ...p, druh: 'prvni', darek: true }).html).toContain('jako dárek')
    expect(maily[0].html).not.toContain('jako dárek')
  })
})
