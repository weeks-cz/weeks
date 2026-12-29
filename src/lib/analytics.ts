// Měření událostí pro GA4 a Facebook Pixel.
// GA4: přes `sendGAEvent` z @next/third-parties (oficiální cesta v Next.js).
// FB Pixel: přes `window.fbq`, které načítá komponenta MetaPixel.
//
// Názvy funkcí, událostí i parametrů zůstávají anglické schválně — jsou to
// klíče, na kterých závisí sestavy v GA4 a v Meta. Česky jsou komentáře.

import { sendGAEvent } from '@next/third-parties/google'
import { hasConsent } from '@/lib/consent'

type GaUdalost = ['event', string, Record<string, unknown>]
const cekaNaGa: GaUdalost[] = []
let casovac: ReturnType<typeof setInterval> | null = null

const gaPripravene = () => Array.isArray((window as unknown as { dataLayer?: unknown[] }).dataLayer)

/**
 * GA4 událost, která počká na načtení GA. Při přímém načtení stránky (odkaz
 * z e-mailu, obnovení) běží efekty formuláře dřív, než `GoogleAnalyticsGated`
 * založí `dataLayer`, a `sendGAEvent` by takovou událost tiše zahodil — první
 * krok přihlášky pak v trychtýři chyběl. Bez souhlasu se neposílá ani nečeká nic.
 */
function posliGA(...udalost: GaUdalost) {
  if (typeof window === 'undefined' || !hasConsent('analytics')) return
  if (gaPripravene() && cekaNaGa.length === 0) {
    sendGAEvent(...udalost)
    return
  }
  cekaNaGa.push(udalost)
  if (casovac) return
  let pokusu = 0
  casovac = setInterval(() => {
    pokusu += 1
    if (!gaPripravene() && pokusu < 40) return
    if (casovac) clearInterval(casovac)
    casovac = null
    // Když se GA nenačte ani do 10 s (blokátor), fronta se zahodí.
    const fronta = cekaNaGa.splice(0)
    if (gaPripravene()) for (const u of fronta) sendGAEvent(...u)
  }, 250)
}

function fbqEvent(
  eventName: string,
  params?: Record<string, string | number>,
  // Když je vyplněné, pošle fbq `{ eventID }` a Meta si tuhle událost
  // z prohlížeče spáruje s odpovídající serverovou událostí z Conversions API
  // (obě nesou stejné id), takže ji nezapočítá dvakrát.
  eventId?: string
) {
  if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
    if (eventId) {
      window.fbq('track', eventName, params, { eventID: eventId })
    } else {
      window.fbq('track', eventName, params)
    }
  }
}

// Klik na hlavní výzvu v heru úvodky. Popisek tlačítka je dynamický
// (`heroCtaText` v `HeroSection.tsx`) podle toho, jestli je co prodávat,
// takže se na něj v analytice nespoléhej — událost rozlišuje `source`.
export function trackViewTerms(source: string) {
  posliGA('event', 'view_terms', { source })
  fbqEvent('ViewContent', { content_name: 'camp_terms', content_category: source })
}

// Klik na výzvu v navigaci (`Header.tsx`). Popisek i cíl jsou dynamické,
// rozlišuje se jen plocha, ze které klik přišel.
export function trackNavCTA(source: 'desktop' | 'mobile') {
  posliGA('event', 'nav_cta_click', { source })
}

// Klik na „Přihlásit dítě“ na stránce termínu. `source` říká, odkud: hlavní
// tlačítko v nákupním boxu (`uvod`), lepicí lišta (`lista`), nebo závěrečná
// výzva (`zaver`). Spolu s `registration_step` z formuláře ukazuje, jestli
// stránka termínu do registrace posílá víc lidí. Jen GA — konverzí je až
// zaplacená registrace, ne klik.
export function trackTerminCta(params: {
  source: 'uvod' | 'lista' | 'zaver'
  termId: string
}) {
  posliGA('event', 'termin_cta_click', { source: params.source, term_id: params.termId })
}

