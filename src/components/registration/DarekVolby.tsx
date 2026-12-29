'use client'

import { Ikona } from '@/components/w2/Ikona'
import { DESIGNY, MAX_JMENO, MAX_VENOVANI, popisDesignu, type Edice, type PoukazDesign } from '@/lib/poukaz/typy'

/**
 * Dárkové kousky formuláře: přepínač „Kupuji jako dárek“ a nastavení poukazu
 * (grafika, jméno obdarovaného, věnování). Nastavení se používá v přihlášce
 * (krok Shrnutí, před platbou) i na stránce poukazu `/poukaz/[token]`.
 */

export function DarekPrepinac({
  zapnuto,
  onZmena,
  id = 'darek',
}: {
  zapnuto: boolean
  onZmena: (v: boolean) => void
  id?: string
}) {
  return (
    <label className={`darek-prepinac${zapnuto ? ' zapnuto' : ''}`} htmlFor={id}>
      <input id={id} type="checkbox" checked={zapnuto} onChange={(e) => onZmena(e.target.checked)} />
      <span className="darek-prepinac-text">
        <b>
          <Ikona id="darek" className="darek-ik" /> Kupuji jako dárek
        </b>
        <span>Po zaplacení vám pošleme dárkový poukaz v PDF k vytištění. Bez ceny, se jménem a věnováním.</span>
      </span>
    </label>
  )
}

export interface DarekHodnoty {
  design: PoukazDesign
  recipient_name: string
  dedication: string
}

export function DarekNastaveni({
  hodnoty,
  onZmena,
  jmenoPlaceholder = 'např. Tomáš',
  nahledTermin,
  chyby = {},
  edice = 'celorocni',
}: {
  hodnoty: DarekHodnoty
  onZmena: (h: DarekHodnoty) => void
  jmenoPlaceholder?: string
  /** Turnus pro odkaz „Ukázka v PDF“. */
  nahledTermin?: string
  chyby?: Record<string, string[] | undefined>
  /** Vánoční jen u poukazu, který v ní už vyšel. */
  edice?: Edice
}) {
  const radkuVenovani = hodnoty.dedication.split('\n').length
  return (
    <div className="darek-nastaveni">
      <fieldset className="volby">
        <legend>Grafika poukazu</legend>
        <div className="darek-grafiky">
          {DESIGNY.map((d) => {
            const popis = popisDesignu(d, edice)
            return (
              <label key={d} className={`darek-grafika${hodnoty.design === d ? ' vybrana' : ''}`}>
                <input
                  type="radio"
                  name="darek_design"
                  value={d}
                  checked={hodnoty.design === d}
                  onChange={() => onZmena({ ...hodnoty, design: d })}
                />
                <span className={`darek-grafika-obr${d === 'skladaci' ? ' na-sirku' : ''}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- malý statický náhled, next/image tu nic nepřidá */}
                  <img src={popis.nahled} alt={`Náhled grafiky ${popis.nazev}`} loading="lazy" width={240} height={d === 'skladaci' ? 170 : 340} />
                </span>
                <b>{popis.nazev}</b>
                <span>{popis.popis}</span>
              </label>
            )
          })}
        </div>
        {nahledTermin && (
          <p className="pole-pozn">
            <a className="link" href={`/api/poukaz/nahled/${hodnoty.design}?termin=${encodeURIComponent(nahledTermin)}${edice === 'vanocni' ? '&edice=vanocni' : ''}`} target="_blank" rel="noopener">
              Ukázka vybrané grafiky v PDF
            </a>
          </p>
        )}
      </fieldset>

      <div className={chyby.recipient_name ? 'pole ma-chybu' : 'pole'}>
        <label htmlFor="darek_jmeno">
          Jméno obdarovaného <i>(nepovinné)</i>
        </label>
        <input
          id="darek_jmeno"
          type="text"
          value={hodnoty.recipient_name}
          maxLength={MAX_JMENO}
          onChange={(e) => onZmena({ ...hodnoty, recipient_name: e.target.value })}
          placeholder={jmenoPlaceholder}
          aria-describedby="darek_jmeno_pozn"
        />
        <p id="darek_jmeno_pozn" className="pole-pozn">
          Nechte prázdné, pokud chcete jméno na poukaz vepsat ručně.
        </p>
        {chyby.recipient_name?.[0] && <p role="alert" className="pole-chyba">{chyby.recipient_name[0]}</p>}
      </div>

      <div className={chyby.dedication ? 'pole ma-chybu' : 'pole'}>
        <label htmlFor="darek_venovani">
          Věnování <i>(nepovinné)</i>
        </label>
        <textarea
          id="darek_venovani"
          rows={3}
          value={hodnoty.dedication}
          maxLength={MAX_VENOVANI}
          onChange={(e) => onZmena({ ...hodnoty, dedication: e.target.value })}
          placeholder="Ať tě v létě baví každý den! Babička a děda"
          aria-describedby="darek_venovani_pozn"
        />
        <p id="darek_venovani_pozn" className="pole-pozn">
          {hodnoty.dedication.length}/{MAX_VENOVANI} znaků{radkuVenovani > 4 ? ' · nejvýše 4 řádky' : ''}. Prázdné = linky k vepsání rukou.
        </p>
        {chyby.dedication?.[0] && <p role="alert" className="pole-chyba">{chyby.dedication[0]}</p>}
      </div>
    </div>
  )
}
