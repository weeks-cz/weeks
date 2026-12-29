import type { Kandidat, RozepsanaRadek } from './db'
import { dalsiEmail, MAX_EMAILU_NA_BEH, type DruhEmailu } from './pravidla'

/** Rozesílka e-mailů k rozepsaným přihláškám. Závislosti zvenku, ať jde otestovat. */
export interface DavkaZavislosti {
  kandidati: () => Promise<Kandidat[]>
  /** Turnus je pořád v prodeji a ještě nezačal. */
  vProdeji: (termId: string) => boolean
  maPrihlasku: (r: RozepsanaRadek) => Promise<boolean>
  smaz: (r: RozepsanaRadek) => Promise<void>
  zaber: (r: RozepsanaRadek, druh: DruhEmailu) => Promise<boolean>
  uvolni: (r: RozepsanaRadek, druh: DruhEmailu) => Promise<void>
  novyOdkaz: () => string
  zapisOdkaz: (r: RozepsanaRadek, druh: DruhEmailu, odkaz: string) => Promise<boolean>
  posli: (r: RozepsanaRadek, druh: DruhEmailu, odkaz: string) => Promise<void>
  /** Do monitoringu jde jen druh a kód chyby, nikdy adresa ani text chyby. */
  hlas: (druh: DruhEmailu | 'priprava', kod: string) => void
  pauza: () => Promise<void>
}

export interface DavkaVysledek {
  prvni: number
  pripomenuti: number
  dokoncene: number
  selhalo: number
  strop: boolean
}

/**
 * Resend zprávu prokazatelně odmítl (HTTP odpověď s chybou). U výpadku sítě
 * nevíme, jestli e-mail neodešel; ten se znovu neposílá, slib je „nejvýš jeden“.
 */
function odmitnuto(e: unknown): string | null {
  return e instanceof Error ? (/^Resend send failed: (\d{3})/.exec(e.message)?.[1] ?? null) : null
}

export async function rozesliDavku(deps: DavkaZavislosti, ted: Date): Promise<DavkaVysledek> {
  const v: DavkaVysledek = { prvni: 0, pripomenuti: 0, dokoncene: 0, selhalo: 0, strop: false }
  let pokusu = 0

  for (const { radek, odeslano } of await deps.kandidati()) {
    const druh = dalsiEmail(new Date(radek.saved_at), odeslano, ted)
    if (!druh || !deps.vProdeji(radek.term_id)) continue
    if (pokusu >= MAX_EMAILU_NA_BEH) {
      v.strop = true
      break
    }
    try {
      if (await deps.maPrihlasku(radek)) {
        await deps.smaz(radek)
        v.dokoncene++
        continue
      }
      if (!(await deps.zaber(radek, druh))) continue
      const odkaz = deps.novyOdkaz()
      if (!(await deps.zapisOdkaz(radek, druh, odkaz))) {
        await deps.uvolni(radek, druh)
        continue
      }
      if (pokusu > 0) await deps.pauza()
      pokusu++
      try {
        await deps.posli(radek, druh, odkaz)
        v[druh]++
      } catch (e) {
        v.selhalo++
        const kod = odmitnuto(e)
        deps.hlas(druh, kod ?? 'bez odpovědi')
        if (kod) await deps.uvolni(radek, druh)
      }
    } catch (e) {
      v.selhalo++
      deps.hlas('priprava', (e as { kod?: string })?.kod ?? 'neznámá')
    }
  }
  return v
}
