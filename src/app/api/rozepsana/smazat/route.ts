import type { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportMessage } from '@/lib/observability'
import { API_ERRORS } from '@/lib/api-messages'
import { jeTokenOdkazu } from '@/lib/rozepsana/token'
import { chybiTabulka, smazPodleOdkazu } from '@/lib/rozepsana/db'
import { odpoved, prilisMnoho, zNasehoWebu, spatnyPozadavek } from '@/lib/rozepsana/pozadavek'

export const dynamic = 'force-dynamic'

/**
 * Smazání z odkazu v e-mailu. Maže až tlačítko na stránce (POST): odkazy
 * v e-mailu samy otevírají antivirové filtry. Na přepínači nezávisí, smazat
 * svoje údaje musí jít i po vypnutí.
 */
export async function POST(request: NextRequest) {
  try {
    if (!zNasehoWebu(request)) return spatnyPozadavek()
    if (!(await rateLimit(`rozepsana-odkaz:${clientIp(request)}`, 30, 600)).ok) return prilisMnoho()
    const body = await request.json().catch(() => null)
    if (!jeTokenOdkazu(body?.odkaz)) return odpoved({ smazano: false })
    return odpoved({ smazano: await smazPodleOdkazu(createServerClient(), body.odkaz) })
  } catch (e) {
    if (chybiTabulka(e)) return odpoved({ smazano: false })
    reportMessage('Rozepsaná přihláška: smazání selhalo', { kod: (e as { kod?: string })?.kod ?? 'neznámá' })
    return odpoved({ error: API_ERRORS.invalidRequest }, 500)
  }
}
