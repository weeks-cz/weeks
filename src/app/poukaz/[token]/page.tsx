import type { Metadata } from 'next'
import Link from 'next/link'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { Mrizka } from '@/components/w2/Mrizka'
import { sazba } from '@/components/w2/text'
import { createServerClient } from '@/lib/supabase'
import { reportError } from '@/lib/observability'
import { edicePodleTokenu, jeToken } from '@/lib/poukaz/token'
import { poukazPodleTokenu } from '@/lib/poukaz/db'
import { poukazPlati, procNeplati } from '@/lib/poukaz/platnost'
import { sestavPoukazData } from '@/lib/poukaz/data'
import { UpravaPoukazu } from './UpravaPoukazu'

/**
 * Stránka dárkového poukazu — odkaz z potvrzovacího e-mailu. Token v adrese je
 * jediné oprávnění; stránka ukáže jen to, co je na poukazu (žádné údaje rodiče
 * ani dítěte). Nikdy do indexu, adresa neodchází v Refereru.
 */

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Dárkový poukaz',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default async function PoukazPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  let nalez: Awaited<ReturnType<typeof poukazPodleTokenu>> = null
  let chyba = false
  if (jeToken(token)) {
    try {
      nalez = await poukazPodleTokenu(createServerClient(), token)
    } catch (e) {
      reportError(e, { route: 'poukaz/[token] page', reason: 'load' })
      chyba = true
    }
  }

  if (!nalez || !poukazPlati(nalez.reg)) {
    const text = chyba
      ? 'Poukaz se teď nepodařilo načíst. Zkuste to prosím za chvíli znovu.'
      : nalez
        ? procNeplati(nalez.reg)
        : 'Poukaz jsme nenašli. Zkontrolujte prosím odkaz z e-mailu, nebo si ho nechte poslat znovu.'
    return (
      <>
        <Header vToku />
        <main id="obsah" className="w2">
          <section className="zahlavi zahlavi-kratke dark mrizka">
            <Mrizka />
            <div className="wrap">
              <div className="zahlavi-uzke">
                <h1>Dárkový poukaz</h1>
                <p className="zahlavi-perex">{sazba(text)}</p>
                <div className="zahlavi-akce">
                  <Link href="/poukaz" className="btn btn-primary btn-lg">
                    Poslat poukaz znovu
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

  const { poukaz, reg } = nalez
  const edice = edicePodleTokenu(token)
  const d = sestavPoukazData({
    termId: reg.term_id,
    cislo: poukaz.cislo,
    design: poukaz.design,
    edice,
    recipientName: null,
    dedication: null,
  })

  return (
    <>
      <Header vToku />
      <main id="obsah" className="w2">
        <section className="zahlavi zahlavi-kratke dark mrizka">
          <Mrizka />
          <div className="wrap">
            <div className="zahlavi-uzke">
              <h1>Dárkový poukaz</h1>
              <p className="zahlavi-perex">
                {sazba('Změňte grafiku, jméno nebo věnování a stáhněte si poukaz znovu. Změny se uloží jen do poukazu, přihláška zůstává beze změny.')}
              </p>
            </div>
          </div>
        </section>

        <section className="sec sec-papir bez-linky">
          <div className="wrap poukaz-stranka">
            <UpravaPoukazu
              token={token}
              edice={edice}
              termId={reg.term_id}
              vychozi={{
                design: poukaz.design,
                recipient_name: poukaz.recipient_name ?? '',
                dedication: poukaz.dedication ?? '',
              }}
            />
            <dl className="poukaz-udaje">
              <div>
                <dt>Tábor</dt>
                <dd>{d.taborNazev}</dd>
              </div>
              <div>
                <dt>Termín</dt>
                <dd>{d.termin}</dd>
              </div>
              <div>
                <dt>Místo</dt>
                <dd>{d.misto}</dd>
              </div>
              <div>
                <dt>Číslo objednávky</dt>
                <dd>{poukaz.cislo}</dd>
              </div>
              <p className="pole-pozn">
                {sazba('Změnu termínu, dítěte nebo zrušení řešíme e-mailem na info@weeks.cz, podle obchodních podmínek.')}
              </p>
            </dl>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
