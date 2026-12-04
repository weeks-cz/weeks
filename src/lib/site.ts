import { getVenue } from './cities'
import type { Tabor } from './tabory'
import { getTurnusy, TURNUSY, type Turnus } from './turnusy'

/**
 * Globální konfigurace webu — to, co se po sjednocení měst nijak neliší.
 *
 * Kontakt, odpovědi do FAQ a popisy pro vyhledávače byly dřív uložené zvlášť
 * u každého města v `locations.ts`, přestože telefon i e-mail byly stejné.
 * Vlastností turnusu zůstává jen to, co se turnus od turnusu opravdu mění:
 * místo konání, termín, cena, kapacita a zaměření.
 */
export const SITE = {
  name: 'Weeks',
  legalName: 'Weeks s.r.o.',
  ico: '29984360',
  address: 'Arbesovo náměstí 70/4, Smíchov, 150 00 Praha 5',
  court: 'Městský soud v Praze, sp. zn. C 455169',
  phone: '+420 703 046 440',
  email: 'info@weeks.cz',
  url: 'https://weeks.cz',
} as const

/**
 * Kdy je někdo u telefonu (pražský čas, 0 = neděle). Hlavička a karta
 * u dotazů podle toho ukazují zelenou tečku a „Jsme na telefonu“, jinak šedou
 * a „Teď offline, ozveme se“.
 *
 * Pondělí až pátek 9–17 jsou hodiny z návrhu, které Lukáš 12. 11. 2026 chtěl
 * na webu mít. Je to slib návštěvníkovi: když se změní, kdo a kdy telefon
 * zvedá, opravte je tady. `null` tečku vypne a hlavička řekne jen
 * „Zavolejte nám“.
 */
export type TelefonHodiny = { dny: number[]; od: number; do: number }

export const TELEFON_HODINY: TelefonHodiny | null = {
  dny: [1, 2, 3, 4, 5],
  od: 9,
  do: 17,
}

const DNY_ZKRATKY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so']

/**
 * Hodiny telefonu slovy: „po–pá 9–17“. `null`, když hodiny nastavené nejsou —
 * stránka pak o dostupnosti na telefonu nepíše nic.
 */
export function telefonHodinyText(hodiny: TelefonHodiny | null = TELEFON_HODINY): string | null {
  if (!hodiny || hodiny.dny.length === 0) return null
  const dny = [...hodiny.dny].sort((a, b) => a - b)
  const souvisle = dny.every((d, i) => i === 0 || d === dny[i - 1] + 1)
  const dnyText =
    souvisle && dny.length > 1
      ? `${DNY_ZKRATKY[dny[0]]}–${DNY_ZKRATKY[dny[dny.length - 1]]}`
      : dny.map((d) => DNY_ZKRATKY[d]).join(', ')
  return `${dnyText} ${hodiny.od}–${hodiny.do}`
}

/**
 * Sociální sítě. Ikony na webu se kreslí z tohohle seznamu, takže nová síť
 * = jeden řádek tady.
 */
export const SOCIALNI_SITE: Array<{
  id: 'instagram' | 'facebook'
  /** Šestý pád pro čtečky: „Weeks na Instagramu“. */
  naSiti: string
  url: string
}> = [
  { id: 'instagram', naSiti: 'na Instagramu', url: 'https://www.instagram.com/weeks.cz/' },
  {
    id: 'facebook',
    naSiti: 'na Facebooku',
    url: 'https://www.facebook.com/people/Weeks-It-kempy-pro-d%C4%9Bti/61585731803335/',
  },
]

/**
 * Provozní doba tábora — jediné místo, kde je napsaná.
 *
 * Dřív byla opsaná natvrdo na jedenácti místech (dlaždice, harmonogram,
 * /kontakt, nástupní list, VOP) a jednou se už rozešla: e-mail říkal 16:00,
 * VOP 17:00 a VOP podle konce provozní doby počítají poplatek za pozdní
 * vyzvednutí (§24). Kdo čas mění, mění ho tady.
 *
 * Příchod i odchod jsou okna, ne okamžik: program začíná v 9:00 a končí
 * v 16:00, půlhodina před a po je na postupný příchod a vyzvednutí.
 */
