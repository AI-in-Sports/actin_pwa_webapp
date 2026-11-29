import { createClient } from 'redis'
import { REDIS_URL } from './env'

/**
 * The backend runs with MOCK_OTP=true in tests: /otp/send stores the code in Redis
 * under the phone number (the same hash /auth/login checks) instead of texting it.
 * Tests read it from there, so nothing in the backend changes for testing.
 */
let client: ReturnType<typeof createClient> | null = null

const redis = async () => {
  if (!client) {
    client = createClient({ url: REDIS_URL })
    await client.connect()
  }
  return client
}

/** The pending OTP for this phone, waiting briefly for /otp/send to store it. */
export async function readOtp(phone: string, sessionId?: string): Promise<string> {
  const r = await redis()
  for (let i = 0; i < 50; i++) {
    const data = await r.hGetAll(phone)
    if (data.code && (!sessionId || data.sessionId === sessionId)) return data.code
    await new Promise((res) => setTimeout(res, 100))
  }
  throw new Error(`No OTP was stored for ${phone}`)
}

/** The pending OTP hash for this phone ({} once it is used, expired or burnt). */
export async function otpEntry(phone: string): Promise<Record<string, string>> {
  return (await redis()).hGetAll(phone)
}

/** Seconds left on this phone's pending code (-2 when there is none). */
export async function otpTtl(phone: string): Promise<number> {
  return (await redis()).ttl(phone)
}

/** Drops the pending code, as Redis does when its 60 seconds are up. */
export async function removeOtp(phone: string) {
  await (await redis()).del(phone)
}

export async function closeRedis() {
  await client?.quit()
  client = null
}
