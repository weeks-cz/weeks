import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { OdkazUcebna } from '@/components/navody/OdkazUcebna'
import { sazbaNavodu } from '@/components/navody/Text'
import { BreadcrumbSchema } from '@/components/seo/StructuredData'
import { Ikona } from '@/components/w2/Ikona'
import { Mrizka } from '@/components/w2/Mrizka'
import { LEKCE, NAVODY } from '@/lib/navody'
import { SITE } from '@/lib/site'

const pageTitle = 'Návody: Arduino a programování pro děti'
const pageDescription =
  'Návody Weeks pro rodiče, učitele a děti: jak začít s Arduinem a projekty se zapojením a kódem, které si dítě nejdřív zkusí v online učebně.'
const pageUrl = `${SITE.url}/navody`
const obrazek = { url: `${SITE.url}/opengraph-image`, width: 1200, height: 630, alt: pageTitle }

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
    siteName: SITE.name,
    images: [obrazek],
  },
  twitter: { card: 'summary', title: pageTitle, description: pageDescription, images: [obrazek.url] },
}

export default function NavodyPage() {
  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Domů', url: SITE.url },
          { name: 'Návody', url: pageUrl },
        ]}
      />
      <Header vToku />
      <main id="obsah" className="w2">
        <section className="zahlavi dark mrizka">
          <Mrizka />
          <div className="wrap">
            <nav className="drob" aria-label="Drobečková navigace">
              <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <span>Návody</span>
            </nav>
            <h1>Návody</h1>
            <p className="zahlavi-perex">
              {sazbaNavodu('Arduino a programování pro děti: jak začít a co si postavit.')}
            </p>
          </div>
        </section>

        <section className="sec sec-papir bez-linky">
          <div className="wrap">
            <div className="karty navod-karty r-cyan">
              {NAVODY.map((n) => (
                <Link key={n.slug} className="karta navod-karta" href={`/navody/${n.slug}`}>
                  <Image
                    src={n.obrazek.src}
                    alt=""
                    width={n.obrazek.sirka}
                    height={n.obrazek.vyska}
                    sizes="(min-width: 760px) 540px, 100vw"
                  />
                  <div className="navod-karta-in">
                    <span className="pro-koho">{n.proKoho}</span>
                    <h2>{sazbaNavodu(n.nadpis)}</h2>
                    <p>{sazbaNavodu(n.perex)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="zaver amber vz vz-zaver">
          <div className="wrap">
            <div className="zaver-in">
              <h2>Zkusit to jde hned</h2>
              <p>
                {sazbaNavodu(
                  'První lekce v online učebně je zdarma a bez registrace. Dítě zapojí LED, napíše program a uvidí, jak se rozsvítí.'
                )}
              </p>
              <div className="navod-zaver-akce">
                <OdkazUcebna className="btn btn-dark btn-lg" adresa={LEKCE.prvni} navod="vypis">
                  Otevřít první lekci <Ikona id="sipka" />
                </OdkazUcebna>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
