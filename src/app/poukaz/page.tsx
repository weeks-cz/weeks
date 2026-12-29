import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Mrizka } from '@/components/w2/Mrizka'
import { sazba } from '@/components/w2/text'
import { ZnovuFormular } from './ZnovuFormular'

/**
 * „Ztratil jsem e-mail s poukazem.“ Číslo objednávky + e-mail → poukaz znovu
 * na e-mail z objednávky. Nic se tu nezobrazuje přímo (bezpečnost).
 */

export const metadata: Metadata = {
  title: 'Poslat dárkový poukaz znovu',
  description: 'Ztratili jste e-mail s dárkovým poukazem Weeks? Pošleme ho znovu na e-mail z objednávky.',
  // Bez vlastní adresy by stránka zdědila canonical úvodní stránky.
  alternates: { canonical: 'https://weeks.cz/poukaz' },
  robots: { index: false, follow: true },
}

export default function PoukazZnovuPage() {
  return (
    <>
      <Header vToku />
      <main id="obsah" className="w2">
        <section className="zahlavi zahlavi-kratke dark mrizka">
          <Mrizka />
          <div className="wrap">
            <div className="zahlavi-uzke">
              <nav className="drob" aria-label="Drobečková navigace">
                <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <Link href="/darek">Tábor jako dárek</Link>{' '}
                <span aria-hidden="true">/</span> <span>Poukaz znovu</span>
              </nav>
              <h1>Ztratili jste e-mail s poukazem?</h1>
              <p className="zahlavi-perex">
                {sazba('Zadejte číslo objednávky a e-mail, kterým jste objednávali. Poukaz pošleme znovu na e-mail z objednávky.')}
              </p>
            </div>
          </div>
        </section>
        <section className="sec sec-papir bez-linky">
          <div className="wrap">
            <ZnovuFormular />
            <p className="pole-pozn" style={{ textAlign: 'center', marginTop: 16 }}>
              {sazba('Číslo objednávky začíná „W-“ a najdete ho v e-mailu „Máme vaši registraci“, na stránce po zaplacení i na poukazu. Nevíte si rady? Napište na info@weeks.cz.')}
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