// Mimosezónní kontakt: web zatím nic neprodává (žádný turnus není bookable),
// takže tohle je výchozí způsob sběru poptávky, ne výjimka pro jedno město.
// Jen GA — do Meta se to jako Lead neposílá, žádná kampaň na to teď necílí
// a falešná hodnota konverze by zbytečně zašuměla optimalizaci.
export function trackSeasonInterest(params: {
  locationId: string
  season: string
  source: string
}) {
  posliGA('event', 'season_interest_submit', {
    location_id: params.locationId,
    season: params.season,
    source: params.source,
  })
}

// Firemní poptávka odeslaná z /firmy. Rozměr nese id nabídky, ne její nadpis —
// ať analytika nezávisí na textaci, kterou tým může kdykoliv přepsat. Jen GA,
// stejně jako u `trackSeasonInterest` výš — na firemní poptávky necílí žádná
// kampaň a falešná hodnota konverze by zašuměla optimalizaci.
export function trackFirmyPoptavka(params: { typ: string }) {
  posliGA('event', 'firmy_poptavka_submit', {
    event_category: 'firmy',
    typ: params.typ,
  })
}

// Odeslaná poptávka oslavy. Bez konverzní hodnoty — ceník oslav neexistuje,
// takže není co poslat, a vymyšlené číslo by znehodnotilo všechna ostatní
// měření. Stejné rozhodnutí jako u `trackFirmyPoptavka`. Bez parametrů:
// oslavy nemají varianty, které by šlo rozlišit.
export function trackOslavaPoptavka() {
  posliGA('event', 'oslava_poptavka_submit', {
    event_category: 'oslavy',
  })
}

// Načtení QR kódu: spustí se, když návštěvník přijde přes přesměrování
// /go/[slug] (utm_medium=qr).
export function trackQRScan(params: {
  source: string   // utm_source (např. 'plakat')
  campaign: string // utm_campaign (např. 'jaro2026')
  content: string  // utm_content (např. 'skola1', 'ddm')
}) {
  posliGA('event', 'qr_scan', {
    qr_source: params.source,
    qr_campaign: params.campaign,
    qr_content: params.content,
  })
  fbqEvent('ViewContent', {
    content_name: `qr_${params.content}`,
    content_category: 'qr_scan',
  })
}

// Klik na odkaz Učebna v navigaci — měří, jak často se návštěvník dostane
// z weeks.cz na výukovou platformu pro IoT. Čeká se nízké číslo (účastníci
// tábora a lektoři); vysoké by znamenalo, že je odkaz vysázený příliš nápadně
// a odvádí běžné návštěvníky z trychtýře pryč. `navod` je opak: návody
// (`/navody`) do učebny vést mají, `navod` říká, ze kterého klik přišel.
export function trackUcebnaClick(source: 'desktop' | 'mobile' | 'navod', navod?: string) {
  posliGA('event', 'ucebna_click', navod ? { source, navod } : { source })
}

// ── Vlastní registrace → platba ─────────────────────────────────────────────
// Kroky měří odpad mezi odesláním formuláře, zahájením platby a jejím
// dokončením. Trychtýř je dnes jediný pro celý web — registrace přes DDM
// skončila, sem míří všechna města.

// Krok 0: postup vícekrokovým registračním formulářem (1 = otevřen … 5 =
// shrnutí). Porovnání počtů registration_step[1..5] proti registration_submit
// ukáže, ve kterém kroku lidé odpadají, místo aby se to odhadovalo.
export function trackRegistrationStep(params: {
  step: number
  locationId: string
  program: string
  termId: string
}) {
  posliGA('event', 'registration_step', {
    step: params.step,
    location_id: params.locationId,
    program: params.program,
    term_id: params.termId,
  })
}

