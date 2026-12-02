/**
 * Tým na stránce O nás.
 *
 * Dřív pole `teamMembers` přímo ve stránce, se třemi lidmi a jednou rolí
 * „lektor“. Tým se má rozrůstat o další lektory, kteří Weeks nezakládali —
 * proto data bydlí tady a role se skládá z `zakladatel`, ne z volného textu.
 *
 * Role dřív zněla „Jednatel · lektor“. Zmizela 2026-09-28: stránka tím
 * vypichovala funkci ve firmě a zároveň slibovala, že každý z nich učí na
 * každém turnusu — to platit nebude, až turnusů a lektorů přibude.
 *
 * Jak přidat lektora: nový řádek s `zakladatel: false` (a bez `naStarosti`,
 * pokud nic neřídí). Fotka, kontakt i LinkedIn jsou nepovinné; bez fotky se
 * kreslí ikona oboru, bez kontaktu se kontakt nevypisuje (a rodič dostane obecný `SITE.email` ve zbytku stránky).
 *
 * Kontakt se sem píše jen ten, který dotyčný chce mít veřejně — tenhle
 * repozitář je veřejný.
 */

export type IkonaOboru = 'stan' | 'code' | 'box' | 'hra'

export interface ClenTymu {
  id: string
  jmeno: string
  /** Spoluzakladatel Weeks. Lektor, který Weeks nezakládal, má `false`. */
  zakladatel: boolean
  /**
   * Co má ve Weeks na starosti — podle toho rodič nebo firma pozná, komu
   * napsat. Na všem se podílí všichni, tohle je jen kdo za co odpovídá.
   * Lektor, který nic neřídí, pole nemá.
   */
  naStarosti?: string
  /** V čem je doma. Krátce — jedna až tři věci. */
  obor: string
  ikona: IkonaOboru
  popis: string
  email?: string
  telefon?: string
  linkedin?: string
  /** Cesta od `public/`, fotka 960 × 1200 px (4 : 5) ve WebP: hlava nahoře, pod ní logo W na tričku, např. `/images/tym/lukas-kubik-v2.webp`. */
  foto?: string
  /**
   * Kotva fotky ve výřezu (CSS `object-position`). Fotky jsou už oříznuté
   * na 4 : 5 (hlava nahoře, pod ní logo W na tričku), takže se ve výřezu
   * 4 : 5 neořezávají; `50% 0%` drží hlavu, kdyby výřez někde vyšel jinak.
   * Bez něj `50% 50%`.
   */
  fotoPozice?: string
}

// Obory se 2026-09-28 zúžily na to, čemu se kdo doopravdy věnuje. „Herní
// vývoj & VR“ u Kryštofa byla minulost (VR v programu tábora ani není)
// a IoT s Arduinem, polovina zaměření tábora, nestálo u nikoho.
export const TYM: ClenTymu[] = [
  {
    id: 'krystof-jezdik',
    jmeno: 'Kryštof Ježdík',
    zakladatel: true,
    naStarosti: 'Letní tábory',
    obor: 'Organizace táborů',
    ikona: 'stan',
    email: 'krystof.jezdik@weeks.cz',
    linkedin: 'https://www.linkedin.com/in/kry%C5%A1tof-je%C5%BEd%C3%ADk-5bba57238/',
    foto: '/images/tym/krystof-jezdik-v2.webp',
    fotoPozice: '50% 0%',
    popis:
      'Jako lektor a vedoucí workshopů v HWLabu učí děti techniku dlouho před Weeks. Za sebou má i Indie Expo na herní konferenci GDS, které měl na starosti, a práci v pražském herním akcelerátoru. Když zrovna neřeší tábor, řeší auta.',
  },
  {
    id: 'lukas-kubik',
    jmeno: 'Lukáš Kubík',
    zakladatel: true,
    naStarosti: 'Online učebna a web',
    obor: 'Vývoj · UX · design',
    ikona: 'code',
    email: 'lukas.kubik@weeks.cz',
    linkedin: 'https://www.linkedin.com/in/luk%C3%A1%C5%A1-kub%C3%ADk-251605245/',
    foto: '/images/tym/lukas-kubik-v2.webp',
    fotoPozice: '50% 0%',
    popis:
      'Vyvíjí weby a aplikace a pracuje jako e-commerce specialista v marketingové agentuře. Ve Weeks staví všechno, co běží na obrazovce – tenhle web, online učebnu i interní aplikaci, ve které tým tábory řídí.',
  },
  {
    id: 'stepan-jurenka',
    jmeno: 'Štěpán Jurenka',
    zakladatel: true,
    naStarosti: 'Spolupráce s firmami',
    obor: '3D modelování · 3D tisk · IoT',
    ikona: 'box',
    email: 'stepan.jurenka@weeks.cz',
    linkedin: 'https://www.linkedin.com/in/%C5%A1t%C4%9Bp%C3%A1n-jurenka-461598294/',
    foto: '/images/tym/stepan-jurenka-v2.webp',
    fotoPozice: '50% 0%',
    popis:
      'Lektor a vedoucí workshopů v HWLabu. Jeho doménou je 3D modelování a tisk – v Blenderu modeluje mnohem déle, než Weeks existuje – a elektronika s Arduinem.',
  },
  // Hlavní lektor tábora herního vývoje (Praha, 12.–16. 7. 2027), na web se
  // souhlasem týmu 2026-11-10. Bio ani fotku zatím nemáme, proto popis říká
  // jen to, co víme z jeho programu tábora.
  {
    id: 'marek-vykysaly',
    jmeno: 'Marek Vykysalý',
    zakladatel: false,
    obor: 'Vývoj her · Godot',
    ikona: 'hra',
    popis:
      'Hlavní lektor tábora herního vývoje. Za týden provede děti herním enginem Godot od prázdné scény až po hotovou hru.',
  },
  // Hlavní lektor tábora AI a chytré elektroniky (Praha, 26.–30. 7. 2027), na web
  // 2026-11-20. Bio ani fotku zatím nemáme.
  {
    id: 'jakub-lastovka',
    jmeno: 'Jakub Laštovka',
    zakladatel: false,
    obor: 'Umělá inteligence · elektronika',
    ikona: 'code',
    popis:
      'Hlavní lektor tábora AI a chytré elektroniky. Za týden provede děti od prvního programu po vlastní AI zařízení, které ovládá světla a reaguje na okolí.',
  },
  // Vede Tábor webových technologií (Praha, 26.–30. 7. 2027), na web
  // 2026-11-24 podle Lukáše. Bio ani fotku zatím nemáme.
  {
    id: 'filip-freusteiner',
    jmeno: 'Filip Freusteiner',
    zakladatel: false,
    obor: 'Weby · HTML · JavaScript',
    ikona: 'code',
    popis:
      'Vede Tábor webových technologií. Za týden provede děti od prvního řádku HTML po vlastní hotový web.',
  },
]

/** „Spoluzakladatel“, nebo „Lektor“. */
export function roleClena(clen: ClenTymu): string {
  return clen.zakladatel ? 'Spoluzakladatel' : 'Lektor'
}
