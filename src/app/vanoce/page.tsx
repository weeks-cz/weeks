import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { BreadcrumbSchema } from '@/components/seo/StructuredData'
import { Faq } from '@/components/w2/Faq'
import { Ikona } from '@/components/w2/Ikona'
import { KontaktKarta } from '@/components/w2/KontaktKarta'
import { Mrizka } from '@/components/w2/Mrizka'
import { TaboryPodleMest } from '@/components/w2/TaboryPodleMest'
import { sazba } from '@/components/w2/text'
import { SITE } from '@/lib/site'
import { getTurnusy, isBookable } from '@/lib/turnusy'
import { DESIGNY, DESIGN_POPIS } from '@/lib/poukaz/typy'

/**
 * Vánoční landing: tábor jako dárek pod stromeček.
 *
 * Poukaz = zaplacená přihláška na konkrétní termín (žádné poukazy na částku).
 * Výpis je `TaboryPodleMest` v dárkovém režimu — stejné karty a stejné
 * hlídání obsazenosti jako `/tabory`, jen řádek termínu vede do přihlášky
 * s `darek=1`. Cílová stránka vánočního reelu.
 */

const pageTitle = 'Tábor jako dárek pod stromeček'
const pageDescription =
  'Darujte dítěti týden letního IT tábora. Vyberete termín, vyplníte přihlášku jako dárek a po zaplacení vám pošleme poukaz v PDF k vytištění.'
const pageUrl = `${SITE.url}/vanoce`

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
    images: [{ url: `${SITE.url}/opengraph-image`, width: 1200, height: 630, alt: pageTitle }],
  },
}

const DOTAZY = [
  {
    question: 'Co přesně daruji?',
    answer:
      'Zaplacené místo na konkrétním turnusu tábora (termín a místo si vyberete). Nejde o poukaz na částku, poukaz je potvrzení, že místo je rezervované a zaplacené.',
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
      'Ozvěte se nám, pokusíme se najít jiný termín, pokud je volné místo. Zrušení zdarma je možné do 30 dnů před začátkem tábora, potom podle obchodních podmínek.',
  },
  {
    question: 'Ztratil jsem e-mail s poukazem.',
    answer:
      'Na stránce weeks.cz/poukaz zadejte číslo objednávky a e-mail, kterým jste objednávali. Poukaz pošleme znovu na e-mail z objednávky.',
  },
]

export default function VanocePage() {
  const prodejne = getTurnusy().filter(isBookable)
  const ceny = [...new Set(prodejne.map((t) => t.priceKc).filter((c): c is number => c !== null))]
  const cena = ceny.length > 0 ? `${ceny.length > 1 ? 'od ' : ''}${Math.min(...ceny).toLocaleString('cs-CZ')} Kč` : null

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Domů', url: SITE.url },
          { name: 'Tábor jako dárek', url: pageUrl },
        ]}
      />
      <Header vToku />
      <main id="obsah" className="w2">
        {/* ── Záhlaví ──────────────────────────────────────────────────── */}
        <section className="zahlavi dark mrizka">
          <Mrizka />
          <div className="wrap vanoce-hero">
            <div>
              <nav className="drob" aria-label="Drobečková navigace">
                <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <span>Tábor jako dárek</span>
              </nav>
              <h1>{sazba('Dárek, na který se čeká celou zimu')}</h1>
              <p className="zahlavi-perex">
                {sazba(
                  'Darujte dítěti týden letního IT tábora. Vyberete termín, vyplníte přihlášku jako dárek a po zaplacení vám pošleme poukaz v PDF. Stačí ho vytisknout, zabalit a dát pod stromeček.'
                )}
              </p>
              <ul className="vyhody">
                <li>
                  <Ikona id="lide" />
                  <b>{sazba('9–15 let')}</b>
                  <span>i úplní začátečníci</span>
                </li>
                <li>
                  <Ikona id="kalendar" />
                  <b>Poukaz ihned</b>
                  <span>PDF hned po zaplacení</span>
                </li>
                {cena && (
                  <li>
                    <Ikona id="pribor" />
                    <b>{sazba(cena)}</b>
                    <span>týden včetně oběda</span>
                  </li>
                )}
              </ul>
              <div className="zahlavi-akce">
                <a className="btn btn-primary btn-lg" href="#tabory">
                  Vybrat tábor jako dárek <Ikona id="dolu" />
                </a>
              </div>
            </div>
            <figure className="vanoce-hero-obr">
              <Image
                src="/images/vanoce/robot.webp"
                alt="Ilustrace: robot v čepici Santy s dárkem, 3D tiskárna tiskne vánoční stromek"
                width={1400}
                height={933}
                sizes="(min-width: 900px) 540px, 100vw"
                priority
              />
            </figure>
          </div>
        </section>

        {/* ── Jak to funguje ───────────────────────────────────────────── */}
        <section className="sec sec-papir">
          <div className="wrap">
            <div className="sec-head">
              <h2>Jak to funguje</h2>
            </div>
            <ol className="vanoce-kroky">
              <li>
                <b>Vyberte tábor a termín</b>
                <span>{sazba('Praha nebo Karlovy Vary, 3D tisk, hry, AI nebo weby. Každý tábor je týden od pondělí do pátku.')}</span>
              </li>
              <li>
                <b>Vyplňte přihlášku jako dárek</b>
                <span>{sazba('Zaškrtnete „Kupuji jako dárek“, vyberete grafiku poukazu a připíšete jméno a věnování.')}</span>
              </li>
              <li>
                <b>Poukaz přijde e-mailem</b>
                <span>{sazba('Hned po zaplacení dostanete poukaz v PDF. Vytisknete, zabalíte, hotovo.')}</span>
              </li>
            </ol>
          </div>
        </section>

        {/* ── Ukázky poukazů ───────────────────────────────────────────── */}
        <section className="sec sec-tint">
          <div className="wrap">
            <div className="sec-head">
              <h2>Tři grafiky poukazu</h2>
              <p>{sazba('Vyberete si v přihlášce. Změnit ji můžete i po zaplacení.')}</p>
            </div>
            <div className="vanoce-grafiky">
              {DESIGNY.map((d) => {
                const p = DESIGN_POPIS[d]
                return (
                  <figure key={d}>
                    <div className="obr">
                      <Image src={p.nahled} alt={`Ukázka poukazu: ${p.nazev}`} width={d === 'skladaci' ? 720 : 509} height={d === 'skladaci' ? 509 : 720} sizes="(min-width: 760px) 340px, 90vw" />
                    </div>
                    <figcaption>
                      <b>{p.nazev}</b>
                      {sazba(p.popis)}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Tábory podle měst ────────────────────────────────────────── */}
        <section className="sec bez-linky" id="tabory">
          <div className="wrap">
            <div className="sec-head">
              <h2>Vyberte tábor</h2>
              <p>{sazba('U termínu klikněte na „Koupit jako dárek“. Obsazené termíny dárek nenabízí.')}</p>
            </div>
            <TaboryPodleMest darek />
          </div>
        </section>

        {/* ── Dotazy ───────────────────────────────────────────────────── */}
        <section className="sec sec-faq" id="faq">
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
