import type { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportMessage } from '@/lib/observability'
import { getTurnusById, isBookable } from '@/lib/turnusy'
import { rozepsanaZapnuta } from '@/lib/rozepsana/pravidla'
import { rozepsanaSchema } from '@/lib/rozepsana/schema'
import { otiskEmailu } from '@/lib/rozepsana/token'
import { ulozRozepsanou } from '@/lib/rozepsana/db'
import { odpoved, prilisMnoho, spatnyPozadavek, zNasehoWebu } from '@/lib/rozepsana/pozadavek'

export const dynamic = 'force-dynamic'

/**
 * Uloží 1. krok přihlášky. Formulář na odpověď nečeká a chybu nehlásí.
 * Odpověď neprozradí, jestli k e-mailu už něco uloženého je.
 */
export async function POST(request: NextRequest) {
  if (!rozepsanaZapnuta()) return odpoved({ error: 'Not found' }, 404)
  try {
    if (!zNasehoWebu(request)) return spatnyPozadavek()
    // Bez Redisu se neukládá: zadat jde i cizí adresa a rodič o nic nepřijde.
    if (!(await rateLimit(`rozepsana:${clientIp(request)}`, 10, 600, false)).ok) return prilisMnoho()

    const parsed = rozepsanaSchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return spatnyPozadavek()
    const turnus = getTurnusById(parsed.data.term_id)
    if (!turnus || !isBookable(turnus)) return spatnyPozadavek()

    if (!(await rateLimit(`rozepsana-email:${otiskEmailu(parsed.data.parent_email)}`, 10, 86_400, false)).ok) {
      return prilisMnoho()
    }
    await ulozRozepsanou(createServerClient(), parsed.data, new Date())
    return odpoved({ ok: true })
  } catch (e) {
    // Jen kód: text chyby může nést e-mail.
    reportMessage('Rozepsaná přihláška: uložení selhalo', { kod: (e as { kod?: string })?.kod ?? 'neznámá' })
    return odpoved({ ok: false }, 500)
  }
}
