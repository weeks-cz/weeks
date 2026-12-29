import { describe, expect, it, vi } from 'vitest'
import { ABECEDA_CISLA, edicePodleTokenu, jeCislo, jeToken, noveCislo, normalizujCislo, novyToken } from './token'
import { darekSchema, znovuOdeslatSchema } from './schema'
import { poukazPlati, procNeplati } from './platnost'
import { DESIGNY, VYCHOZI_DESIGN, jeDesign, popisDesignu } from './typy'
import { randomBytes } from 'node:crypto'
import { sestavPoukazData, sazbaPdf } from './data'
import { znovuOdeslat, stejnyEmail, type ZnovuZavislosti } from './znovu'
import { registrationSchema } from '../registration'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

describe('token poukazu', () => {
  it('má 43 znaků base64url a je pokaždé jiný', () => {
    const vzorek = new Set(Array.from({ length: 500 }, () => novyToken()))
    expect(vzorek.size).toBe(500)
    for (const t of vzorek) expect(jeToken(t)).toBe(true)
  })

  it('nový token nese celoroční edici, token z prosince 2026 zůstane vánoční', () => {
    for (let i = 0; i < 500; i++) {
      expect(edicePodleTokenu(novyToken())).toBe('celorocni')
      // Přesně takhle vznikaly tokeny vydaných vánočních poukazů.
      expect(edicePodleTokenu(randomBytes(32).toString('base64url'))).toBe('vanocni')
    }
  })

  it('odmítne cokoli jiného (cesty, krátké, s nepovolenými znaky)', () => {
    expect(jeToken('abc')).toBe(false)
    expect(jeToken('../'.repeat(15))).toBe(false)
    expect(jeToken('a'.repeat(42) + '=')).toBe(false)
    expect(jeToken(undefined)).toBe(false)
  })
})

