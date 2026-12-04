import { describe, it, expect, vi, afterEach } from 'vitest'
import { isMetaCapiConfigured, normalizeEmail, normalizePhone } from './meta-capi'

// The PII normalisation is match-critical: if a phone or email is normalised
// differently than Meta expects, the hash won't match any user and the event
// silently contributes zero attribution. These lock the transforms.

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Jan.Novak@Example.COM ')).toBe('jan.novak@example.com')
  })
  it('returns undefined for empty/whitespace', () => {
    expect(normalizeEmail('   ')).toBeUndefined()
    expect(normalizeEmail(undefined)).toBeUndefined()
  })
})

describe('normalizePhone', () => {
  it('strips spaces, plus and punctuation to digits only', () => {
    expect(normalizePhone('+420 703 046 440')).toBe('420703046440')
  })
  it('prefixes 420 onto a bare 9-digit CZ number', () => {
    expect(normalizePhone('703 046 440')).toBe('420703046440')
  })
  it('leaves an already-prefixed number untouched', () => {
    expect(normalizePhone('00420703046440')).toBe('00420703046440')
  })
  it('returns undefined for empty', () => {
    expect(normalizePhone('')).toBeUndefined()
    expect(normalizePhone(undefined)).toBeUndefined()
  })
})

describe('isMetaCapiConfigured', () => {
  afterEach(() => vi.unstubAllEnvs())
  const nastav = (vercelEnv: string, testKod = '') => {
    vi.stubEnv('NEXT_PUBLIC_FB_PIXEL_ID', '123')
    vi.stubEnv('META_CAPI_ACCESS_TOKEN', 'token')
    vi.stubEnv('VERCEL_ENV', vercelEnv)
    vi.stubEnv('META_TEST_EVENT_CODE', testKod)
  }
  it('production sends events', () => {
    nastav('production')
    expect(isMetaCapiConfigured()).toBe(true)
  })
  it('preview (shared prod DB) sends nothing without a test event code', () => {
    nastav('preview')
    expect(isMetaCapiConfigured()).toBe(false)
  })
  it('preview with a test event code sends to Test Events', () => {
    nastav('preview', 'TEST123')
    expect(isMetaCapiConfigured()).toBe(true)
  })
})
