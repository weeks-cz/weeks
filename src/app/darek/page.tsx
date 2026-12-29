import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { BreadcrumbSchema } from '@/components/seo/StructuredData'
import { Faq } from '@/components/w2/Faq'
import { Ikona } from '@/components/w2/Ikona'
import { KontaktKarta } from '@/components/w2/KontaktKarta'
import { Outfit, DM_Sans } from 'next/font/google'
import { DarkoveTabory } from '@/components/darek/DarkoveTabory'
import { sazba } from '@/components/w2/text'
import { SITE } from '@/lib/site'
import { getTurnusy, isBookable } from '@/lib/turnusy'
import { zalohaDostupna } from '@/lib/zaloha'
import { DESIGNY, DESIGN_POPIS, VYCHOZI_DESIGN } from '@/lib/poukaz/typy'

/**
 * Tábor jako dárek – celoroční stránka (narozeniny, svátek, vysvědčení, jen tak).
 * V prosinci 2026 byla vánoční na `/vanoce`, odkud teď vede trvalé přesměrování.
 *
 * Poukaz = zaplacená přihláška na konkrétní termín (žádné poukazy na částku).
 *
 * Pořadí sekcí určil Lukáš 2026-12-04: hero → výběr termínu → jak to funguje
 * → grafiky poukazu → dotazy. Stránka nemá vypadat jako výpis táborů: má
 * vlastní písma poukazu (Outfit + DM Sans), tmavý indigový hero s výtiskem
 * poukazu převázaným stuhou a kompaktní dárkové karty (`DarkoveTabory`).
 * Styly jsou v bloku „/darek“ na konci `redesign.css`, třídy začínají `v-`.
 */

const outfit = Outfit({ subsets: ['latin', 'latin-ext'], weight: ['600', '700', '800'], variable: '--font-outfit', display: 'swap' })
const dmSans = DM_Sans({ subsets: ['latin', 'latin-ext'], weight: ['400', '500', '700'], variable: '--font-dmsans', display: 'swap' })

/** Denně znovu: věta „stačí i záloha“ platí jen do termínu doplatku. */
export const revalidate = 86400

const pageTitle = 'Tábor jako dárek pro děti 9–15 let'
const pageDescription =
  'Týden letního IT tábora k narozeninám, svátku, za vysvědčení nebo jen tak. Vyberete termín, zaplatíte a poukaz v PDF vám hned přijde e-mailem.'
const pageUrl = `${SITE.url}/darek`
/** Vlastní náhled pro sdílení (`opengraph-image.tsx` vedle). */
const ogObrazek = `${pageUrl}/opengraph-image`

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: pageUrl },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: pageUrl,
    type: 'website',
    locale: 'cs_CZ',
    siteName: 'Weeks',
    images: [{ url: ogObrazek, width: 1200, height: 630, alt: pageTitle }],
  },
  // Bez vlastního bloku by karta na X zdědila titulek a obrázek celého webu.
  twitter: { card: 'summary_large_image', title: pageTitle, description: pageDescription, images: [ogObrazek] },
}

const DOTAZY = [
  {
    question: 'Co přesně daruji?',
    answer:
      'Zaplacené místo na konkrétním turnusu tábora (termín a místo si vyberete). Nejde o poukaz na částku, poukaz je potvrzení, že místo je rezervované a zaplacené. Pravidla dárkového poukazu shrnují obchodní podmínky v čl. 19.4.',
  },
  {
    question: 'Kdy a jak poukaz dostanu?',
    answer:
      'Hned po zaplacení vám přijde e-mail s potvrzením a dárkovým poukazem v PDF v příloze. Vytisknete ho doma na běžné A4. Grafiku, jméno obdarovaného a věnování můžete později změnit přes odkaz v e-mailu a poukaz stáhnout znovu.',
  },
  {
    question: 'Je na poukazu cena?',
    answer: 'Není. Na poukazu je tábor, termín, místo, jméno obdarovaného a vaše věnování.',
  },
  {
    question: 'Jaké údaje o dítěti potřebujete?',
    answer:
      'Přihláška je stejná jako běžná: jméno a datum narození dítěte (kvůli rezervaci místa a věku), zdravotní pojišťovna a způsob vyzvedávání. Pokud něco nevíte jistě, vyplňte, co znáte, a změny nám před táborem napište na info@weeks.cz.',
  },
  {
    question: 'Kupuji dárek pro vnouče nebo kamaráda. Na koho se přihláška vede?',
    answer:
      'Na vás jako objednatele. Na váš e-mail pošleme poukaz, fakturu a před táborem nástupní list. Pokud chcete, aby informace chodily rodičům dítěte, napište nám a údaje převedeme.',
  },
  {
    question: 'Co když termín dítěti nebude vyhovovat?',
    answer:
      'Ozvěte se nám, pokusíme se najít jiný termín, pokud je volné místo. Zrušení zdarma je možné do 30 dnů před začátkem tábora, potom podle storno podmínek v čl. 22 obchodních podmínek.',
  },
  {
    question: 'Ztratil jsem e-mail s poukazem.',
    answer:
      'Na stránce weeks.cz/poukaz zadejte číslo objednávky a e-mail, kterým jste objednávali. Poukaz pošleme znovu na e-mail z objednávky.',
  },
]

