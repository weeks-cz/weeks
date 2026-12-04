import Image from 'next/image'
import Link from 'next/link'
import { Ikona } from '@/components/w2/Ikona'
import { TerminRadky } from '@/components/w2/TerminRadky'
import { sazba } from '@/components/w2/text'
import { getCity, getVenue, type CityId } from '@/lib/cities'
import { getAktivniTabory, type Tabor } from '@/lib/tabory'
import { getCitiesWithTurnusy, getTurnusyByCity, isBookable, type Turnus } from '@/lib/turnusy'

/**
 * Výběr termínu na `/vanoce`: města vedle sebe, v každém kompaktní karty
 * táborů. Není to `TaboryPodleMest` — vánoční stránka nemá vypadat jako
 * výpis táborů (Lukáš 2026-12-04), karta proto ukazuje jen to, co dárce
 * potřebuje: co dítě čeká v jedné větě, co si odnese, kde, za kolik a termín.
 *
 * Obsazenost hlídá `TerminRadky` (klient): obsazený termín dárek nenabízí,
 * prodejný vede do přihlášky s `darek=1`. Chystaný tábor tu není.
 */

type Karta = { tabor: Tabor; turnusy: Turnus[] }

function kartyMesta(mesto: CityId): Karta[] {
  const turnusy = getTurnusyByCity(mesto).filter((t) => isBookable(t) || t.status === 'plno')
  const zacatek = (k: Karta) => k.turnusy.map((t) => t.start ?? '9999').sort()[0]
  return getAktivniTabory()
    .map((tabor) => ({ tabor, turnusy: turnusy.filter((t) => t.taborIds.includes(tabor.id)) }))
    .filter((k) => k.turnusy.length > 0)
    // Podle data prvního termínu: dárce hledá „kdy“, ne pořadí témat.
    .sort((a, b) => zacatek(a).localeCompare(zacatek(b)))
}

/** „Výtisky domů“ → „výtisky domů“; zkratku („AI zařízení“) nechá být. */
function maleNaZacatku(text: string): string {
  if (/^\p{Lu}{2}/u.test(text)) return text
  return text.charAt(0).toLocaleLowerCase('cs-CZ') + text.slice(1)
}

function DarkovaKarta({ tabor, turnusy, mesto }: Karta & { mesto: CityId }) {
  const foto = tabor.fotoMesta?.[mesto] ?? tabor.foto
  const venueId = turnusy.find((t) => t.venueId)?.venueId
  const venue = venueId ? getVenue(venueId) : null
  const ceny = [...new Set(turnusy.map((t) => t.priceKc))]
  const cena = ceny.length === 1 && ceny[0] !== null ? `${ceny[0].toLocaleString('cs-CZ')} Kč` : null

  return (
    <article className="v-dar">
      {foto && (
        <div className="v-dar-foto">
          <Image src={foto.src} alt="" width={1200} height={900} sizes="(min-width: 900px) 200px, 112px" />
        </div>
      )}
      <div className="v-dar-in">
        <h3>
          <Link href={`/tabory/${tabor.id}`}>{sazba(tabor.name)}</Link>
        </h3>
        {venue && (
          <p className="v-dar-kde">
            <Ikona id="misto" /> {sazba(`${venue.name}, ${venue.city}`)}
          </p>
        )}
        {tabor.odneseKratce && (
          <p className="v-dar-odnese">
            <Ikona id="krabice" /> {sazba(`Odnese si: ${maleNaZacatku(tabor.odneseKratce)}`)}
          </p>
        )}
        {cena && (
          <p className="v-dar-cena">
            <b>{sazba(cena)}</b> za týden
          </p>
        )}
      </div>
      <TerminRadky className="terminy v-dar-terminy" turnusy={turnusy} mesto={mesto} darek />
    </article>
  )
}

export function DarkoveTabory() {
  const mesta = getCitiesWithTurnusy()
    .map((id) => ({ id, nazev: getCity(id).name, karty: kartyMesta(id) }))
    .filter((m) => m.karty.length > 0)

  return (
    <div className="v-mesta">
      {mesta.map((m) => (
        <section className="v-mesto" key={m.id} aria-labelledby={`mesto-${m.id}`}>
          <h3 className="v-mesto-nazev" id={`mesto-${m.id}`}>
            {m.nazev}
          </h3>
          <div className="v-mesto-karty">
            {m.karty.map((k) => (
              <DarkovaKarta key={k.tabor.id} {...k} mesto={m.id} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
