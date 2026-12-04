import 'server-only'
import { timingSafeEqual } from 'node:crypto'

export type PaymentStatus = 'paid' | 'cancelled' | 'pending'

/** Comgate accepts price in haléře as an integer (2990 Kč -> 299000). */
export function korunyToHalere(koruny: number): number {
  return Math.round(koruny * 100)
}

/** Map a Comgate status string to our internal payment_status value. */
export function mapComgateStatus(comgateStatus: string): PaymentStatus {
  switch (comgateStatus) {
    case 'PAID':
      return 'paid'
    case 'CANCELLED':
      return 'cancelled'
    default:
      return 'pending'
  }
}

export interface ComgateConfig {
  merchant: string
  secret: string
  test: boolean
  method: string
}

/** Reads Comgate config from env. Throws if required vars are missing. */
export function getComgateConfig(): ComgateConfig {
  const merchant = process.env.COMGATE_MERCHANT
  const secret = process.env.COMGATE_SECRET
  if (!merchant || !secret) {
    throw new Error('Comgate config missing: COMGATE_MERCHANT and COMGATE_SECRET are required.')
  }
  return {
    merchant,
    secret,
    test: process.env.COMGATE_TEST !== 'false',
    method: process.env.COMGATE_METHOD || 'ALL',
  }
}

export interface CreatePaymentInput {
  registrationId: string
  priceKc: number
  label: string
  email: string
  returnBaseUrl: string
  locationId: string
  // HMAC access token, appended to the /registrace confirmation URLs so the
  // [id] API can authorize the read (anti-IDOR). Computed server-side by the caller.
  confirmToken?: string
}

export function buildCreateParams(input: CreatePaymentInput, cfg: ComgateConfig): URLSearchParams {
  const loc = encodeURIComponent(input.locationId)
  const tok = input.confirmToken ? `&t=${input.confirmToken}` : ''
  return new URLSearchParams({
    merchant: cfg.merchant,
    secret: cfg.secret,
    price: String(korunyToHalere(input.priceKc)),
    curr: 'CZK',
    label: input.label,
    refId: input.registrationId,
    method: cfg.method,
    email: input.email,
    prepareOnly: 'true',
    test: String(cfg.test),
    lang: 'cs',
    country: 'CZ',
    url_paid: `${input.returnBaseUrl}/registrace/${input.registrationId}?location=${loc}${tok}`,
    url_pending: `${input.returnBaseUrl}/registrace/${input.registrationId}?location=${loc}${tok}`,
    url_cancelled: `${input.returnBaseUrl}/platba/${input.registrationId}?location=${loc}`,
  })
}

const CREATE_URL = 'https://payments.comgate.cz/v1.0/create'
const STATUS_URL = 'https://payments.comgate.cz/v1.0/status'
const REFUND_URL = 'https://payments.comgate.cz/v1.0/refund'

export interface CreateResult {
  transId: string
  redirect: string
}

export function parseCreateResponse(body: string): CreateResult {
  const params = new URLSearchParams(body)
  const code = params.get('code')
  if (code !== '0') {
    throw new Error(`Comgate create failed: code=${code} message=${params.get('message') ?? ''}`)
  }
  const transId = params.get('transId')
  const redirect = params.get('redirect')
  if (!transId || !redirect) {
    throw new Error('Comgate create response missing transId or redirect')
  }
  return { transId, redirect }
}

/** Constant-time string compare, like `registration-token.ts` and `/api/admin/refund`. */
function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Comgate includes the merchant secret in its callback; verify it matches ours. */
export function verifyCallbackIdentity(params: URLSearchParams, cfg: ComgateConfig): boolean {
  return (
    safeEqual(params.get('secret') ?? '', cfg.secret) &&
    safeEqual(params.get('merchant') ?? '', cfg.merchant)
  )
}

/**
 * Testovací transakce, která dorazila do ostrého provozu. Náhled a produkce
 * sdílí jeden obchod v Comgate a callback se nastavuje na obchodu (míří na
 * weeks.cz), ne u platby. Testovací platbu z náhledu tak dostane produkce:
 * kdyby ji zpracovala, přihláška zaplacená v testovací bráně zdarma by ve
 * sdílené databázi byla zaplacená, Fakturoid by vystavil ostrou fakturu
 * a Meta by dostala Purchase. Comgate posílá v callbacku `test=true|false`.
 */
export function jeCiziTestovaciPlatba(params: URLSearchParams, cfg: ComgateConfig): boolean {
  return !cfg.test && (params.get('test') ?? '').toLowerCase() === 'true'
}

export async function createPayment(input: CreatePaymentInput, cfg = getComgateConfig()): Promise<CreateResult> {
  const res = await fetch(CREATE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: buildCreateParams(input, cfg).toString(),
  })
  return parseCreateResponse(await res.text())
}

/**
 * Refund (full or partial) an existing Comgate transaction. `amountKc` is the
 * amount to return in koruna — the caller computes it per the VOP storno table.
 * Throws if Comgate rejects the refund.
 */
export function buildRefundParams(
  transId: string,
  amountKc: number,
  cfg: ComgateConfig
): URLSearchParams {
  return new URLSearchParams({
    merchant: cfg.merchant,
    secret: cfg.secret,
    transId,
    amount: String(korunyToHalere(amountKc)),
    curr: 'CZK',
    test: String(cfg.test),
  })
}

export async function refundPayment(
  transId: string,
  amountKc: number,
  cfg = getComgateConfig()
): Promise<void> {
  const res = await fetch(REFUND_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: buildRefundParams(transId, amountKc, cfg).toString(),
  })
  const params = new URLSearchParams(await res.text())
  if (params.get('code') !== '0') {
    throw new Error(
      `Comgate refund failed: code=${params.get('code')} message=${params.get('message') ?? ''}`
    )
  }
}

export async function getStatus(transId: string, cfg = getComgateConfig()): Promise<PaymentStatus> {
  const res = await fetch(STATUS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ merchant: cfg.merchant, secret: cfg.secret, transId }).toString(),
  })
  const params = new URLSearchParams(await res.text())
  if (params.get('code') !== '0') {
    throw new Error(`Comgate status failed: code=${params.get('code')} message=${params.get('message') ?? ''}`)
  }
  return mapComgateStatus(params.get('status') ?? '')
}
