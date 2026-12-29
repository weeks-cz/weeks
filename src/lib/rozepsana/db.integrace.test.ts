import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  kandidati,
  maPrihlasku,
  nactiPodleOdkazu,
  smazDokoncenou,
  smazPodleOdkazu,
  smazProsle,
  ulozRozepsanou,
  uvolniOdeslani,
  zaberOdeslani,
  zapisOdkaz,
} from './db'
import { novyOdkaz, otiskEmailu } from './token'
import type { RozepsanaVstup } from './schema'

/**
 * Dotazy proti skutečnému Postgresu s migrací 023. Běží jen s místní databází:
 *   ROZEPSANA_TEST_URL=http://127.0.0.1:5546 ROZEPSANA_TEST_KEY=… npx vitest run src/lib/rozepsana
 * Test tabulky maže, proto se jinam než na localhost nepřipojí.
 */
const url = process.env.ROZEPSANA_TEST_URL
const mistni = !!url && ['127.0.0.1', 'localhost'].includes(new URL(url).hostname)

describe.skipIf(!mistni)('rozepsaná přihláška v databázi', () => {
  const H = 3_600_000
  const D = 24 * H
  const T0 = new Date('2027-02-10T10:00:00Z')
  const za = (ms: number) => new Date(T0.getTime() + ms)
  const E = 'jana@example.com'
  let db: SupabaseClient
  const vstup = (z: Partial<RozepsanaVstup> = {}): RozepsanaVstup => ({
    parent_name: 'Jana Nováková',
    parent_email: E,
    parent_phone: '+420 601 111 222',
    term_id: 'praha-2027-herni-vyvoj',
    darek: false,
    marketing_consent: false,
    klic: novyOdkaz(),
    ...z,
  })
  const vse = async () => (await db.from('registration_drafts').select('*')).data!
  const posli = async (druh: 'prvni' | 'pripomenuti', ted: Date) => {
    const [k] = await kandidati(db, ted)
    if (!k || !(await zaberOdeslani(db, k.radek.email_hash, druh, ted))) return null
    const o = novyOdkaz()
    return (await zapisOdkaz(db, k.radek, druh, o)) ? o : null
  }

  beforeEach(async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test')
    db = createClient(url!, process.env.ROZEPSANA_TEST_KEY!, { auth: { persistSession: false } })
    await db.from('registration_drafts').delete().neq('email_hash', '')
    await db.from('registration_draft_emails').delete().neq('email_hash', '')
    await db.from('registrations').delete().eq('location_id', 'test')
  })

  it('stejný e-mail tvoří jeden záznam, platí poslední uložení', async () => {
    await ulozRozepsanou(db, vstup({ marketing_consent: true }), T0)
    await ulozRozepsanou(db, vstup({ parent_email: 'JANA@example.com', term_id: 'kv-2027-srpen', darek: true }), za(H))
    const r = await vse()
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ term_id: 'kv-2027-srpen', is_gift: true, marketing_consent: false, marketing_consent_at: null })
    expect(new Date(r[0].expires_at)).toEqual(za(H + 30 * D))
  })
  it('po odeslání odkazu přepíše záznam jen držitel klíče nebo odkazu', async () => {
    const klic = novyOdkaz()
    await ulozRozepsanou(db, vstup({ klic }), T0)
    const odkaz = (await posli('prvni', za(5 * H)))!
    const jmeno = async () => (await nactiPodleOdkazu(db, odkaz, za(D)))?.parent_name

    await ulozRozepsanou(db, vstup({ parent_name: 'Cizí Člověk' }), za(6 * H))
    expect(await jmeno()).toBe('Jana Nováková')
    await ulozRozepsanou(db, vstup({ parent_name: 'Jana Z Prohlížeče', klic }), za(6 * H))
    expect(await jmeno()).toBe('Jana Z Prohlížeče')
    await ulozRozepsanou(db, vstup({ parent_name: 'Jana Z Odkazu', odkaz }), za(6 * H))
    expect(await jmeno()).toBe('Jana Z Odkazu')
    expect(await vse()).toHaveLength(1)
  })
  it('oprava e-mailu smaže záznam s původní adresou', async () => {
    const klic = novyOdkaz()
    await ulozRozepsanou(db, vstup({ klic, parent_email: 'preklep@example.com' }), T0)
    await ulozRozepsanou(db, vstup({ klic }), T0)
    expect((await vse()).map((r) => r.parent_email)).toEqual([E])
  })
  it('v databázi není token, jen otisk; prohlížečový klíč údaje nevydá', async () => {
    const klic = novyOdkaz()
    await ulozRozepsanou(db, vstup({ klic }), T0)
    const odkaz = (await posli('prvni', za(5 * H)))!
    expect(JSON.stringify(await vse())).not.toContain(odkaz)
    expect(JSON.stringify(await vse())).not.toContain(klic)
    expect(await nactiPodleOdkazu(db, klic, za(6 * H))).toBeNull()
    expect(await nactiPodleOdkazu(db, novyOdkaz(), za(6 * H))).toBeNull()
    expect(await nactiPodleOdkazu(db, odkaz, za(6 * H))).toEqual({
      parent_name: 'Jana Nováková',
      parent_email: E,
      parent_phone: '+420 601 111 222',
      term_id: 'praha-2027-herni-vyvoj',
      darek: false,
    })
  })
  it('odkaz po 30 dnech neplatí, i kdyby mazání neproběhlo', async () => {
    await ulozRozepsanou(db, vstup(), T0)
    const odkaz = (await posli('prvni', za(5 * H)))!
    expect(await nactiPodleOdkazu(db, odkaz, za(30 * D - 1))).not.toBeNull()
    expect(await nactiPodleOdkazu(db, odkaz, za(30 * D))).toBeNull()
  })
  it('po 30 dnech se smaže záznam i evidence e-mailu', async () => {
    await ulozRozepsanou(db, vstup(), T0)
    await posli('prvni', za(5 * H))
    expect(await smazProsle(db, za(30 * D - 1))).toBe(0)
    expect(await smazProsle(db, za(31 * D))).toBe(1)
    expect((await db.from('registration_draft_emails').select('*')).data).toEqual([])
  })
  it('oba odkazy fungují, smazání zneplatní oba', async () => {
    await ulozRozepsanou(db, vstup(), T0)
    const a = (await posli('prvni', za(5 * H)))!
    const b = (await posli('pripomenuti', za(5 * H + 3 * D)))!
    expect(await nactiPodleOdkazu(db, a, za(4 * D))).not.toBeNull()
    expect(await smazPodleOdkazu(db, b)).toBe(true)
    expect(await smazPodleOdkazu(db, a)).toBe(false)
    expect(await vse()).toEqual([])
  })
  it('po smazání a novém uložení na stejnou adresu další e-mail neodejde', async () => {
    await ulozRozepsanou(db, vstup(), T0)
    await smazPodleOdkazu(db, (await posli('prvni', za(5 * H)))!)
    await ulozRozepsanou(db, vstup(), za(6 * H))
    expect(await zaberOdeslani(db, otiskEmailu(E), 'prvni', za(10 * H))).toBe(false)
  })
  it('souběžné běhy cronu si odeslání zaberou jen jednou', async () => {
    const h = otiskEmailu(E)
    const pokusy = async (druh: 'prvni' | 'pripomenuti') =>
      (await Promise.all(Array.from({ length: 8 }, () => zaberOdeslani(db, h, druh, T0)))).filter(Boolean).length
    expect(await pokusy('prvni')).toBe(1)
    expect(await pokusy('pripomenuti')).toBe(1)
    await uvolniOdeslani(db, h, 'pripomenuti')
    expect(await pokusy('pripomenuti')).toBe(1)
  })
  it('uložení mezi výběrem a odesláním odkaz nezapíše', async () => {
    await ulozRozepsanou(db, vstup(), T0)
    const [k] = await kandidati(db, za(5 * H))
    await ulozRozepsanou(db, vstup(), za(5 * H))
    expect(await zapisOdkaz(db, k.radek, 'prvni', novyOdkaz())).toBe(false)
  })
  it('kandidáti: první e-mail od 3 hodin, připomenutí i u starších uložení', async () => {
    await ulozRozepsanou(db, vstup(), T0)
    expect(await kandidati(db, za(2 * H))).toHaveLength(0)
    expect(await kandidati(db, za(3 * H))).toHaveLength(1)
    expect(await kandidati(db, za(4 * D))).toHaveLength(0)
    await zaberOdeslani(db, otiskEmailu(E), 'prvni', za(D))
    expect(await kandidati(db, za(5 * D))).toHaveLength(1)
  })
  it('dokončení smaže záznam podle e-mailu i podle klíče', async () => {
    const klic = novyOdkaz()
    await ulozRozepsanou(db, vstup(), T0)
    await ulozRozepsanou(db, vstup({ klic, parent_email: 'jiny@example.com' }), T0)
    await ulozRozepsanou(db, vstup({ parent_email: 'cizi@example.com' }), T0)
    await smazDokoncenou(db, E.toUpperCase(), [klic, 'nesmysl),(', 5])
    expect((await vse()).map((r) => r.parent_email)).toEqual(['cizi@example.com'])
  })
  it('pozná dokončenou přihlášku podle e-mailu, ne podle podobného', async () => {
    const reg = (parent_email: string) => ({
      location_id: 'test', program: 'x', term_id: 'x', term_start: '2027-07-12', term_end: '2027-07-16',
      parent_name: 'x', parent_email, parent_phone: 'x', parent_address: 'x',
      child_name: 'x', child_birthdate: '2015-01-01', child_insurance: 'x', pickup_method: 'solo',
    })
    await ulozRozepsanou(db, vstup({ parent_email: 'jana_n@example.com' }), T0)
    const [k] = await kandidati(db, za(5 * H))
    await db.from('registrations').insert({ ...reg('janaXn@example.com'), created_at: za(H).toISOString() })
    await db.from('registrations').insert({ ...reg('jana_n@example.com'), created_at: za(-H).toISOString() })
    expect(await maPrihlasku(db, k.radek)).toBe(false)
    await db.from('registrations').insert({ ...reg('Jana_N@example.com'), created_at: za(H).toISOString() })
    expect(await maPrihlasku(db, k.radek)).toBe(true)
  })
})
