import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const poslano = vi.hoisted(() => vi.fn())
vi.mock('@next/third-parties/google', () => ({ sendGAEvent: poslano }))

/**
 * GA4 události z efektů při načtení stránky nesmí spadnout do prázdna, když
 * `GoogleAnalyticsGated` ještě nezaložil `dataLayer` (první krok přihlášky).
 */
const krok1 = { step: 1, locationId: 'praha', program: 'x', termId: 't' }

describe('fronta GA4 událostí', () => {
  let okno: { dataLayer?: unknown[] }
  let souhlas: string | null

  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    poslano.mockClear()
    okno = {}
    souhlas = JSON.stringify({ analytics: true, marketing: false, ts: 1 })
    vi.stubGlobal('window', okno)
    vi.stubGlobal('localStorage', { getItem: () => souhlas })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('počká na GA a pošle události ve správném pořadí', async () => {
    const { trackRegistrationStep } = await import('./analytics')
    trackRegistrationStep(krok1)
    trackRegistrationStep({ ...krok1, step: 2 })
    expect(poslano).not.toHaveBeenCalled()
    okno.dataLayer = []
    vi.advanceTimersByTime(300)
    expect(poslano.mock.calls.map((c) => c[2].step)).toEqual([1, 2])
  })

  it('s načteným GA posílá hned', async () => {
    okno.dataLayer = []
    const { trackRegistrationStep } = await import('./analytics')
    trackRegistrationStep(krok1)
    expect(poslano).toHaveBeenCalledTimes(1)
  })

  it('bez souhlasu nepošle nic, ani později', async () => {
    souhlas = JSON.stringify({ analytics: false, marketing: true, ts: 1 })
    const { trackRegistrationStep } = await import('./analytics')
    trackRegistrationStep(krok1)
    okno.dataLayer = []
    vi.advanceTimersByTime(20_000)
    expect(poslano).not.toHaveBeenCalled()
  })
})
