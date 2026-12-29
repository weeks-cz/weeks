'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Ikona } from '@/components/w2/Ikona'
import { sazba } from '@/components/w2/text'
import { odkazZAdresy, predvypln } from '@/lib/rozepsana/prohlizec'

export function PokracovatObsah() {
  const router = useRouter()
  const [stav, setStav] = useState<'nacitam' | 'nic' | 'chyba'>('nacitam')

  const nacti = useCallback(async () => {
    setStav('nacitam')
    const odkaz = odkazZAdresy()
    if (!odkaz) return setStav('nic')
    try {
      const res = await fetch('/api/rozepsana/nacist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ odkaz }),
      })
      if (!res.ok) throw new Error()
      const { data } = await res.json()
      if (!data) return setStav('nic')
      predvypln(data, odkaz)
      router.replace(`/registrace?term=${encodeURIComponent(data.term_id)}`)
    } catch {
      setStav('chyba')
    }
  }, [router])

  useEffect(() => {
    void nacti()
    window.addEventListener('hashchange', nacti)
    return () => window.removeEventListener('hashchange', nacti)
  }, [nacti])

  if (stav === 'nacitam') return <p className="nacitani" role="status">Načítáme rozepsanou přihlášku…</p>

  if (stav === 'chyba') {
    return (
      <>
        <p role="alert" className="hlaska chyba">
          {sazba('Rozepsanou přihlášku se teď nepodařilo načíst. Zkuste to prosím za chvíli znovu, nebo nám napište na info@weeks.cz.')}
        </p>
        <div className="formular-nav">
          <button type="button" className="btn btn-primary" onClick={nacti}>
            Zkusit znovu
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <h2>K tomuto odkazu nic uloženého nemáme</h2>
      <p>
        {sazba('Přihláška už je dokončená nebo smazaná, nebo odkaz přestal platit. Přihlášku můžete vyplnit znovu od začátku.')}
      </p>
      <div className="formular-nav">
        <Link href="/tabory" className="btn btn-primary">
          Vybrat termín <Ikona id="sipka" />
        </Link>
      </div>
    </>
  )
}