export const PROVOZNI_DOBA = {
  od: '8:30',
  do: '16:30',
  /** `od`–`do` s pomlčkou bez mezer — do dlaždic a štítků. */
  rozsah: '8:30–16:30',
  prichod: '8:30–9:00',
  odchod: '16:00–16:30',
} as const

/**
 * Znění právních textů (/podminky, /gdpr). Hlavička i patička stránky čtou
 * datum odsud, aby se nerozešly – stalo se: nahoře „Účinnost od 10. října“,
 * dole „platné a účinné od 16. září“.
 *
 * `ucinnost` je den, od kterého platí aktuální znění. Po každé VĚCNÉ změně
 * textu (jiné povinnosti, ceny, lhůty, zpracování údajů) ho posuňte na den
 * nasazení; překlep nebo přeformulování bez změny smyslu mění jen
 * `aktualizace`. Podmínky: poslední věcná změna 4. 12. 2026 (čl. 19.4 dárkový
 * poukaz), předtím 10. 11. (co je v ceně podle tábora), 2. 11. (záloha)
 * a 10. 10. (výčet ceny, faktura).
 */
export const PRAVNI_ZNENI = {
  podminky: { ucinnost: '4. prosince 2026', aktualizace: '4. prosince 2026' },
  gdpr: { ucinnost: '16. září 2026', aktualizace: '11. října 2026' },
} as const

/**
 * Co cena zahrnuje u každého tábora — jediné místo, kde je to napsané. Čte to
 * stránka termínu i VOP čl. 20, aby se slib na webu a ve smlouvě nerozešel.
 * Svačiny v ceně nejsou: dopolední i odpolední si dítě nosí vlastní (oběd
 * zajišťujeme my).
 *
 * Co si dítě odnese domů, sem nepatří: dřív tu stály „vlastní výtisky
 * z 3D tiskárny“ pro celý web, což s herním táborem (2026-11-10) přestalo
 * platit. Ten řádek teď dodává tábor (`tabor.odnese`), viz `vCeneTabora`.
 */
export const V_CENE = [
  'Program a vedení lektorů',
  'Oběd každý den',
  'Pitný režim',
  'Materiál a pomůcky',
] as const

/**
 * Tytéž čtyři položky jako dlaždice na stránce termínu: ikona a znění na
 * jeden řádek. Pořadí a počet musí sedět s `V_CENE` (hlídá `site.test.ts`) —
 * `V_CENE` zůstává zněním pro VOP, tohle je jen jeho krátká podoba.
 */
export const V_CENE_DLAZDICE = [
  { ikona: 'lide', text: 'Program s lektory' },
  { ikona: 'pribor', text: 'Oběd každý den' },
  { ikona: 'kapka', text: 'Pitný režim' },
  { ikona: 'krabice', text: 'Materiál a pomůcky' },
] as const

/** „V ceně“ konkrétního tábora: společný základ + co si z něj dítě odnese. */
export function vCeneTabora(tabor?: Pick<Tabor, 'odnese'>): string[] {
  return tabor?.odnese ? [...V_CENE, tabor.odnese] : [...V_CENE]
}

export const MIMO_CENU = [
  'Svačiny — dopolední a odpolední si dítě nosí vlastní',
  'Doprava na místo konání a zpět',
] as const

/**
 * Věta o místech konání — složená z turnusů, ne natvrdo.
 *
 * `list` je kvůli testům: chování „turnus bez místa" i „turnus s místem" se
 * musí dát ověřit bez ohledu na to, co je zrovna v ostrých datech.
 */
