import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

/**
 * Chování rout při vypnutém přepínači a při chybách. Databáze je podvržená;
 * skutečné dotazy proti Postgresu zkouší `db.integrace.test.ts`.
 */
const m = vi.hoisted(() => ({
  from: vi.fn(),
  rpc: vi.fn(),
  rateLimit: vi.fn(),
  reportMessage: vi.fn(),
  sendEmail: vi.fn(),
  after: [] as Array<() => Promise<void>>,
}))
vi.mock('next/server', async (puvodni) => ({
  ...(await puvodni<typeof import('next/server')>()),
  after: (f: () => Promise<void>) => void m.after.push(f),
}))
vi.mock('@/lib/supabase', () => ({ createServerClient: () => ({ from: m.from, rpc: m.rpc }) }))
vi.mock('@/lib/rate-limit', () => ({ rateLimit: m.rateLimit, clientIp: () => '1.2.3.4' }))
vi.mock('@/lib/observability', () => ({ reportMessage: m.reportMessage, reportError: vi.fn() }))
vi.mock('@/lib/email', async (puvodni) => ({
  ...(await puvodni<typeof import('@/lib/email')>()),
  sendEmail: m.sendEmail,
  isEmailConfigured: () => true,
}))

import { POST as uloz } from '@/app/api/rozepsana/route'
import { POST as nacti } from '@/app/api/rozepsana/nacist/route'
import { POST as smaz } from '@/app/api/rozepsana/smazat/route'
import { POST as registruj } from '@/app/api/register/route'
import { GET as cron } from '@/app/api/cron/rozepsane/route'
import { novyOdkaz } from './token'

const TERMIN = 'praha-2027-herni-vyvoj'
const KROK1 = {
  parent_name: 'Jana Nováková',
  parent_email: 'jana@example.com',
  parent_phone: '+420 601 111 222',
  parent_address: 'Dlouhá 1, 110 00 Praha',
}
const post = (telo: unknown, origin: string | null = 'https://weeks.cz') =>
  new NextRequest('https://weeks.cz/api/x', {
    method: 'POST',
    headers: { host: 'weeks.cz', ...(origin ? { origin } : {}) },
    body: JSON.stringify(telo),
  })
const ulozeni = () => post({ ...KROK1, term_id: TERMIN, klic: novyOdkaz() })
const cronPozadavek = (tajemstvi = 'tajne') =>
  new Request('https://weeks.cz/api/cron/rozepsane', { headers: { authorization: `Bearer ${tajemstvi}` } })

/** Řetězitelný dotaz supabase-js, který skončí zadaným výsledkem. */
const dotaz = (vysledek: unknown) => {
  const q: unknown = new Proxy(() => {}, {
    get: (_, k) => (k === 'then' ? (ok: (v: unknown) => void) => ok(vysledek) : () => q),
  })
  return q
}
const PRIHLASKA = {
  ...KROK1,
  child_name: 'Tomáš Novák',
  child_birthdate: '2015-05-15',
  child_insurance: 'VZP (111)',
  pickup_method: 'solo',
  pickup_time: '16:00',
  vop_consent: true,
  gdpr_consent: true,
  location_id: 'praha',
  program: 'game-dev',
  term_id: TERMIN,
  term_start: '',
  term_end: '',
  payment_amount: 1,
}

beforeEach(() => {
  vi.unstubAllEnvs()
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test')
  vi.stubEnv('CRON_SECRET', 'tajne')
  vi.clearAllMocks()
  m.after.length = 0
  m.rateLimit.mockResolvedValue({ ok: true, remaining: 1 })
  m.from.mockImplementation(() => dotaz({ data: [], error: null }))
  m.rpc.mockResolvedValue({ data: 'nove-id', error: null })
})