describe('číslo objednávky', () => {
  it('má tvar W-XXXXXX z abecedy bez pletoucích se znaků', () => {
    for (let i = 0; i < 300; i++) {
      const c = noveCislo()
      expect(jeCislo(c)).toBe(true)
      expect(c).toMatch(/^W-/)
      for (const ch of c.slice(2)) expect(ABECEDA_CISLA).toContain(ch)
    }
    expect(ABECEDA_CISLA).not.toMatch(/[01ILO]/)
  })

  it('normalizuje opsané číslo', () => {
    expect(normalizujCislo('w 7k3m9q')).toBe('W-7K3M9Q')
    expect(normalizujCislo('W7K3M9Q')).toBe('W-7K3M9Q')
    expect(normalizujCislo('w-7k3-m9q')).toBe('W-7K3M9Q')
    expect(normalizujCislo('7K3M9Q')).toBe('W-7K3M9Q')
    expect(normalizujCislo('W-7K3M9')).toBeNull()
    expect(normalizujCislo('W-0O1ILQ')).toBeNull()
    expect(normalizujCislo('')).toBeNull()
  })

  it('regex v migraci 022 sedí s abecedou v kódu', () => {
    const sql = readFileSync(join(__dirname, '../../../supabase/migrations/022_gift_vouchers.sql'), 'utf8')
    const m = sql.match(/cislo ~ '\^W-\[([^\]]+)\]\{6\}\$'/)
    expect(m).not.toBeNull()
    const trida = new RegExp(`^[${m![1]}]$`)
    const povolene = [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((ch) => trida.test(ch)).join('')
    expect(povolene).toBe(ABECEDA_CISLA)
  })
})

describe('schéma dárku', () => {
  it('prázdné texty uloží jako null a doplní výchozí grafiku', () => {
    const r = darekSchema.parse({ recipient_name: '   ', dedication: '' })
    expect(r).toEqual({ design: VYCHOZI_DESIGN, recipient_name: null, dedication: null })
  })

  it('ořízne, sloučí mezery ve jméně a odstraní řídicí znaky', () => {
    const r = darekSchema.parse({ design: 'hravy', recipient_name: '  Tomáš \u0007 Novák ', dedication: 'Ahoj\r\n\n\n\nbabi' })
    expect(r.recipient_name).toBe('Tomáš Novák')
    expect(r.dedication).toBe('Ahoj\n\nbabi')
  })

  it('hlídá délky, počet řádků a grafiku', () => {
    expect(darekSchema.safeParse({ recipient_name: 'x'.repeat(61) }).success).toBe(false)
    expect(darekSchema.safeParse({ dedication: 'x'.repeat(281) }).success).toBe(false)
    expect(darekSchema.safeParse({ dedication: 'a\nb\nc\nd\ne' }).success).toBe(false)
    expect(darekSchema.safeParse({ design: 'zlaty' }).success).toBe(false)
    expect(darekSchema.safeParse({ design: 'skladaci', dedication: 'a\nb\nc\nd' }).success).toBe(true)
  })

  it('registrace bez dárku projde beze změny, s dárkem ho vrátí očištěný', () => {
    const zaklad = {
      parent_name: 'Jan Novák',
      parent_email: 'jan@example.cz',
      parent_phone: '+420 777 123 456',
      parent_address: 'Ulice 1, 110 00 Praha',
      child_name: 'Tomáš Novák',
      child_birthdate: '2015-05-15',
      child_insurance: 'VZP (111)',
      pickup_method: 'solo',
      pickup_time: '16:00',
      vop_consent: true,
      gdpr_consent: true,
      location_id: 'praha',
      program: '3d-tisk-a-elektronika',
      term_id: 'praha-2027-3d-tisk',
      term_start: '2027-07-19',
      term_end: '2027-07-23',
      payment_amount: 5990,
    }
    expect(registrationSchema.parse(zaklad).darek).toBeUndefined()
    const s = registrationSchema.parse({ ...zaklad, darek: { design: 'skladaci', recipient_name: ' Tomáš ', dedication: '' } })
    expect(s.darek).toEqual({ design: 'skladaci', recipient_name: 'Tomáš', dedication: null })
    expect(registrationSchema.safeParse({ ...zaklad, darek: { design: 'nic' } }).success).toBe(false)
  })

  it('formulář „znovu“ chce číslo a platný e-mail', () => {
    expect(znovuOdeslatSchema.safeParse({ cislo: 'W-7K3M9Q', email: 'a@b.cz' }).success).toBe(true)
    expect(znovuOdeslatSchema.safeParse({ cislo: '', email: 'a@b.cz' }).success).toBe(false)
    expect(znovuOdeslatSchema.safeParse({ cislo: 'W-7K3M9Q', email: 'nee' }).success).toBe(false)
  })
})

describe('platnost poukazu', () => {
  it('platí jen u zaplacené (celé i zálohou), nezrušené přihlášky', () => {
    expect(poukazPlati({ status: 'paid', payment_status: 'completed' })).toBe(true)
    expect(poukazPlati({ status: 'paid', payment_status: 'partial' })).toBe(true)
    expect(poukazPlati({ status: 'pending', payment_status: 'pending' })).toBe(false)
    expect(poukazPlati({ status: 'cancelled', payment_status: 'completed' })).toBe(false)
    expect(poukazPlati({ status: 'paid', payment_status: 'refunded' })).toBe(false)
  })

  it('vysvětlí proč neplatí', () => {
    expect(procNeplati({ status: 'cancelled', payment_status: 'pending' })).toMatch(/zrušena/)
    expect(procNeplati({ status: 'pending', payment_status: 'pending' })).toMatch(/po zaplacení/)
  })
})

describe('grafiky', () => {
  it('každá grafika má popis a náhled, který existuje', () => {
    expect(DESIGNY).toContain(VYCHOZI_DESIGN)
    for (const d of DESIGNY) {
      expect(jeDesign(d)).toBe(true)
      for (const edice of ['celorocni', 'vanocni'] as const) {
        const cesta = join(__dirname, '../../../public', popisDesignu(d, edice).nahled)
        expect(() => readFileSync(cesta)).not.toThrow()
      }
    }
    expect(jeDesign('nic')).toBe(false)
  })

  it('databáze zná každou grafiku (CHECK v migraci 022) – neznámé id by shodilo dárkovou přihlášku', () => {
    const sql = readFileSync(join(__dirname, '../../../supabase/migrations/022_gift_vouchers.sql'), 'utf8')
    const vDb = [...sql.match(/design IN \(([^)]+)\)/)![1].matchAll(/'([^']+)'/g)].map((m) => m[1])
    for (const d of DESIGNY) expect(vDb).toContain(d)
  })

  it('celoroční edice nemluví o Vánocích', () => {
    for (const d of DESIGNY) expect(popisDesignu(d, 'celorocni').popis).not.toMatch(/vánoč|stromeč|stromek/i)
  })
})

