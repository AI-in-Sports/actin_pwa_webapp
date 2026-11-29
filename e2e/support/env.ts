/**
 * Where the stack under test lives. Defaults match e2e/README.md and CI: the API on
 * 8080, the built member app served on 3000, Redis on 6379.
 */
export const API_URL = (process.env.E2E_API_URL ?? 'http://localhost:8080').replace(/\/$/, '')
export const APP_URL = (process.env.E2E_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
export const REDIS_URL = process.env.E2E_REDIS_URL ?? 'redis://localhost:6379'
