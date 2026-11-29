import { API_URL, APP_URL } from './env'

async function waitFor(url: string, what: string) {
  const deadline = Date.now() + 120_000
  let last = ''
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.status < 500) return
      last = `HTTP ${res.status}`
    } catch (e: any) {
      last = e.message
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
  throw new Error(`${what} at ${url} did not come up: ${last}`)
}

/** The stack must already be running (see e2e/README.md); this only waits for it. */
export default async function globalSetup() {
  await waitFor(`${API_URL}/auth/info`, 'The API')
  await waitFor(APP_URL, 'The member app')
}