export default function DarekPage() {
  const prodejne = getTurnusy().filter(isBookable)
  const ceny = [...new Set(prodejne.map((t) => t.priceKc).filter((c): c is number => c !== null))]
  const cena = ceny.length > 0 ? `${ceny.length > 1 ? 'od ' : ''}${Math.min(...ceny).toLocaleString('cs-CZ')} Kč` : null
  // „Stačí i záloha“ jen tehdy, když ji mají všechny prodejné termíny a dá se ještě zaplatit.
  const dnes = new Date().toISOString().slice(0, 10)
  const zalohy = [...new Set(prodejne.map((t) => (t.zaloha && zalohaDostupna(t, dnes) ? t.zaloha.castkaKc : null)))]
  const zaloha = zalohy.length === 1 && zalohy[0] !== null ? `${zalohy[0].toLocaleString('cs-CZ')} Kč` : null

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Domů', url: SITE.url },
          { name: 'Tábor jako dárek', url: pageUrl },
        ]}
      />
      <Header vToku />
      <main id="obsah" className={`w2 darek ${outfit.variable} ${dmSans.variable}`}>
        {/* ── Hero: robot s dárkem, poukaz převázaný stuhou ────────────── */}
        <section className="v-hero">
          <div className="v-rastr" aria-hidden="true" />
          <div className="wrap v-hero-in">
            <div className="v-hero-text">
              <nav className="drob" aria-label="Drobečková navigace">
                <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <span>Tábor jako dárek</span>
              </nav>
              <h1>{sazba('Tábor jako dárek')}</h1>
              <p className="v-perex">
                {sazba(
                  'K narozeninám, svátku, za vysvědčení nebo jen tak: darujte dítěti od 9 do 15 let týden letního IT tábora v Praze nebo Karlových Varech. Vyberete termín, zaplatíte a poukaz v PDF vám hned přijde e-mailem.'
                )}
              </p>
              <div className="v-akce">
                <a className="btn btn-primary btn-lg" href="#terminy">
                  Vybrat termín <Ikona id="dolu" />
                </a>
                <a className="v-odkaz" href="#jak">
                  Jak to funguje
                </a>
              </div>
              <ul className="v-fakta">
                <li>
                  <Ikona id="lide" /> {sazba('I pro úplné začátečníky')}
                </li>
                <li>
                  <Ikona id="mail" />{' '}
                  {sazba(zaloha ? `Poukaz hned po zaplacení, stačí i záloha ${zaloha}` : 'Poukaz hned po zaplacení')}
                </li>
                <li>
                  <Ikona id="ok" /> Na poukazu není cena
                </li>
              </ul>
            </div>
            <figure className="v-hero-obr">
              <div className="v-hero-scena">
                <Image
                  src="/images/darek/robot.webp"
                  alt="Ilustrace: robot drží dárek s mašlí, vedle 3D tiskárna tiskne raketu a stojí notebook s kódem z bloků"
                  width={1400}
                  height={933}
                  sizes="(min-width: 900px) 520px, 92vw"
                  priority
                />
              </div>
              <div className="v-hero-poukaz">
                <Image
                  src={DESIGN_POPIS[VYCHOZI_DESIGN].nahled}
                  alt="Ukázka vytištěného dárkového poukazu"
                  width={509}
                  height={720}
                  sizes="(min-width: 900px) 200px, 34vw"
                  priority
                />
              </div>
            </figure>
          </div>
          <svg className="v-vlna" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 80 C 480 10 960 10 1440 80 Z" />
          </svg>
        </section>

        {/* ── Výběr termínu (hned pod herem) ───────────────────────────── */}
        <section className="v-sec v-led v-vzor" id="terminy">
          <div className="wrap">
            <div className="v-sec-head">
              <h2>Vyberte tábor a termín</h2>
              <p>
                {sazba(
                  `Kliknutím na „Koupit jako dárek“ přejdete do přihlášky, dárek v ní už bude zaškrtnutý.${cena ? ` Týden stojí ${cena} včetně obědů.` : ''}${zaloha ? ` Poukaz pošleme už po zaplacení zálohy ${zaloha}.` : ''}`
                )}
              </p>
            </div>
            <DarkoveTabory />
          </div>
        </section>

        {/* ── Jak to funguje ───────────────────────────────────────────── */}
        <section className="v-sec v-bila" id="jak">
          <div className="wrap">
            <div className="v-sec-head">
              <h2>Jak to funguje</h2>
            </div>
            <ol className="v-kroky">
              <li>
                <div className="v-krok-obr">
                  <Image src="/images/darek/darek.webp" alt="" width={692} height={800} sizes="160px" />
                </div>
                <h3>Vyberete tábor a termín</h3>
                <p>{sazba('Praha nebo Karlovy Vary, vždy od pondělí do pátku. U termínu kliknete na „Koupit jako dárek“.')}</p>
              </li>
              <li>
                <div className="v-krok-obr v-krok-listy" aria-hidden="true">
                  {(['hravy', 'skladaci', 'klasik'] as const).map((d) => (
                    <Image
                      key={d}
                      src={DESIGN_POPIS[d].nahled}
                      alt=""
                      width={d === 'skladaci' ? 720 : 509}
                      height={d === 'skladaci' ? 509 : 720}
                      sizes="120px"
                    />
                  ))}
                </div>
                <h3>Zvolíte grafiku poukazu</h3>
                <p>{sazba('V přihlášce vyberete jednu ze tří grafik a připíšete jméno a věnování. Změnit je můžete i po zaplacení.')}</p>
              </li>
              <li>
                <div className="v-krok-obr">
                  <Image src="/images/darek/raketa.webp" alt="" width={900} height={852} sizes="160px" />
                </div>
                <h3>Vytisknete a předáte</h3>
                <p>{sazba('Po zaplacení vám poukaz přijde e-mailem v PDF. Vytisknete ho doma na běžný papír A4.')}</p>
              </li>
            </ol>
          </div>
        </section>

        {/* ── Grafiky poukazu ──────────────────────────────────────────── */}
        <section className="v-sec v-led" id="grafiky">
          <div className="wrap">
            <div className="v-sec-head">
              <h2>Tři grafiky poukazu</h2>
              <p>{sazba('Na každé je tábor, termín, místo, jméno obdarovaného a vaše věnování. Cena na poukazu není.')}</p>
            </div>
            <div className="v-grafiky">
              {DESIGNY.map((d) => {
                const p = DESIGN_POPIS[d]
                return (
                  <figure key={d} className={`v-grafika v-grafika-${d}`}>
                    <div className="v-list">
                      <Image
                        src={p.nahled}
                        alt={`Ukázka poukazu: ${p.nazev}`}
                        width={d === 'skladaci' ? 720 : 509}
                        height={d === 'skladaci' ? 509 : 720}
                        sizes="(min-width: 900px) 340px, 80vw"
                      />
                    </div>
                    <figcaption>
                      <b>{p.nazev}</b>
                      <span>{sazba(p.popis)}</span>
                      <a className="v-odkaz" href={`/api/poukaz/nahled/${d}`} target="_blank" rel="noopener">
                        Ukázka v PDF
                      </a>
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Dotazy ───────────────────────────────────────────────────── */}
        <section className="sec sec-faq v-faq" id="faq">
          <div className="wrap bok">
            <div className="sec-head">
              <h2>Dotazy k dárku</h2>
              <p>
                {sazba('Ztratili jste e-mail s poukazem?')} <Link className="link" href="/poukaz">Pošleme ho znovu</Link>.
              </p>
            </div>
            <Faq dotazy={DOTAZY} />
            <div className="faq-kontakt">
              <KontaktKarta />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
