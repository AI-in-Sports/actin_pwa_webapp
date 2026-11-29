import { API_URL } from './env'
import { readOtp } from './otp'

export type Res<T = any> = { status: number, body: T }

/** One call to actin_pwa_backend. Never throws on an HTTP status, so tests can assert on denials. */
export async function call<T = any>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  { token, body, query }: { token?: string, body?: unknown, query?: Record<string, string> } = {},
): Promise<Res<T>> {
  const url = new URL(API_URL + path)
  for (const [k, v] of Object.entries(query ?? {})) url.searchParams.set(k, v)
  const res = await fetch(url, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let parsed: any = text
  try { parsed = text ? JSON.parse(text) : null } catch { /* not JSON */ }
  return { status: res.status, body: parsed }
}

/** Like call(), but fails the test unless the status is 2xx. */
export async function ok<T = any>(...args: Parameters<typeof call>): Promise<T> {
  const res = await call<T>(...args)
  if (res.status < 200 || res.status >= 300)
    throw new Error(`${args[0]} ${args[1]} -> ${res.status} ${JSON.stringify(res.body)}`)
  return res.body
}

/** Signs in (or registers, for a new phone) through the real OTP flow, with the member app's rules. */
export async function tokenFor(phone: string) {
  const sent = await ok<{ sessionId: string }>('GET', '/otp/send', { query: { phone } })
  const code = await readOtp(phone, sent.sessionId)
  const res = await call<{ token?: string }>('POST', '/auth/login', { query: { phone, code, session_id: sent.sessionId } })
  if (!res.body?.token) throw new Error(`Login failed for ${phone}: ${res.status} ${JSON.stringify(res.body)}`)
  return res.body.token
}

export type Me = { id: string, phone: string, first_name: string | null, last_name: string | null, gender: number | string | null, role: string }
export const me = (token: string) => ok<Me>('GET', '/auth/info', { token })

export type CompleteStatus = {
  complete: 0 | 1 | 2
  info?: {
    birthday: string | null
    height: number | null
    weight: number | null
    soles_status: string | null
    exercise_place: string[] | null
    exercise_days: string[] | null
  }
}
export const completeStatus = (token: string) => ok<CompleteStatus>('GET', '/profile/complete_status', { token })
