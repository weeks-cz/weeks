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
import { KURZ, LEKCE, NAVODY } from '@/lib/navody'
import { SITE } from '@/lib/site'

const pageTitle = 'Návody: Arduino pro děti'
const pageDescription =
  'Jak s dítětem začít s Arduinem, co koupit a co si postupně postaví v sedmi lekcích online učebny. Zdarma a v prohlížeči.'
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
              {sazbaNavodu('Jak s dítětem začít s Arduinem a co si spolu s ním postupně postaví.')}
            </p>
          </div>
        </section>

        <section className="sec sec-papir bez-linky">
          <div className="wrap">
            <div className={`karty navod-karty r-cyan${NAVODY.length === 1 ? ' jedna' : ''}`}>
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
                    <span className="navod-karta-dal">
                      Přečíst návod <Ikona id="sipka" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="sec sec-tint">
          <div className="wrap dva">
            <div>
              <h2>Co si dítě postaví v učebně</h2>
              <p className="navod-kurz-text">
                {sazbaNavodu(
                  'Kurz s Arduinem má 7 lekcí. V každé dítě zapojí obvod, naprogramuje ho a hned vidí, co dělá. Všechno běží v prohlížeči, součástky k tomu nepotřebuje.'
                )}
              </p>
              <OdkazUcebna className="btn btn-outline" adresa={LEKCE.kurz} navod="vypis">
                Prohlédnout celý kurz <Ikona id="sipka" />
              </OdkazUcebna>
            </div>
            <ol className="navod-lekce">
              {KURZ.map((l, i) => (
                <li key={l.nazev}>
                  <span className="navod-lekce-c">{i + 1}</span>
                  <div>
                    <b>{l.nazev}</b>
                    <span>{sazbaNavodu(l.co)}</span>
                  </div>
                  <span className="navod-lekce-min">{sazbaNavodu(`${l.minut} minut`)}</span>
                </li>
              ))}
            </ol>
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
