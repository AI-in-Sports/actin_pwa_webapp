/** Formats a number with Persian digits, dropping trailing zeros. */
export const faNumber = (value: number | null | undefined, digits: number = 1) =>
    value === null || value === undefined || Number.isNaN(value)
        ? "—"
        : new Intl.NumberFormat("fa-IR", { maximumFractionDigits: digits }).format(value)

/** WHO adult BMI bands. */
export const bmiBand = (bmi: number): { text: string, tone: "good" | "warn" | "bad" } =>
    bmi < 18.5 ? { text: "کمبود وزن", tone: "warn" }
    : bmi < 25 ? { text: "وزن طبیعی", tone: "good" }
    : bmi < 30 ? { text: "اضافه وزن", tone: "warn" }
    : { text: "چاقی", tone: "bad" }

/** Adult resting heart rate band (60–100 bpm is the usual resting range). */
export const restingHeartRateBand = (bpm: number): { text: string, tone: "good" | "warn" } =>
    bpm < 60 ? { text: "کمتر از محدوده معمول استراحت", tone: "warn" }
    : bpm <= 100 ? { text: "در محدوده معمول استراحت", tone: "good" }
    : { text: "بیشتر از محدوده معمول استراحت", tone: "warn" }

export const toneClass = (tone: "good" | "warn" | "bad") => ({
    good: "bg-mainGreen/10 text-mainGreen",
    warn: "bg-mainYellow/20 text-mainDarkYellow",
    bad: "bg-mainRed/10 text-mainRed"
})[tone]

/** Shown wherever the app shows a heart rate the mirror's camera read. */
export const MIRROR_HEART_RATE_CAVEAT = "ضربان قلب گرفته شده توسط آیینه ممکنه خطا داشته باشه."
export const MANUAL_PULSE_NOTE = "ضربانی که با شمردن نبض روی مچ ثبت شده قابل‌اعتمادتره."

type PulseCheckLike = { manual_bpm: number, camera_bpm: number | null, difference_bpm: number | null } | null | undefined

/**
 * The heart rate to show: the hand count when the scan had a pulse check (it is the more
 * reliable reading), otherwise the mirror's camera reading.
 */
export const heartRateReading = (mirrorBpm: number | null | undefined, pulse: PulseCheckLike) => {
    const manual = pulse && typeof pulse.manual_bpm === "number" ? pulse.manual_bpm : null
    const mirror = typeof mirrorBpm === "number" ? mirrorBpm : pulse?.camera_bpm ?? null
    const difference = manual !== null && mirror !== null ? Math.round((mirror - manual) * 10) / 10 : null
    return {
        bpm: manual ?? mirror,
        source: (manual !== null ? "manual" : "mirror") as "manual" | "mirror",
        manual,
        mirror,
        difference,
    }
}

/** "+۱۲" / "−۴" / "۰" for a bpm difference. */
export const signedFa = (value: number) =>
    value === 0 ? faNumber(0) : `${value > 0 ? "+" : "−"}${faNumber(Math.abs(value), 0)}`
