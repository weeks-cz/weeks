'use client'

import { useState } from 'react'
import { trackPoukazZnovu } from '@/lib/analytics'

/** Formulář „Poslat poukaz znovu“. Odpověď serveru je vždy stejná — ukáže se celá. */
export function ZnovuFormular() {
  const [cislo, setCislo] = useState('')
  const [email, setEmail] = useState('')
  const [odesilam, setOdesilam] = useState(false)
  const [hotovo, setHotovo] = useState<string | null>(null)
  const [chyba, setChyba] = useState<string | null>(null)

  async function odeslat(e: React.FormEvent) {
    e.preventDefault()
    setChyba(null)
    setOdesilam(true)
    try {
      const res = await fetch('/api/poukaz/znovu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cislo, email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Nepodařilo se odeslat')
      setHotovo(data.zprava)
      trackPoukazZnovu()
    } catch (err) {
      setChyba(err instanceof Error ? err.message : 'Nepodařilo se odeslat')
    } finally {
      setOdesilam(false)
    }
  }

  if (hotovo) {
    return (
      <div className="formular stred">
        <p role="status" className="hlaska ok">
          {hotovo}
        </p>
      </div>
    )
  }

  return (
    <form className="formular stred" onSubmit={odeslat}>
      <h2>Poslat poukaz znovu</h2>
      <div className="formular-krok">
        <div className="pole">
          <label htmlFor="cislo">Číslo objednávky *</label>
          <input
            id="cislo"
            type="text"
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={cislo}
            onChange={(e) => setCislo(e.target.value)}
            placeholder="W-7K3M9Q"
            maxLength={20}
          />
        </div>
        <div className="pole">
          <label htmlFor="email">E-mail z objednávky *</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jan@email.cz"
          />
        </div>
      </div>
      {chyba && (
        <p role="alert" className="hlaska chyba" style={{ marginTop: 16 }}>
          {chyba}
        </p>
      )}
      <div className="formular-nav">
        <button type="submit" className="btn btn-primary" disabled={odesilam}>
          {odesilam ? 'Odesílám…' : 'Poslat poukaz'}
        </button>
      </div>
    </form>
  )
}
