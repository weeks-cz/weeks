import { SITE } from './site'

/**
 * Návody pro rodiče, učitele a děti (`/navody`).
 *
 * Tenhle seznam je jediné místo, kde je návod zapsaný: čte ho výpis, hlavička
 * stránky, metadata, strukturovaná data, `sitemap.ts` i `llms.ts`. Vlastní text
 * leží v `src/app/navody/<slug>/page.tsx`.
 *
 * Pravidlo pro obsah: tvrdíme jen to, co jde doložit – lekcí v učebně, nebo
 * odkazem v oddílu Zdroje. Žádné vymyšlené zkušenosti, počty ani citace.
 */
export interface Navod {
  slug: string
  /** Titulek do vyhledávače, bez „| Weeks“. */
  titulek: string
  nadpis: string
  perex: string
  /** Popis do vyhledávače, nejvýš 160 znaků. */
  popis: string
  proKoho: string
  /** ISO datum vydání a poslední věcné úpravy. */
  vydano: string
  upraveno: string
  obrazek: { src: string; alt: string; sirka: number; vyska: number }
}

export const NAVODY: Navod[] = [
  {
    slug: 'arduino-pro-deti',
    titulek: 'Arduino pro děti: od kolika let a jak začít',
    nadpis: 'Arduino pro děti: od kolika let a jak začít',
    perex: 'Co Arduino je, jestli je na něj vaše dítě dost velké a jak to zjistit dřív, než koupíte první stavebnici.',
    popis: 'Od kolika let je Arduino pro děti, čím se liší od micro:bitu, co koupit a jak si ho nejdřív zdarma vyzkoušet v prohlížeči. Návod pro rodiče.',
    proKoho: 'Pro rodiče',
    vydano: '2026-12-29',
    upraveno: '2026-12-29',
    obrazek: {
      src: '/images/navody/prvni-ledka.webp',
      alt: 'První lekce v učebně: deska Arduino Uno, nepájivé pole, rezistor a rozsvícená červená LED',
      sirka: 700,
      vyska: 560,
    },
  },
  {
    slug: 'nocni-svetlo-arduino',
    titulek: 'Noční světlo s Arduinem: zapojení a kód',
    nadpis: 'Noční světlo s Arduinem: zapojení a kód',
    perex: 'Světlo, které se samo rozsvítí, když se setmí. Zapojení, celý program a postup, jak ho naladit na tvůj pokoj.',
    popis: 'Noční světlo s Arduinem a fotorezistorem krok za krokem: zapojení, celý kód s vysvětlením, nastavení hranice tmy a co zkontrolovat, když nesvítí.',
    proKoho: 'Projekt pro děti',
    vydano: '2026-12-29',
    upraveno: '2026-12-29',
    obrazek: {
      src: '/images/navody/nocni-svetlo-tma.webp',
      alt: 'Zapojení nočního světla v učebně: fotorezistor, rezistor a LED u desky Arduino Uno, LED ve tmě svítí',
      sirka: 860,
      vyska: 655,
    },
  },
]

export function getNavod(slug: string): Navod {
  const navod = NAVODY.find((n) => n.slug === slug)
  if (!navod) throw new Error(`Neznámý návod: ${slug}`)
  return navod
}

export const navodUrl = (slug: string) => `${SITE.url}/navody/${slug}`

/** Adresy lekcí v učebně, na které návody vedou. Obě jdou otevřít bez účtu. */
export const LEKCE = {
  prvni: 'https://ucebna.weeks.cz/kurz/iot/rozsvit-ledku/',
  nocniSvetlo: 'https://ucebna.weeks.cz/kurz/iot/nocni-svetlo/',
  kurz: 'https://ucebna.weeks.cz/kurz/iot/',
} as const

/**
 * Lekce kurzu Elektronika a IoT, jak je ukazuje učebna. Opis z weeks-iot
 * (`src/features/lessons/content/`), shodu nikdo nehlídá – ověřeno 29. 12. 2026.
 */
export const KURZ: Array<{ nazev: string; minut: number; co: string }> = [
  { nazev: 'Rozsviť LEDku', minut: 20, co: 'První obvod s rezistorem a první program.' },
  { nazev: 'Blikání', minut: 20, co: 'Program se opakuje dokola a umí počkat.' },
  { nazev: 'Tlačítko', minut: 25, co: 'Arduino se ptá, jestli je stisknuté, a podle toho se rozhodne.' },
  { nazev: 'Semafor', minut: 30, co: 'Tři světla, u kterých záleží na pořadí.' },
  { nazev: 'Plynulý jas', minut: 25, co: 'Světlo se pomalu rozsvěcí a zhasíná.' },
  { nazev: 'Zvuk na stisk', minut: 25, co: 'Bzučák, který se po stisku tlačítka ozve.' },
  { nazev: 'Noční světlo', minut: 30, co: 'Senzor pozná tmu a světlo se rozsvítí samo.' },
]

/** Odkaz do učebny se značkou, ze kterého návodu návštěva přišla. */
export function doUcebny(adresa: string, slug: string): string {
  const url = new URL(adresa)
  url.searchParams.set('utm_source', 'weeks.cz')
  url.searchParams.set('utm_medium', 'navod')
  url.searchParams.set('utm_campaign', slug)
  return url.toString()
}