describe('vypnuto', () => {
  it('uložení vrací 404 a na databázi ani limity nesáhne', async () => {
    expect((await uloz(ulozeni())).status).toBe(404)
    expect(m.from).not.toHaveBeenCalled()
    expect(m.rateLimit).not.toHaveBeenCalled()
  })
  it('odkaz nic nevydá', async () => {
    expect(await (await nacti(post({ odkaz: novyOdkaz() }))).json()).toEqual({ data: null })
    expect(m.from).not.toHaveBeenCalled()
  })
  it('odeslání přihlášky na rozepsané nesahá', async () => {
    expect((await registruj(post({ ...PRIHLASKA, rozepsana_klice: [novyOdkaz()] }))).status).toBe(200)
    for (const f of m.after) await f()
    expect(m.from).not.toHaveBeenCalled()
  })
  it('cron neposílá e-maily, jen maže prošlé, a bez migrace nespadne', async () => {
    m.from.mockImplementation(() => dotaz({ data: null, error: { code: 'PGRST205' } }))
    const r = await cron(cronPozadavek())
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ ok: true, zapnuto: false, smazano: 0 })
    expect(m.sendEmail).not.toHaveBeenCalled()
    expect(m.reportMessage).not.toHaveBeenCalled()
  })
  it('smazání z e-mailu funguje i po vypnutí', async () => {
    m.from.mockImplementation(() => dotaz({ data: [{ email_hash: 'x' }], error: null }))
    expect(await (await smaz(post({ odkaz: novyOdkaz() }))).json()).toEqual({ smazano: true })
  })
})

describe('zapnuto', () => {
  beforeEach(() => void vi.stubEnv('ROZEPSANA_PRIHLASKA', '1'))

  it('uloží a odpověď nenese žádné údaje', async () => {
    const r = await uloz(ulozeni())
    expect(await r.json()).toEqual({ ok: true })
    expect(r.headers.get('cache-control')).toBe('no-store')
  })
  it('odmítne cizí web, chybějící Origin, neznámý termín a překročený limit', async () => {
    const telo = { ...KROK1, term_id: TERMIN, klic: novyOdkaz() }
    expect((await uloz(post(telo, 'https://jinde.cz'))).status).toBe(400)
    expect((await uloz(post(telo, null))).status).toBe(400)
    expect((await uloz(post({ ...telo, term_id: 'neni' }))).status).toBe(400)
    m.rateLimit.mockResolvedValueOnce({ ok: false, remaining: 0 })
    expect((await uloz(post(telo))).status).toBe(429)
    expect(m.from).not.toHaveBeenCalled()
  })
  it('limity ukládání se bez Redisu zavřou a klíč nenese e-mail', async () => {
    await uloz(ulozeni())
    expect(m.rateLimit.mock.calls).toHaveLength(2)
    for (const [klic, , , failOpen] of m.rateLimit.mock.calls) {
      expect(failOpen).toBe(false)
      expect(klic).not.toContain('jana')
    }
  })
  it('chyba databáze se nahlásí bez e-mailu', async () => {
    m.from.mockImplementation(() =>
      dotaz({ data: null, error: { code: '23505', message: 'x', details: 'Key (parent_email)=(jana@example.com)' } })
    )
    expect((await uloz(ulozeni())).status).toBe(500)
    expect(JSON.stringify(m.reportMessage.mock.calls)).toContain('23505')
    expect(JSON.stringify(m.reportMessage.mock.calls)).not.toContain('jana')
  })
  it('přihláška projde, i když mazání rozepsané selže', async () => {
    m.from.mockImplementation(() => dotaz({ data: null, error: { code: '57014' } }))
    const r = await registruj(post({ ...PRIHLASKA, rozepsana_klice: [novyOdkaz()] }))
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ registrationId: 'nove-id', paymentUrl: '/platba/nove-id' })
    for (const f of m.after) await expect(f()).resolves.toBeUndefined()
  })
  it('klíče rozepsané se do přihlášky v databázi nedostanou', async () => {
    await registruj(post({ ...PRIHLASKA, rozepsana_klice: [novyOdkaz()] }))
    expect(JSON.stringify(m.rpc.mock.calls)).not.toContain('rozepsana')
  })
  it('neúspěšná přihláška rozepsanou nemaže', async () => {
    m.rpc.mockResolvedValue({ data: null, error: { message: 'CAPACITY_FULL' } })
    expect((await registruj(post(PRIHLASKA))).status).toBe(409)
    expect(m.after).toHaveLength(0)
  })
  it('cron bez správného tajemství neběží', async () => {
    expect((await cron(cronPozadavek('jine'))).status).toBe(401)
    vi.stubEnv('CRON_SECRET', '')
    expect((await cron(cronPozadavek(''))).status).toBe(401)
    expect(m.from).not.toHaveBeenCalled()
  })
})
