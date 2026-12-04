import { describe, expect, it } from 'vitest'
import {
  hasHeartRateTelemetry, heartRateFa, pulseWaveGeometry, readHeartRateMetrics, signalQualityOf, spectrumGeometry, spectrumPeak,
} from '../app/utils/heartRate'
import { measurementRows } from '../app/utils/app'

describe('heart rate telemetry', () => {
  it('reads a full result from the mirror', () => {
    const m = readHeartRateMetrics({
      bpm: 72, hrv_ms: 41.2, sdnn_ms: 55, snr_db: 7.4, signal_quality: 'good',
      wave: [0, 0.5, -0.2], wave_hz: 15, psd: [[60, 0.2], [72, 1], [90, 0.1]], psd_peak_bpm: 72,
    })
    expect(m).toMatchObject({ bpm: 72, hrvMs: 41.2, sdnnMs: 55, snrDb: 7.4, quality: 'good', waveHz: 15, psdPeakBpm: 72 })
    expect(m.wave).toHaveLength(3)
    expect(m.psd).toHaveLength(3)
    expect(hasHeartRateTelemetry(m)).toBe(true)
  })

  it('shows nothing extra for an older result with only bpm', () => {
    const m = readHeartRateMetrics({ bpm: 70, samples_bpm: [70, 71], duration_s: 15 })
    expect(m).toMatchObject({ hrvMs: null, sdnnMs: null, snrDb: null, quality: null, psdPeakBpm: null })
    expect(m.wave).toEqual([])
    expect(hasHeartRateTelemetry(m)).toBe(false)
    expect(hasHeartRateTelemetry(readHeartRateMetrics(null))).toBe(false)
  })

  it('treats nulls and junk as missing', () => {
    const m = readHeartRateMetrics({ bpm: 70, hrv_ms: null, snr_db: 'x', signal_quality: 'great', wave: [0.1, null, NaN], psd: [[60], [70, 'a'], [80, 0.5]] })
    expect(m.hrvMs).toBeNull()
    expect(m.quality).toBeNull()
    expect(m.wave).toEqual([0.1])
    expect(m.psd).toEqual([[80, 0.5]])
    // Without psd_peak_bpm the peak comes from the spectrum.
    expect(m.psdPeakBpm).toBe(80)
  })

  it('grades signal quality like the mirror when the backend sent none', () => {
    expect(signalQualityOf(6)).toBe('good')
    expect(signalQualityOf(0)).toBe('fair')
    expect(signalQualityOf(-0.1)).toBe('low')
    expect(signalQualityOf(null)).toBeNull()
    expect(readHeartRateMetrics({ bpm: 70, snr_db: 2 }).quality).toBe('fair')
    expect(readHeartRateMetrics({ bpm: 70, snr_db: 2, signal_quality: 'low' }).quality).toBe('low')
  })

  it('formats with Persian digits', () => {
    expect(heartRateFa(72)).toBe('۷۲')
    expect(heartRateFa(7.44, 1)).toBe('۷٫۴')
    expect(heartRateFa(null)).toBe('—')
  })

  it('marks the beats on the pulse wave', () => {
    const geo = pulseWaveGeometry([0, 1, 0, -1, 0, 0.8, 0], 60, 20)!
    expect(geo.beats).toHaveLength(2)
    expect(geo.line.startsWith('M0,')).toBe(true)
    expect(pulseWaveGeometry([0], 60, 20)).toBeNull()
  })

  it('draws the spectrum over 45–180 bpm only', () => {
    expect(spectrumPeak([[60, 0.2], [75, 0.9], [90, 0.3]])).toBe(75)
    const geo = spectrumGeometry([[30, 5], [60, 0.2], [75, 1], [200, 9]], 135, 30)
    expect(geo.x(45)).toBe(0)
    expect(geo.x(180)).toBe(135)
    // The highest in-band bin sits at the top.
    expect(geo.line).toBe('M15,7 L30,0')
    expect(spectrumGeometry([[60, 1]], 100, 30).line).toBeNull()
  })

  it('keeps the telemetry out of the plain value rows', () => {
    const rows = measurementRows({ bpm: 72, duration_s: 15, hrv_ms: 40, sdnn_ms: 50, snr_db: 7, signal_quality: 'good', wave_hz: 15, psd_peak_bpm: 72 })
    expect(rows.map((r) => r.key)).toEqual(['bpm', 'duration_s'])
  })
})