describe('data na poukazu', () => {
  it('poskládá texty z turnusu bez ceny a s českou sazbou', () => {
    const d = sestavPoukazData({
      termId: 'praha-2027-3d-tisk',
      cislo: 'W-7K3M9Q',
      design: 'klasik',
      edice: 'celorocni',
      recipientName: 'Tomáš',
      dedication: 'Ať tě to baví v létě',
    })
    expect(d.taborNazev).toContain('3D')
    expect(d.termin.split(String.fromCharCode(160)).join(' ')).toBe('19.–23. července 2027')
    expect(d.termin).toContain(String.fromCharCode(160))
    expect(d.misto).toContain('Praha')
    expect(d.coCeka.length).toBeGreaterThan(0)
    expect(d.coCeka.length).toBeLessThanOrEqual(3)
    expect(JSON.stringify(d)).not.toMatch(/Kč/)
    // jednopísmenná předložka „v“ se nezlomí na konec řádku
    expect(d.dedication).toContain(['v', 'létě'].join(String.fromCharCode(160)))
    // spojovač slov (U+2060) v písmu není — do PDF nesmí
    expect(JSON.stringify(d)).not.toContain('⁠')
  })

  it('víceslovný název města se na poukazu nezlomí („Karlovy Vary“)', () => {
    const d = sestavPoukazData({
      termId: 'kv-2027-cervenec',
      cislo: 'W-7K3M9Q',
      design: 'hravy',
      edice: 'celorocni',
      recipientName: null,
      dedication: null,
    })
    expect(d.misto).toContain(['Karlovy', 'Vary'].join(String.fromCharCode(160)))
  })

  it('sazbaPdf nechá nezlomitelné mezery, ale vyhodí spojovač slov', () => {
    expect(sazbaPdf('12.–16. července 2027')).not.toContain('⁠')
    expect(sazbaPdf('5 990 Kč')).toBe(['5', '990', 'Kč'].join(String.fromCharCode(160)))
  })

  it('neznámý turnus je chyba, ne prázdný poukaz', () => {
    expect(() => sestavPoukazData({ termId: 'neni', cislo: 'W-7K3M9Q', design: 'klasik', edice: 'celorocni', recipientName: null, dedication: null })).toThrow()
  })
})

describe('ztratil jsem e-mail', () => {
  function zavislosti(over: Partial<ZnovuZavislosti> = {}): ZnovuZavislosti & { posli: ReturnType<typeof vi.fn> } {
    const posli = vi.fn(async () => {})
    return {
      najdi: async (cislo) =>
        cislo === 'W-7K3M9Q'
          ? { registrationId: 'r1', termId: 'praha-2027-3d-tisk', email: 'Jan@Example.cz', resentAt: null, status: 'paid', payment_status: 'completed' }
          : null,
      zaber: async () => true,
      uvolni: async () => {},
      ...over,
      posli: (over.posli as ReturnType<typeof vi.fn>) ?? posli,
    } as ZnovuZavislosti & { posli: ReturnType<typeof vi.fn> }
  }

  it('pošle poukaz na e-mail z objednávky (ne na zadaný), e-mail bez ohledu na velikost písmen', async () => {
    const deps = zavislosti()
    expect(await znovuOdeslat(deps, { cislo: 'w7k3m9q', email: ' jan@example.CZ ' })).toBe('odeslano')
    expect(deps.posli).toHaveBeenCalledWith('r1', 'Jan@Example.cz', 'praha-2027-3d-tisk')
  })

  it('jiný e-mail, neexistující číslo ani nesmysl nic nepošle', async () => {
    const deps = zavislosti()
    expect(await znovuOdeslat(deps, { cislo: 'W-7K3M9Q', email: 'cizi@example.cz' })).toBe('jiny-email')
    expect(await znovuOdeslat(deps, { cislo: 'W-2222AA', email: 'jan@example.cz' })).toBe('nenalezeno')
    expect(await znovuOdeslat(deps, { cislo: 'ahoj', email: 'jan@example.cz' })).toBe('spatne-cislo')
    expect(deps.posli).not.toHaveBeenCalled()
  })

  it('nezaplacenou ani zrušenou objednávku nepošle', async () => {
    const deps = zavislosti({
      najdi: async () => ({ registrationId: 'r1', termId: 't', email: 'a@b.cz', resentAt: null, status: 'cancelled', payment_status: 'completed' }),
    })
    expect(await znovuOdeslat(deps, { cislo: 'W-7K3M9Q', email: 'a@b.cz' })).toBe('neplati')
    expect(deps.posli).not.toHaveBeenCalled()
  })

  it('během cooldownu nepošle, a když odeslání selže, uvolní claim', async () => {
    const cooldown = zavislosti({ zaber: async () => false })
    expect(await znovuOdeslat(cooldown, { cislo: 'W-7K3M9Q', email: 'jan@example.cz' })).toBe('cooldown')
    expect(cooldown.posli).not.toHaveBeenCalled()

    const uvolni = vi.fn(async () => {})
    const selze = zavislosti({ uvolni, posli: vi.fn(async () => { throw new Error('resend') }) })
    expect(await znovuOdeslat(selze, { cislo: 'W-7K3M9Q', email: 'jan@example.cz' })).toBe('chyba-odeslani')
    expect(uvolni).toHaveBeenCalledWith('r1', null)
  })

  it('stejnyEmail porovnává bez mezer a velikosti písmen', () => {
    expect(stejnyEmail(' A@B.cz', 'a@b.CZ ')).toBe(true)
    expect(stejnyEmail('a@b.cz', 'a@c.cz')).toBe(false)
  })
})
