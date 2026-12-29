'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { sazba } from '@/components/w2/text'
import { odkazZAdresy } from '@/lib/rozepsana/prohlizec'

export function SmazatObsah() {
  const [odkaz, setOdkaz] = useState<string | null>(null)
  const [stav, setStav] = useState<'dotaz' | 'mazu' | 'smazano' | 'nic' | 'chyba'>('dotaz')

  useEffect(() => {
    const nacti = () => {
      const o = odkazZAdresy()
      setOdkaz(o)
      setStav(o ? 'dotaz' : 'nic')
    }
    nacti()
    window.addEventListener('hashchange', nacti)
    return () => window.removeEventListener('hashchange', nacti)
  }, [])

  async function smaz() {
    setStav('mazu')
    try {
      const res = await fetch('/api/rozepsana/smazat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ odkaz }),
      })
      if (!res.ok) throw new Error()
      const { smazano } = await res.json()
      setStav(smazano ? 'smazano' : 'nic')
    } catch {
      setStav('chyba')
    }
  }

  if (stav === 'smazano') {
    return (
      <div role="status">
        <p className="hlaska ok">
          <b>Rozepsaná přihláška je smazaná.</b>
          {sazba('Jméno, e\u2011mail ani telefon z ní už nemáme uložené a další e\u2011mail k ní nepřijde.')}
        </p>
        <p className="pole-pozn" style={{ marginTop: 16 }}>
          {sazba('Kdybyste se k táboru chtěli vrátit, přihlášku můžete kdykoli vyplnit znovu.')}{' '}
          <Link href="/tabory" className="link">Přehled táborů</Link>
        </p>
      </div>
    )
  }

  if (stav === 'nic') {
    return (
      <div role="status">
        <h2>K tomuto odkazu nic uloženého nemáme</h2>
        <p>
          {sazba('Rozepsaná přihláška už je smazaná nebo dokončená, nebo odkaz přestal platit. Pokud chcete smazat jiné údaje, napište nám na info@weeks.cz.')}
        </p>
      </div>
    )
  }

  return (
    <>
      <p>
        {sazba('Smažeme jméno, e\u2011mail a telefon z prvního kroku přihlášky a vybraný termín. Odeslaných přihlášek se to netýká.')}
      </p>
      {stav === 'chyba' && (
        <p role="alert" className="hlaska chyba" style={{ marginTop: 16 }}>
          {sazba('Smazat se nepodařilo. Zkuste to prosím za chvíli znovu, nebo nám napište na info@weeks.cz a smažeme ji ručně.')}
        </p>
      )}
      <div className="formular-nav">
        <button type="button" className="btn btn-primary" onClick={smaz} disabled={!odkaz || stav === 'mazu'}>
          {stav === 'mazu' ? 'Mažu…' : 'Smazat rozepsanou přihlášku'}
        </button>
      </div>
    </>
  )
}
