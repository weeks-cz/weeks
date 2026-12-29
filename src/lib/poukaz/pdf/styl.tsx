import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Font, Svg, Circle, Rect, Path, G, Defs, LinearGradient, Stop, Line, View, Text } from '@react-pdf/renderer'
import type { Style } from '@react-pdf/types'

/**
 * Společné kusy PDF poukazu: písma, barvy, vektorové ozdoby, slot na obrázek.
 *
 * Písma jsou statické TTF s plnou češtinou (`../fonty`, OFL). Na Vercelu se do
 * funkcí dostanou přes `outputFileTracingIncludes` v `next.config.js` —
 * `process.cwd()` je tam kořen projektu stejně jako lokálně.
 */

const KOREN = join(process.cwd(), 'src', 'lib', 'poukaz')
const FONTY = join(KOREN, 'fonty')

let registrovano = false
export function registrujPisma() {
  if (registrovano) return
  Font.register({
    family: 'Outfit',
    fonts: [
      { src: join(FONTY, 'outfit-600.ttf'), fontWeight: 600 },
      { src: join(FONTY, 'outfit-700.ttf'), fontWeight: 700 },
      { src: join(FONTY, 'outfit-800.ttf'), fontWeight: 800 },
    ],
  })
  Font.register({
    family: 'DM Sans',
    fonts: [
      { src: join(FONTY, 'dm-sans-400.ttf'), fontWeight: 400 },
      { src: join(FONTY, 'dm-sans-400-italic.ttf'), fontWeight: 400, fontStyle: 'italic' },
      { src: join(FONTY, 'dm-sans-500.ttf'), fontWeight: 500 },
      { src: join(FONTY, 'dm-sans-700.ttf'), fontWeight: 700 },
    ],
  })
  // Výchozí dělení slov v react-pdf je anglické („pří-městský“ by rozdělil
  // špatně). Česky radši nedělit vůbec — slova jsou krátká a sloupce široké.
  Font.registerHyphenationCallback((slovo) => [slovo])
  registrovano = true
}

/** Barvy Weeks (stejné jako tiskový one-pager a role na webu). */
export const B = {
  primary: '#4F46E5',
  primary700: '#4338CA',
  primary900: '#312E81',
  accent: '#06B6D4',
  accent700: '#0E7490',
  trust: '#10B981',
  cta: '#F59E0B',
  ink: '#1e2030',
  muted: '#5b5f73',
  line: '#e6e8f0',
  paper: '#ffffff',
  tint: '#f4f5fb',
  noc: '#0b1026',
  noc2: '#141a3d',
  neonRuzova: '#f472b6',
  neonZluta: '#fde047',
}

/** Logo jako buffer — řetězcovou cestu by react-pdf zkusil stáhnout přes fetch. */
export function logo(): Buffer {
  if (!logo_) logo_ = readFileSync(join(process.cwd(), 'public', 'images', 'weeks-logo.png'))
  return logo_
}
let logo_: Buffer | null = null

/**
 * Ilustrace poukazu (Lukáš, ChatGPT, prosinec 2026): `src/lib/poukaz/obrazky/`.
 * Vyměnit = nahradit soubor stejného jména (JPEG/PNG, react-pdf neumí WebP).
 * Zdroje v plném rozlišení jsou mimo repo v `weeks-poukazy/obrazky/`.
 * Když soubor chybí, šablona nakreslí vektorovou náhradu. Žádné fotky dětí.
 */
/**
 * Velikost písma jména obdarovaného. Jméno smí mít 60 znaků
 * (`MAX_JMENO`) a v plné velikosti by zabralo tři řádky a odsunulo obsah
 * do patičky. Běžné jméno se nemění, delší se zmenší.
 */
export function velikostJmena(jmeno: string, zaklad: number): number {
  const n = jmeno.length
  if (n <= 28) return zaklad
  if (n <= 42) return Math.round(zaklad * 0.78)
  return Math.round(zaklad * 0.62)
}

export type Ilustrace =
  // Celoroční edice
  | 'raketa'
  | 'darek-celorocni'
  | 'robot-celorocni'
  | 'vzor-celorocni'
  // Vánoční edice – nemazat, kreslí se z ní poukazy vydané v prosinci 2026
  | 'stromek'
  | 'darek'
  | 'robot'
  | 'vzor'

const cacheObrazku = new Map<string, Buffer | null>()
export function obrazek(nazev: Ilustrace): Buffer | null {
  if (cacheObrazku.has(nazev)) return cacheObrazku.get(nazev)!
  let data: Buffer | null = null
  for (const pripona of ['jpg', 'png']) {
    const cesta = join(KOREN, 'obrazky', `${nazev}.${pripona}`)
    if (existsSync(cesta)) {
      data = readFileSync(cesta)
      break
    }
  }
  cacheObrazku.set(nazev, data)
  return data
}

/**
 * Víceřádkový text bez znaku nového řádku: react-pdf pro „\n“ hledá glyf
 * v záložním Helveticu a vloží ho do PDF. Každý řádek je proto vlastní Text.
 */
export function Radky({ text, style }: { text: string; style: Style }) {
  return (
    <View>
      {text.split('\n').map((radek, i) => (
        <Text key={i} style={style}>
          {radek === '' ? ' ' : radek}
        </Text>
      ))}
    </View>
  )
}