// Krok 1: v databázi vznikl záznam registrace (formulář úspěšně odeslán)
export function trackRegistrationSubmit(params: {
  locationId: string
  program: string
  termId: string
  value: number
  // Id registrace — podle něj se tahle událost spáruje se serverovou
  // InitiateCheckout (/api/register), aby se nezapočítala dvakrát.
  registrationId?: string
  /** Kupuje se jako dárek (dárkový poukaz). Jen GA4 rozměr, Meta beze změny. */
  darek?: boolean
}) {
  posliGA('event', 'registration_submit', {
    location_id: params.locationId,
    program: params.program,
    term_id: params.termId,
    value: params.value,
    currency: 'CZK',
    darek: params.darek ? 'ano' : 'ne',
  })
  fbqEvent(
    'InitiateCheckout',
    {
      // Samé `term_id`, stejně jako u Purchase níž a stejně jako serverová
      // strana (/api/register). Předsazené `program` bylo id tématu
      // (`turnus.taborIds[0]`) — hodnota, kterou už nic dalšího nepovažuje za
      // důvěryhodnou, a rozcházela se se serverem, který pod stejným
      // `event_id` poslá svou verzi. GA4 výš `program` dostává dál zvlášť.
      content_name: params.termId,
      value: params.value,
      currency: 'CZK',
    },
    params.registrationId
  )
}

// Krok 2: návštěvník se dostal až na platební bránu Comgate
export function trackPaymentInitiated(registrationId: string) {
  posliGA('event', 'payment_initiated', { registration_id: registrationId })
  fbqEvent('AddPaymentInfo')
}

// Krok 3: platba potvrzena (jednou, když potvrzovací stránka uvidí 'paid')
// Rozměr nese stabilní `term_id` turnusu, ne zobrazovaný název — schválně, aby analytika nezávisela na textaci.
export function trackPaymentCompleted(params: {
  registrationId: string
  termId: string
  value: number
}) {
  posliGA('event', 'payment_completed', {
    registration_id: params.registrationId,
    program: params.termId,
    value: params.value,
    currency: 'CZK',
  })
  fbqEvent(
    'Purchase',
    {
      content_name: params.termId,
      value: params.value,
      currency: 'CZK',
    },
    // Páruje se se serverovou událostí Purchase (callback z Comgate), která
    // jako event_id používá stejné id registrace — Meta ji tak nezapočítá
    // dvakrát.
    params.registrationId
  )
}

export function trackShopViewProduct(productSlug: string, productName: string) {
  posliGA('event', 'shop_view_product', {
    product_slug: productSlug,
    product_name: productName,
  })
  fbqEvent('ViewContent', {
    content_name: productName,
    content_category: 'iot_kit',
  })
}

export function trackShopAddToCart(productSlug: string, productName: string) {
  posliGA('event', 'shop_add_to_cart', {
    product_slug: productSlug,
    product_name: productName,
  })
  fbqEvent('AddToCart', {
    content_name: productName,
    content_category: 'iot_kit',
  })
}

export function trackShopInquirySubmit(productCount: number, estimatedValue: number) {
  posliGA('event', 'shop_inquiry_submit', {
    product_count: productCount,
    estimated_value: estimatedValue,
  })
  fbqEvent('Lead', {
    content_name: 'shop_inquiry',
    value: estimatedValue,
    currency: 'CZK',
  })
}

// ── Dárkový poukaz — jen GA4, žádné nové Meta události ──────────

/** Přepnutí „Kupuji jako dárek“ v přihlášce. `zdroj`: odkud přišel (?darek=1 / ručně). */
export function trackDarekPrepnut(params: { zapnuto: boolean; termId: string; zdroj: 'odkaz' | 'formular' }) {
  posliGA('event', 'darek_prepnut', { zapnuto: params.zapnuto ? 'ano' : 'ne', term_id: params.termId, zdroj: params.zdroj })
}

/** Výběr grafiky poukazu (ve formuláři nebo na stránce poukazu). */
export function trackDarekDesign(params: { design: string; misto: 'formular' | 'poukaz' }) {
  posliGA('event', 'darek_design', params)
}

/** Stažení PDF poukazu. */
export function trackPoukazStazen(params: { zdroj: 'poukaz' | 'potvrzeni' }) {
  posliGA('event', 'poukaz_stazen', params)
}

export function trackPoukazUpraven() {
  posliGA('event', 'poukaz_upraven', {})
}

export function trackPoukazZnovu() {
  posliGA('event', 'poukaz_znovu_odeslan', {})
}

/** Klik na „Koupit jako dárek“ (stránka termínu, /darek). */
export function trackDarekCta(params: { zdroj: 'termin' | 'darek'; termId: string }) {
  posliGA('event', 'darek_cta', { zdroj: params.zdroj, term_id: params.termId })
}
