/**
 * Unique test data, so the suite can run again against the same database. Phones
 * look like 0935RRRRNNN: R is fixed per run, N counts up. Every new phone is a new
 * member account.
 */
const run = String(Math.floor(Math.random() * 10_000)).padStart(4, '0')
let n = 0

export const phone = () => `0935${run}${String(++n).padStart(3, '0')}`
