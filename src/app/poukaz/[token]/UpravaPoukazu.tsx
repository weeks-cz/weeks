'use client'

import { useState } from 'react'
import { DarekNastaveni, type DarekHodnoty } from '@/components/registration/DarekVolby'
import { darekSchema } from '@/lib/poukaz/schema'
import type { Edice } from '@/lib/poukaz/typy'
import { trackDarekDesign, trackPoukazStazen, trackPoukazUpraven } from '@/lib/analytics'

/**
 * Formulář na stránce poukazu: uloží změny (PATCH) a nabídne stažení PDF.
 * Stažení vždy vyrenderuje aktuálně uložený stav — proto je tlačítko „Stáhnout“
 * neaktivní, dokud jsou na stránce neuložené změny.
 */
export function UpravaPoukazu({
  token,
  edice,
  termId,
  vychozi,
}: {
  token: string
  edice: Edice
  termId: string
  vychozi: DarekHodnoty
}) {
  const [hodnoty, setHodnoty] = useState<DarekHodnoty>(vychozi)
  const [ulozene, setUlozene] = useState<DarekHodnoty>(vychozi)
  const [ukladam, setUkladam] = useState(false)
  const [hlaska, setHlaska] = useState<{ typ: 'ok' | 'chyba'; text: string } | null>(null)
  const [chyby, setChyby] = useState<Record<string, string[] | undefined>>({})

  const zmeneno =
    hodnoty.design !== ulozene.design ||
    hodnoty.recipient_name !== ulozene.recipient_name ||
    hodnoty.dedication !== ulozene.dedication

  function zmen(h: DarekHodnoty) {
    if (h.design !== hodnoty.design) trackDarekDesign({ design: h.design, misto: 'poukaz' })
    setHodnoty(h)
    setHlaska(null)
  }

  async function uloz(e: React.FormEvent) {
    e.preventDefault()
    setChyby({})
    const r = darekSchema.safeParse(hodnoty)
    if (!r.success) {
      setChyby(r.error.flatten().fieldErrors)
      return
    }
    setUkladam(true)
    try {
      const res = await fetch(`/api/poukaz/${token}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(r.data),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Uložení se nepovedlo')
      const nove = {
        design: data.poukaz.design,
        recipient_name: data.poukaz.recipient_name ?? '',
        dedication: data.poukaz.dedication ?? '',
      }
      setHodnoty(nove)
      setUlozene(nove)
      setHlaska({ typ: 'ok', text: 'Uloženo. Teď si poukaz stáhněte znovu.' })
      trackPoukazUpraven()
    } catch (err) {
      setHlaska({ typ: 'chyba', text: err instanceof Error ? err.message : 'Uložení se nepovedlo' })
    } finally {
      setUkladam(false)
    }
  }

  return (
    <form className="formular" onSubmit={uloz} noValidate>
      <h2>Nastavení poukazu</h2>
      <DarekNastaveni hodnoty={hodnoty} onZmena={zmen} edice={edice} nahledTermin={termId} chyby={chyby} />
      {hlaska && (
        <p role={hlaska.typ === 'chyba' ? 'alert' : 'status'} className={`hlaska ${hlaska.typ === 'chyba' ? 'chyba' : 'ok'}`} style={{ marginTop: 16 }}>
          {hlaska.text}
        </p>
      )}
      <div className="tlacitka-rada">
        <button type="submit" className="btn btn-outline" disabled={!zmeneno || ukladam}>
          {ukladam ? 'Ukládám…' : 'Uložit změny'}
        </button>
        {zmeneno ? (
          <span className="btn btn-primary" aria-disabled="true" style={{ opacity: 0.5, cursor: 'not-allowed' }} title="Nejdřív uložte změny">
            Stáhnout poukaz (PDF)
          </span>
        ) : (
          <a className="btn btn-primary" href={`/api/poukaz/${token}/pdf`} onClick={() => trackPoukazStazen({ zdroj: 'poukaz' })}>
            Stáhnout poukaz (PDF)
          </a>
        )}
      </div>
      {hodnoty.design === 'skladaci' && (
        <p className="pole-pozn" style={{ marginTop: 12 }}>
          Přáníčko tiskněte oboustranně na A4 s otočením podél krátké strany, pak list přeložte napůl.
        </p>
      )}
    </form>
  )
}
