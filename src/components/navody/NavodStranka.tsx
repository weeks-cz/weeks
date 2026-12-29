import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { ArticleSchema, BreadcrumbSchema } from '@/components/seo/StructuredData'
import { Ikona } from '@/components/w2/Ikona'
import { Mrizka } from '@/components/w2/Mrizka'
import { PravniObsah } from '@/components/w2/PravniObsah'
import { datumCesky } from '@/components/turnusy/turnus-labels'
import { getNavod, navodUrl } from '@/lib/navody'
import { SITE } from '@/lib/site'
import { OdkazUcebna } from './OdkazUcebna'
import { Text, sazbaNavodu } from './Text'

export function navodMetadata(slug: string): Metadata {
  const n = getNavod(slug)
  const obrazek = `${SITE.url}${n.obrazek.src}`
  return {
    title: n.titulek,
    description: n.popis,
    alternates: { canonical: navodUrl(slug) },
    openGraph: {
      title: n.titulek,
      description: n.popis,
      url: navodUrl(slug),
      type: 'article',
      publishedTime: n.vydano,
      modifiedTime: n.upraveno,
      locale: 'cs_CZ',
      siteName: SITE.name,
      images: [{ url: obrazek, width: n.obrazek.sirka, height: n.obrazek.vyska, alt: n.obrazek.alt }],
    },
    twitter: { card: 'summary_large_image', title: n.titulek, description: n.popis, images: [obrazek] },
  }
}

export interface Oddil {
  id: string
  nazev: string
  obsah: ReactNode
}

/**
 * Společná stránka návodu: záhlaví, obsah vedle textu, oddíly, zdroje
 * a závěr, který vede do učebny a na tábor. Obsah se skládá z `oddily`,
 * takže se nemůže rozejít s nadpisy v textu.
 */
export function NavodStranka({
  slug,
  oddily,
  zdroje,
  lekce,
  zaver,
}: {
  slug: string
  oddily: Oddil[]
  zdroje: Array<{ nazev: string; url: string; kCemu: string }>
  /** Lekce, na kterou vede hlavní tlačítko. */
  lekce: { adresa: string; tlacitko: string }
  zaver: { nadpis: string; text: string }
}) {
  const n = getNavod(slug)
  const vse: Oddil[] = [
    ...oddily,
    {
      id: 'zdroje',
      nazev: 'Zdroje',
      obsah: (
        <ul>
          {zdroje.map((z) => (
            <li key={z.url}>
              <a href={z.url}>{z.nazev}</a>
              {sazbaNavodu(` – ${z.kCemu}`)}
            </li>
          ))}
        </ul>
      ),
    },
  ]

  return (
    <>
      <BreadcrumbSchema
        items={[
          { name: 'Domů', url: SITE.url },
          { name: 'Návody', url: `${SITE.url}/navody` },
          { name: n.nadpis, url: navodUrl(slug) },
        ]}
      />
      <ArticleSchema navod={n} />
      <Header vToku />
      <main id="obsah" className="w2">
        <section className="zahlavi dark mrizka">
          <Mrizka />
          <div className="wrap zahlavi-dva">
            <div>
              <nav className="drob" aria-label="Drobečková navigace">
                <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <Link href="/navody">Návody</Link>
              </nav>
              <h1>{sazbaNavodu(n.nadpis)}</h1>
              <p className="zahlavi-perex">{sazbaNavodu(n.perex)}</p>
              <div className="zahlavi-akce">
                <OdkazUcebna className="btn btn-primary btn-lg" adresa={lekce.adresa} navod={slug}>
                  {lekce.tlacitko} <Ikona id="sipka" />
                </OdkazUcebna>
              </div>
              <p className="navod-udaje">
                {sazbaNavodu(`${n.proKoho} · ${SITE.legalName} · aktualizováno ${datumCesky(n.upraveno)}`)}
              </p>
            </div>
            <figure className="navod-hero">
              <Image
                src={n.obrazek.src}
                alt={n.obrazek.alt}
                width={n.obrazek.sirka}
                height={n.obrazek.vyska}
                sizes="(min-width: 900px) 520px, 100vw"
                priority
              />
            </figure>
          </div>
        </section>

        <section className="sec sec-papir bez-linky">
          <div className="wrap pravni-rozvrh">
            <PravniObsah polozky={vse.map(({ id, nazev }) => ({ id, nazev }))} />
            <article className="pravni navod">
              {vse.map((o) => (
                <section key={o.id} id={o.id}>
                  <h2>{sazbaNavodu(o.nazev)}</h2>
                  {o.obsah}
                </section>
              ))}
            </article>
          </div>
        </section>

        <section className="zaver amber vz vz-zaver">
          <div className="wrap">
            <div className="zaver-in">
              <h2>{sazbaNavodu(zaver.nadpis)}</h2>
              <p>
                <Text>{zaver.text}</Text>
              </p>
              <div className="navod-zaver-akce">
                <OdkazUcebna className="btn btn-dark btn-lg" adresa={lekce.adresa} navod={slug}>
                  {lekce.tlacitko} <Ikona id="sipka" />
                </OdkazUcebna>
                <Link className="btn btn-outline btn-lg" href="/tabory/3d-tisk-a-elektronika">
                  Tábor 3D tisku a elektroniky
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

/** Obrázek v textu s popiskem. */
export function Obrazek({ src, alt, sirka, vyska, popisek }: { src: string; alt: string; sirka: number; vyska: number; popisek: string }) {
  return (
    <figure className="navod-obr">
      <Image src={src} alt={alt} width={sirka} height={vyska} sizes="(min-width: 1000px) 680px, 100vw" />
      <figcaption>{sazbaNavodu(popisek)}</figcaption>
    </figure>
  )
}
