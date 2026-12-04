// The heart rate telemetry the mirror records with each reading (mirror client PR 30):
// signal quality (SNR in dB), HRV (RMSSD and SDNN), the PPG pulse waveform of the last
// window and its Welch power spectrum. Every field is optional: older results carry only
// bpm (and sometimes hrv_ms), so each reader returns null or an empty list when a value
// is missing and the UI hides that part.
//
// Field names follow actin_pwa_backend heart_rate data: hrv_ms, sdnn_ms, snr_db, wave,
// wave_hz, psd ([bpm, power 0..1] pairs), plus signal_quality and psd_peak_bpm, which the
// backend derives when reading.
//
// Kept free of Nuxt so it can be unit tested. mobile/app/utils/heartRate.ts is the same file for the
// mobile app, and components/HeartRate/ is shared the same way: change both.

export type SignalQuality = "good" | "fair" | "low"

export type HeartRateMetrics = {
    bpm: number | null
    /** RMSSD, beat to beat, in ms. */
    hrvMs: number | null
    /** SDNN, overall, in ms. */
    sdnnMs: number | null
    /** Signal quality index: signal-to-noise ratio of the pulse peak, in dB. */
    snrDb: number | null
    quality: SignalQuality | null
    /** PPG pulse waveform of the final window, -1..1. */
    wave: number[]
    /** Samples per second of `wave`. */
    waveHz: number | null
    /** Welch power spectral density: [bpm, power 0..1]. */
    psd: [number, number][]
    psdPeakBpm: number | null
}

/** Persian names, as on the mirror; the technical abbreviations stay small beside them. */
export const HEART_RATE_TEXT = {
    pulse: "ضربان قلب",
    bpmUnit: "ضربه در دقیقه",
    sqi: "کیفیت سیگنال",
    sqiAbbr: "SQI",
    dbUnit: "دسی‌بل",
    sqiNote: "نسبت سیگنال به نویز؛ از ۶ به بالا خوب است",
    hrv: "تغییرپذیری ضربان",
    hrvAbbr: "HRV",
    rmssd: "ضربه‌به‌ضربه",
    rmssdAbbr: "RMSSD",
    sdnn: "کلی",
    sdnnAbbr: "SDNN",
    msUnit: "میلی‌ثانیه",
    hrvNote: "تخمینی از ۱۵ ثانیه اندازه‌گیری",
    wave: "موج نبض",
    waveAbbr: "PPG",
    waveNote: "تغییر رنگ پوست با هر ضربه؛ هر قله یک ضربان است",
    psd: "طیف ضربان",
    psdNote: "بلندترین قله = ضربان شما",
    peakUnit: "ضربه",
    lowQuality: "کیفیت سیگنال ضعیف بود؛ عدد آینه ممکن است دقیق نباشد.",
} as const

export const SIGNAL_QUALITY_TEXT: Record<SignalQuality, string> = { good: "خوب", fair: "متوسط", low: "ضعیف" }
export const SIGNAL_QUALITY_TONE: Record<SignalQuality, "success" | "warning" | "danger"> = {
    good: "success", fair: "warning", low: "danger",
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null)

/** Same thresholds as the mirror: good from 6 dB, fair from 0 dB. */
export const signalQualityOf = (snrDb: number | null | undefined): SignalQuality | null =>
    snrDb == null || !Number.isFinite(snrDb) ? null : snrDb >= 6 ? "good" : snrDb >= 0 ? "fair" : "low"

const isQuality = (v: unknown): v is SignalQuality => v === "good" || v === "fair" || v === "low"

