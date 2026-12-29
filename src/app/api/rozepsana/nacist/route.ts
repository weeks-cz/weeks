import type { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportMessage } from '@/lib/observability'
import { API_ERRORS } from '@/lib/api-messages'
import { rozepsanaZapnuta } from '@/lib/rozepsana/pravidla'
import { jeTokenOdkazu } from '@/lib/rozepsana/token'
import { nactiPodleOdkazu } from '@/lib/rozepsana/db'
import { odpoved, prilisMnoho, zNasehoWebu, spatnyPozadavek } from '@/lib/rozepsana/pozadavek'

export const dynamic = 'force-dynamic'

/** Otevření odkazu z e-mailu. Token je v těle, ne v adrese, aby nebyl v logu. */
export async function POST(request: NextRequest) {
  if (!rozepsanaZapnuta()) return odpoved({ data: null })
  try {
    if (!zNasehoWebu(request)) return spatnyPozadavek()
    if (!(await rateLimit(`rozepsana-odkaz:${clientIp(request)}`, 30, 600)).ok) return prilisMnoho()
    const body = await request.json().catch(() => null)
    if (!jeTokenOdkazu(body?.odkaz)) return odpoved({ data: null })
    return odpoved({ data: await nactiPodleOdkazu(createServerClient(), body.odkaz, new Date()) })
  } catch (e) {
    reportMessage('Rozepsaná přihláška: načtení selhalo', { kod: (e as { kod?: string })?.kod ?? 'neznámá' })
    return odpoved({ error: API_ERRORS.invalidRequest }, 500)
  }
}