/** Tečkový rastr — stejný motiv jako záhlaví one-pageru a mřížka webu. */
export function Rastr({
  sirka,
  vyska,
  krok = 14,
  barva = B.primary,
  pruhlednost = 0.09,
  r = 1.1,
}: {
  sirka: number
  vyska: number
  krok?: number
  barva?: string
  pruhlednost?: number
  r?: number
}) {
  const tecky: Array<[number, number]> = []
  for (let y = krok / 2; y < vyska; y += krok) {
    for (let x = krok / 2; x < sirka; x += krok) tecky.push([x, y])
  }
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, width: sirka, height: vyska }}>
    <Svg width={sirka} height={vyska}>
      <G fill={barva} fillOpacity={pruhlednost}>
        {tecky.map(([x, y], i) => (
          <Circle key={i} cx={x} cy={y} r={r} />
        ))}
      </G>
    </Svg>
    </View>
  )
}

/** Přechod indigo → tyrkys jako plocha (react-pdf neumí CSS gradient). */
export function Prechod({
  sirka,
  vyska,
  id,
  od = B.primary,
  do: doBarvy = B.accent,
  zaobleni = 0,
  smer = 'sikmo',
}: {
  sirka: number
  vyska: number
  id: string
  od?: string
  do?: string
  zaobleni?: number
  smer?: 'sikmo' | 'dolu'
}) {
  const [x2, y2] = smer === 'dolu' ? ['0', '1'] : ['1', '1']
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, width: sirka, height: vyska }}>
    <Svg width={sirka} height={vyska}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
          <Stop offset="0" stopColor={od} />
          <Stop offset="1" stopColor={doBarvy} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={sirka} height={vyska} rx={zaobleni} ry={zaobleni} fill={`url(#${id})`} />
    </Svg>
    </View>
  )
}

/**
 * Vektorová ilustrace „dílna“: plošný spoj s cestami, 3D tiskárna a dárková
 * mašle. Kreslí se, dokud v `obrazky/` není obrázek. Bílé tahy na přechodu.
 */
export function KresbaDilna({ sirka, vyska, barva = '#ffffff' }: { sirka: number; vyska: number; barva?: string }) {
  // Kreslí se v souřadnicích 200 × 160 a škáluje přes viewBox.
  return (
    <Svg width={sirka} height={vyska} viewBox="0 0 200 160">
      <G stroke={barva} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* cesty plošného spoje */}
        <Path d="M6 130 H40 L56 114 H92" strokeOpacity={0.55} />
        <Path d="M6 146 H64 L76 134 H120" strokeOpacity={0.4} />
        <Path d="M150 20 V44 L166 60 H196" strokeOpacity={0.45} />
        <Circle cx={92} cy={114} r={3.4} fill={barva} fillOpacity={0.9} />
        <Circle cx={120} cy={134} r={3.4} fill={barva} fillOpacity={0.7} />
        <Circle cx={150} cy={20} r={3.4} fill={barva} fillOpacity={0.8} />
        {/* 3D tiskárna: rám, portál, tryska, výtisk */}
        <Rect x={96} y={40} width={84} height={78} rx={6} strokeOpacity={0.95} />
        <Line x1={96} y1={58} x2={180} y2={58} strokeOpacity={0.6} />
        <Rect x={128} y={54} width={18} height={12} rx={2} fill={barva} fillOpacity={0.25} />
        <Path d="M137 66 L137 74" />
        <Path d="M118 108 H158" strokeWidth={3} />
        {/* výtisk: malá kostka */}
        <Path d="M128 104 L137 98 L146 104 L137 110 Z" fill={barva} fillOpacity={0.35} />
        <Path d="M128 104 V96 L137 90 L146 96 V104" />
        <Path d="M137 90 V98" strokeOpacity={0.7} />
        {/* dárek s mašlí */}
        <Rect x={22} y={62} width={56} height={48} rx={4} fill={barva} fillOpacity={0.14} />
        <Rect x={18} y={50} width={64} height={14} rx={3} fill={barva} fillOpacity={0.22} />
        <Line x1={50} y1={50} x2={50} y2={110} />
        <Path d="M50 50 C40 34 24 40 34 50" />
        <Path d="M50 50 C60 34 76 40 66 50" />
        {/* jiskry */}
        <Path d="M30 18 V30 M24 24 H36" strokeOpacity={0.8} />
        <Path d="M86 14 V22 M82 18 H90" strokeOpacity={0.6} />
        <Path d="M184 128 V138 M179 133 H189" strokeOpacity={0.7} />
      </G>
    </Svg>
  )
}

/** Fajfka do odrážek „co dítě čeká“. */
export function Fajfka({ barva = B.trust, velikost = 11 }: { barva?: string; velikost?: number }) {
  return (
    <Svg width={velikost} height={velikost} viewBox="0 0 12 12">
      <Circle cx={6} cy={6} r={6} fill={barva} />
      <Path d="M3.3 6.2 L5.2 8 L8.8 4.3" stroke="#ffffff" strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

/** Políčko k vepsání rukou: n linek. */
export function Linky({ pocet, rozestup = 22, barva = '#c7cbe0' }: { pocet: number; rozestup?: number; barva?: string }) {
  return (
    <View>
      {Array.from({ length: pocet }, (_, i) => (
        <View key={i} style={{ height: rozestup, borderBottomWidth: 0.9, borderBottomColor: barva, borderBottomStyle: 'solid' }} />
      ))}
    </View>
  )
}

/** Malý štítek nad údajem („TERMÍN“, „MÍSTO“). */
export function Stitek({ children, barva = B.muted }: { children: string; barva?: string }) {
  return (
    <Text style={{ fontFamily: 'DM Sans', fontWeight: 700, fontSize: 7.5, letterSpacing: 1.1, color: barva, textTransform: 'uppercase', marginBottom: 2 }}>
      {children}
    </Text>
  )
}
