import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Mrizka } from '@/components/w2/Mrizka'
import { SKRIPT_ODKAZU } from '@/lib/rozepsana/prohlizec'

/** Obal stránek, na které vedou odkazy z e-mailu k rozepsané přihlášce. */
export function StrankaOdkazu({ nadpis, children }: { nadpis: string; children: React.ReactNode }) {
  return (
    <>
      {/* Musí běžet před měřením, viz SKRIPT_ODKAZU. */}
      <script dangerouslySetInnerHTML={{ __html: SKRIPT_ODKAZU }} />
      <Header vToku />
      <main id="obsah" className="w2">
        <section className="zahlavi zahlavi-kratke dark mrizka">
          <Mrizka />
          <div className="wrap">
            <div className="zahlavi-uzke">
              <nav className="drob" aria-label="Drobečková navigace">
                <Link href="/">Domů</Link> <span aria-hidden="true">/</span> <Link href="/tabory">Tábory</Link>{' '}
                <span aria-hidden="true">/</span> <span>Rozepsaná přihláška</span>
              </nav>
              <h1>{nadpis}</h1>
            </div>
          </div>
        </section>
        <section className="sec sec-papir bez-linky">
          <div className="wrap">
            <div className="formular stred">{children}</div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
