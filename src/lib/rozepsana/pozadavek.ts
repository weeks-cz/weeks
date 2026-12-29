import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { API_ERRORS } from '../api-messages'

const BEZ_CACHE = { 'Cache-Control': 'no-store' }

export const odpoved = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: BEZ_CACHE })
export const spatnyPozadavek = () => odpoved({ error: API_ERRORS.invalidRequest }, 400)
export const prilisMnoho = () => odpoved({ error: API_ERRORS.rateLimited }, 429)

/**
 * Požadavek přišel z našeho formuláře. Prohlížeč posílá u POST hlavičku Origin
 * vždy; nejjednodušší roboti a cizí weby tudy neprojdou. Hlavní ochrana jsou
 * limity a to, že na jednu adresu odejdou nejvýš dva e-maily.
 */
export function zNasehoWebu(request: NextRequest): boolean {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}
