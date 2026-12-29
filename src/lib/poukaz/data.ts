import { getTurnusById, getTaboryTurnusu } from '@/lib/turnusy'
import { getCity, getVenue } from '@/lib/cities'
import { zkusiSiTabora } from '@/lib/tabory'
import { PROVOZNI_DOBA, SITE } from '@/lib/site'
import { turnusLabels } from '@/components/turnusy/turnus-labels'
import { rozsahTesne, sazba, telefonSazba } from '@/components/w2/text'
import type { Edice, PoukazDesign } from './typy'

/**
 * Všechno, co se tiskne na poukaz — hotové texty, žádná logika v šabloně.
 * Ceny tu schválně nejsou: poukaz je dárek.
 */
export interface PoukazData {
  design: PoukazDesign
  edice: Edice
  cislo: string
  /** „Tábor 3D tisku a elektroniky“ */
  taborNazev: string
  /** „ZŠ Břečťanová, Praha“ */
  misto: string
  /** „26.–30. července 2027“ */
  termin: string
  /** „Po–pá 8:30–16:30 · 9–15 let“ */
  provoz: string
  recipientName: string | null
  dedication: string | null
  /** Tři krátké body „co dítě čeká“. */
  coCeka: string[]
  odnese: string | null
  web: string
  email: string
  telefon: string
}

const MAX_BODU = 3
const MAX_DELKA_BODU = 70

/**
 * Text do PDF: nezlomitelné mezery jako na webu, ale bez spojovače slov
 * (U+2060) — ten v písmech Outfit a DM Sans není a v PDF by se nakreslil jako
 * prázdný čtvereček.
 */
export function sazbaPdf(text: string): string {
  return sazba(text).replace(/⁠/g, '')
}

/** Zkrátí bod na rozumnou délku na hranici slova (body bývají věty z webu). */
function kratce(bod: string): string {
  const t = bod.replace(/\s+/g, ' ').trim()
  if (t.length <= MAX_DELKA_BODU) return t
  const rez = t.slice(0, MAX_DELKA_BODU)
  return rez.slice(0, rez.lastIndexOf(' ')).replace(/[,;:–-]$/, '') + '…'
}

/** „Výtisky domů“ → „výtisky domů“ (za „Odnese si:“); zkratky jako „AI“ nechá. */
function maleNaZacatku(t: string): string {
  return /^\p{Lu}\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t
}

export function sestavPoukazData(p: {
  termId: string
  cislo: string
  design: PoukazDesign
  edice: Edice
  recipientName: string | null
  dedication: string | null
}): PoukazData {
  const turnus = getTurnusById(p.termId)
  if (!turnus) throw new Error(`Neznámý turnus: ${p.termId}`)
  const tabor = getTaboryTurnusu(turnus)[0]
  const labels = turnusLabels(turnus)
  // Název města drží pohromadě (jinak se na úzkém poli zlomí „Karlovy / Vary“).
  const mesto = getCity(turnus.city).name.replace(/ /g, ' ')
  const venue = turnus.venueId ? getVenue(turnus.venueId) : null
  const vek = turnus.ageRange.replace('-', '–')

  const body = tabor ? zkusiSiTabora(tabor) : []
  const coCeka = (body.length > 0 ? body : [turnus.perex]).slice(0, MAX_BODU).map(kratce)

  return {
    design: p.design,
    edice: p.edice,
    cislo: p.cislo,
    taborNazev: sazbaPdf(tabor?.name ?? 'Letní příměstský tábor'),
    misto: sazbaPdf(venue ? `${venue.name}, ${mesto}` : mesto),
    termin: sazbaPdf(rozsahTesne(labels.datum)),
    provoz: sazbaPdf(`Po–pá ${PROVOZNI_DOBA.rozsah} · ${vek} let`),
    recipientName: p.recipientName ? sazbaPdf(p.recipientName) : null,
    dedication: p.dedication ? sazbaPdf(p.dedication) : null,
    coCeka: coCeka.map(sazbaPdf),
    odnese: tabor?.odneseKratce ? sazbaPdf(maleNaZacatku(tabor.odneseKratce)) : null,
    web: 'weeks.cz',
    email: SITE.email,
    telefon: telefonSazba(SITE.phone),
  }
}

