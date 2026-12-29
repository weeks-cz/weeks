import type { RozepsanaData } from './schema'

/** Klientská část rozepsané přihlášky: klíč prohlížeče, token z odkazu, předvyplnění. */

declare global {
  interface Window {
    __odkazPrihlasky?: string
  }
}

/**
 * Vloží se do HTML stránek z e-mailu a běží dřív než cokoli jiného: vyndá token
 * z adresy, aby ho neviděla analytika (posílá celou adresu stránky).
 */
export const SKRIPT_ODKAZU =
  "(function(){var h=location.hash.slice(1);if(h){window.__odkazPrihlasky=h;history.replaceState(null,'',location.pathname+location.search)}})()"

export function odkazZAdresy(): string | null {
  // Záloha pro otevření dalšího odkazu na stejné stránce (skript už podruhé neběží).
  const h = window.location.hash.slice(1)
  if (h) {
    window.__odkazPrihlasky = h
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }
  return window.__odkazPrihlasky ?? null
}

export function novyKlic(): string {
  const b = crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Údaje z odkazu na cestě ze stránky `/registrace/pokracovat` do formuláře.
 * Jen v paměti: do adresy ani do úložiště prohlížeče osobní údaje nepatří.
 */
let predvyplneno: { data: RozepsanaData; odkaz: string } | null = null

export function predvypln(data: RozepsanaData, odkaz: string) {
  predvyplneno = { data, odkaz }
}

export function predvyplneneProTermin(termId: string) {
  return predvyplneno?.data.term_id === termId ? predvyplneno : null
}

export function zapomenPredvyplnene() {
  predvyplneno = null
}

/** Uloží 1. krok na pozadí. Nikdy nevyhodí chybu, přihláška na tom nezávisí. */
export async function ulozNaPozadi(vstup: Record<string, unknown>): Promise<void> {
  try {
    await fetch('/api/rozepsana', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(vstup),
      keepalive: true,
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    // Rodič pokračuje v přihlášce, jen nedostane e-mail s odkazem.
  }
}
