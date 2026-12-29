import { NextRequest, NextResponse, after } from 'next/server'
import { registrationSchema } from '@/lib/registration'
import { createServerClient } from '@/lib/supabase'
import { getTrustedCapacity, getTrustedPriceKc, getTrustedCity, getTrustedTerm, getTrustedProgramName, getTrustedPlan } from '@/lib/payment-pricing'
import { API_ERRORS } from '@/lib/api-messages'
import { rateLimit, clientIp } from '@/lib/rate-limit'
import { reportError, reportMessage } from '@/lib/observability'
import { buildRegistrationReceivedEmail, sendEmail, isEmailConfigured } from '@/lib/email'
import { getLocationById } from '@/lib/locations'
import { formatTermLabel, pragueIsoDate } from '@/lib/dates'
import { getTurnusById } from '@/lib/turnusy'
import { zalohaDostupna } from '@/lib/zaloha'
import { sendMetaEvent, isMetaCapiConfigured } from '@/lib/meta-capi'
import { vlozPoukaz } from '@/lib/poukaz/db'
import { rozepsanaZapnuta } from '@/lib/rozepsana/pravidla'
import { smazDokoncenou } from '@/lib/rozepsana/db'

const SITE_URL = 'https://weeks.cz'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // Abuse guard: max 10 registration attempts per IP per 10 min. Fail-open.
    const ip = clientIp(request)
    const limited = await rateLimit(`register:${ip}`, 10, 600)
    if (!limited.ok) {
      return NextResponse.json({ error: API_ERRORS.rateLimited }, { status: 429 })
    }

    const body = await request.json()
    const parsed = registrationSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: API_ERRORS.validation, details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      )
    }

    // Capacity, price, city AND term are resolved server-side from the turnus —
    // never from the client. The client-supplied payment_amount is ignored
    // (anti-tampering): the stored amount, the Comgate charge, and the
    // Fakturoid invoice must all agree. The client-supplied location_id is
    // ignored too — a mismatched location_id would send the parent's welcome
    // pack a wrong address and contact for the actual venue. Termín se ze
    // stejného důvodu bere z turnusu, ne od klienta — podvržené datum v
    // minulosti by umlčelo upomínkový cron (ten čte jen turnusy, které ještě
    // nezačaly).
    let maxCapacity: number
    let trustedPrice: number
    let trustedLocationId: string
    let trustedTerm: { start: string; end: string }
    let trustedPlan: 'plna' | 'zaloha'
    try {
      maxCapacity = getTrustedCapacity(parsed.data.term_id)
      trustedPrice = getTrustedPriceKc(parsed.data.term_id)
      trustedLocationId = getTrustedCity(parsed.data.term_id)
      trustedTerm = getTrustedTerm(parsed.data.term_id)
      // Záloha jen tam, kde je dostupná (do termínu doplatku). Jinak plná platba.
      trustedPlan = getTrustedPlan(parsed.data.term_id, parsed.data.payment_plan, pragueIsoDate())
    } catch (e) {
      // Only non-PII identifiers in the monitoring context — never the parent/child data.
      reportError(e, {
        route: 'register',
        reason: 'capacity-lookup',
        location_id: parsed.data.location_id,
        program: parsed.data.program,
        term_id: parsed.data.term_id,
      })
      return NextResponse.json({ error: API_ERRORS.invalidRequest }, { status: 400 })
    }

    const supabase = createServerClient()

    // Atomic, race-safe insert: the DB function takes a per-term advisory lock,
    // re-counts active registrations, and inserts only if there is room.
    // `darek` do create_registration nepatří (funkce je sdílená s hubem a sloupec
    // nemá) — poukaz se vkládá zvlášť hned po ní.
    const { darek, ...registrace } = parsed.data
    const { data: newId, error } = await supabase.rpc('create_registration', {
      payload: {
        ...registrace,
        location_id: trustedLocationId,
        payment_amount: trustedPrice,
        payment_plan: trustedPlan,
        term_start: trustedTerm.start,
        term_end: trustedTerm.end,
        vop_accepted_ip: ip,
      },
      max_capacity: maxCapacity,
    })

    if (error) {
      // The function raises 'CAPACITY_FULL' when the term is sold out.
      if (typeof error.message === 'string' && error.message.includes('CAPACITY_FULL')) {
        return NextResponse.json({ error: API_ERRORS.capacityFull }, { status: 409 })
      }
      reportError(error, { route: 'register', reason: 'rpc-insert' })
      return NextResponse.json({ error: API_ERRORS.registrationFailed }, { status: 500 })
    }

    // Dárek: poukaz se zakládá PŘED e-mailem a CAPI níže. Když se nepovede,
    // registraci stornujeme a rodič dostane chybu — nesmí zaplatit dárek, ke
    // kterému by nepřišel poukaz (ani mu nesmí přijít „zaplaťte“ e-mail).
    let darekCislo: string | null = null
    if (darek) {
      try {
        darekCislo = (await vlozPoukaz(supabase, newId as string, darek)).cislo
      } catch (e) {
        reportError(e, { route: 'register', reason: 'gift-voucher-insert' })
        await supabase.from('registrations').update({ status: 'cancelled' }).eq('id', newId as string)
        return NextResponse.json({ error: API_ERRORS.registrationFailed }, { status: 500 })
      }
    }

    // Přihláška je hotová, rozepsaná už není potřeba. Až po odpovědi a bez vlivu
    // na přihlášku; když mazání selže, pozná dokončení cron před odesláním e-mailu.
    if (rozepsanaZapnuta()) {
      const klice: unknown = body?.rozepsana_klice
      after(async () => {
        try {
          await smazDokoncenou(supabase, parsed.data.parent_email, klice)
        } catch (e) {
          reportMessage('Rozepsaná přihláška: smazání po dokončení selhalo', { kod: (e as { kod?: string })?.kod ?? 'neznámá' })
        }
      })
    }

    // Instant "registration received — please pay" email. Sent AFTER the response
    // (via next/server `after`) so the Resend round-trip never delays the redirect
    // to payment. Best-effort: a failure is reported but can't affect the
    // already-inserted registration.
    if (isEmailConfigured()) {
      const d = parsed.data
      // Záloha se nabízí jen tam, kde je dostupná — e-mail nesmí slibovat možnost, která už neplatí.
      const turnus = getTurnusById(d.term_id)
      const zalohaKc =
        turnus && zalohaDostupna(turnus, pragueIsoDate()) ? turnus.zaloha!.castkaKc : null
      after(async () => {
        try {
          const location = getLocationById(trustedLocationId)
          const { subject, html } = buildRegistrationReceivedEmail({
            childName: d.child_name,
            programName: getTrustedProgramName(d.term_id),
            termLabel: formatTermLabel(trustedTerm.start, trustedTerm.end),
            locationName: location.name,
            priceKc: trustedPrice,
            zalohaKc,
            paymentUrl: `${SITE_URL}/platba/${newId}?location=${trustedLocationId}`,
            darekCislo,
          })
          await sendEmail({ to: d.parent_email, subject, html })
        } catch (e) {
          reportMessage('Registration-received email failed', {
            registrationId: newId,
            error: e instanceof Error ? e.message : String(e),
          })
        }
      })
    }

    // Server-side Meta "InitiateCheckout" — higher-volume optimisation signal than
    // Purchase, and consent-independent. Here (unlike the Comgate callback) we have
    // the visitor's _fbp/_fbc cookies + IP + UA, so match quality is strong. event_id
    // is the registration id, shared with the browser InitiateCheckout for dedup.
    // Sent after the response so the Graph round-trip never delays the payment redirect.
    if (isMetaCapiConfigured()) {
      const d = parsed.data
      const fbp = request.cookies.get('_fbp')?.value
      const fbc = request.cookies.get('_fbc')?.value
      const userAgent = request.headers.get('user-agent') ?? undefined
      const referer = request.headers.get('referer') ?? undefined
      after(async () => {
        await sendMetaEvent({
          eventName: 'InitiateCheckout',
          eventId: newId as string,
          eventSourceUrl: referer,
          userData: {
            email: d.parent_email,
            phone: d.parent_phone,
            fullName: d.parent_name,
            address: d.parent_address,
            fbp,
            fbc,
            clientIp: ip,
            userAgent,
          },
          customData: {
            value: trustedPrice,
            currency: 'CZK',
            // Turnus id, ne čitelný název tábora. Prohlížeč posílá stejnou
            // událost se stejným `event_id`, takže Meta jednu z nich zahodí —
            // když každá strana posílá jinou hodnotu, je výsledek závod. Sjednoceno
            // na stabilním identifikátoru, který nezávisí na textaci názvu.
            contentName: d.term_id,
          },
        })
      })
    }

    return NextResponse.json({
      registrationId: newId,
      paymentUrl: `/platba/${newId}`,
      ...(darekCislo ? { darekCislo } : {}),
    })
  } catch (e) {
    reportError(e, { route: 'register', reason: 'unhandled' })
    return NextResponse.json({ error: API_ERRORS.invalidRequest }, { status: 400 })
  }
}