export function getVenuesSentence(list: Turnus[] = TURNUSY): string {
  const nazvy = Array.from(
    new Set(
      getTurnusy(list)
        .map((t) => (t.venueId ? getVenue(t.venueId).name : null))
        .filter((n): n is string => n !== null)
    )
  )

  if (nazvy.length === 0) {
    return 'Místa konání upřesníme u každého turnusu, jakmile je potvrdíme.'
  }
  // Věta se schválně vyhýbá skloňování cizích názvů míst („probíhají v FabLabu
  // VARY&TE" vs. „probíhají v Praze") — v šabloně by to znamenalo uhodnout i
  // předložku (v/ve) i pád, a to se s libovolným názvem nedá spolehlivě
  // vyřešit. Dvojtečkový výčet pád nepotřebuje.
  if (nazvy.length === 1) {
    return `Místa konání: ${nazvy[0]}. Přesné místo najdete u každého turnusu.`
  }
  return `Místa konání: ${nazvy.slice(0, -1).join(', ')} a ${nazvy[nazvy.length - 1]}. Přesné místo najdete u každého turnusu.`
}

export function getSiteFaq(): Array<{ question: string; answer: string }> {
  return [
    {
      question: 'Pro jak staré děti je tábor určený?',
      answer:
        'Pro děti od 9 do 15 let. Skupiny dělíme podle věku a zkušeností, takže starší se nenudí a mladší nezůstanou pozadu.',
    },
    {
      question: 'Musí dítě něco umět dopředu?',
      answer:
        'Ne. Začínáme od nuly a všechno si děti vyzkouší pod vedením lektora. Kdo už něco umí, dostane náročnější zadání.',
    },
    {
      question: 'Co má dítě mít s sebou?',
      answer:
        'Jen dobrou náladu a svačinu na dopoledne a odpoledne. Oběd zajišťujeme my každý den. Počítače, technika i materiál jsou na místě.',
    },
    {
      question: 'Kde tábory probíhají?',
      answer: getVenuesSentence(),
    },
    {
      // Dřív tu stál pevný poměr „jeden lektor na pět dětí“. Ten ale záleží na
      // tom, kolik dětí se přihlásí a kolik lektorů na turnus bude — web ho
      // proto neslibuje. Strop kapacity („nejvýše patnáct dětí“) odešel ze
      // stejného důvodu 2026-09-28 — patří ke konkrétnímu termínu.
      question: 'Jak velké jsou skupiny?',
      answer:
        'Malé. Při práci děti dělíme do menších skupinek, aby se lektor dostal ke každému. Kolik dětí turnus vezme, najdete u konkrétního termínu.',
    },
    {
      question: 'Je v ceně oběd?',
      answer:
        'Ano. V ceně je oběd, pitný režim i veškerý materiál, který dítě během týdne spotřebuje. Nic dalšího se nedoplácí.',
    },
    {
      question: 'Je zajištěn oběd pro děti s alergiemi?',
      answer:
        'Ano, při registraci se ptáme na stravovací omezení a alergie. Spolupracujeme s dodavatelem, který dokáže připravit alternativní varianty.',
    },
    {
      question: 'Jak probíhá platba?',
      answer:
        'Platba probíhá bezpečně zrychleným bankovním převodem přes platební bránu Comgate přímo při registraci. Fakturu vám zašleme e-mailem do 14 dnů od platby.',
    },
    {
      question: 'Můžu zaplatit zálohu?',
      answer:
        'Ano, u turnusů, kde záloha je, zaplatíte nejdřív zálohu a zbytek doplatíte do termínu uvedeného u turnusu. Výši zálohy a termín doplatku najdete u konkrétního termínu. Připomeneme vám doplatek e-mailem předem. Zálohu lze zaplatit jen do termínu doplatku.',
    },
    {
      question: 'Kdo tábory pořádá?',
      answer: `Tábory pořádá ${SITE.legalName}, IČO ${SITE.ico}. Lektoři jsou proškolení v první pomoci a s dětmi pracují dlouhodobě.`,
    },
  ]
}