/** Reads the telemetry out of a heart_rate result's data, whatever its age. */
export const readHeartRateMetrics = (data: Record<string, unknown> | null | undefined): HeartRateMetrics => {
    const d = data ?? {}
    const snrDb = num(d.snr_db)
    const wave = Array.isArray(d.wave) ? (d.wave as unknown[]).filter((v): v is number => num(v) !== null) : []
    const psd = Array.isArray(d.psd)
        ? (d.psd as unknown[]).filter((p): p is [number, number] =>
            Array.isArray(p) && p.length >= 2 && num(p[0]) !== null && num(p[1]) !== null)
            .map(([b, p]) => [b, p] as [number, number])
        : []
    return {
        bpm: num(d.bpm),
        hrvMs: num(d.hrv_ms),
        sdnnMs: num(d.sdnn_ms),
        snrDb,
        quality: isQuality(d.signal_quality) ? d.signal_quality : signalQualityOf(snrDb),
        wave,
        waveHz: num(d.wave_hz),
        psd,
        psdPeakBpm: num(d.psd_peak_bpm) ?? spectrumPeak(psd),
    }
}

/** Whether there is anything beyond the bpm to show. */
export const hasHeartRateTelemetry = (m: HeartRateMetrics) =>
    m.hrvMs !== null || m.sdnnMs !== null || m.snrDb !== null || m.wave.length >= 2 || m.psd.length >= 2

/** bpm of the highest bin, or null. */
export const spectrumPeak = (psd: [number, number][]): number | null => {
    let best: [number, number] | null = null
    for (const p of psd) if (!best || p[1] > best[1]) best = p
    return best ? best[0] : null
}

/** Persian digits; "—" for a missing value. */
export const heartRateFa = (value: number | null | undefined, digits = 0) =>
    value === null || value === undefined || !Number.isFinite(value)
        ? "—"
        : new Intl.NumberFormat("fa-IR", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value)

// ------------------------------------------------------------------ chart geometry

const r1 = (v: number) => Math.round(v * 10) / 10

/**
 * SVG paths for the pulse waveform in a w × h box: the line, the area under it, and the
 * beats (local peaks above 0.45, as the mirror marks them).
 */
export const pulseWaveGeometry = (wave: number[], w: number, h: number, pad = 6) => {
    if (wave.length < 2) return null
    const amp = ((h - 2 * pad) / 2) * 0.9
    const x = (i: number) => r1((i / (wave.length - 1)) * w)
    const y = (v: number) => r1(h / 2 - Math.max(-1, Math.min(1, v)) * amp)
    const points = wave.map((v, i) => `${x(i)},${y(v)}`)
    const line = `M${points.join(" L")}`
    const area = `M0,${h - pad} L${points.join(" L")} L${w},${h - pad} Z`
    const beats: [number, number][] = []
    for (let i = 1; i < wave.length - 1; i++) {
        const v = wave[i]!
        if (v > 0.45 && v >= wave[i - 1]! && v > wave[i + 1]!) beats.push([x(i), y(v)])
    }
    return { line, area, beats }
}

export const SPECTRUM_MIN_BPM = 45
export const SPECTRUM_MAX_BPM = 180
export const SPECTRUM_TICKS = [60, 90, 120, 150, 180]
const FLOOR_DB = -30

/**
 * SVG paths for the spectrum over 45–180 bpm, in dB relative to its peak (floor −30 dB),
 * in a w × h box whose plot starts at `top`; `x` maps a bpm to its position.
 */
export const spectrumGeometry = (psd: [number, number][], w: number, h: number, top = 0) => {
    const x = (bpm: number) => r1(((bpm - SPECTRUM_MIN_BPM) / (SPECTRUM_MAX_BPM - SPECTRUM_MIN_BPM)) * w)
    const inBand = psd.filter(([b]) => b >= SPECTRUM_MIN_BPM && b <= SPECTRUM_MAX_BPM).sort((a, b) => a[0] - b[0])
    if (inBand.length < 2) return { x, line: null, area: null }
    const max = Math.max(...inBand.map(([, p]) => p), 1e-9)
    const y = (p: number) => {
        const db = 10 * Math.log10(Math.max(p / max, 1e-6))
        return r1(top + (Math.max(FLOOR_DB, Math.min(0, db)) / FLOOR_DB) * (h - top))
    }
    const points = inBand.map(([b, p]) => `${x(b)},${y(p)}`)
    return {
        x,
        line: `M${points.join(" L")}`,
        area: `M${x(inBand[0]![0])},${h} L${points.join(" L")} L${x(inBand[inBand.length - 1]![0])},${h} Z`,
    }
}
