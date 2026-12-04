<script setup lang="ts">
// Heart rate telemetry from the mirror: «کیفیت سیگنال», «تغییرپذیری ضربان» (RMSSD
// «ضربه‌به‌ضربه», SDNN «کلی»), and the charts «موج نبض» and «طیف ضربان». Each part shows
// only when the result has it, so older results (bpm only) render nothing here.
const props = withDefaults(defineProps<{
  data: Record<string, unknown> | null | undefined
  /** Also show the «ضربان قلب» tile (when the page does not show the bpm itself). */
  showBpm?: boolean
}>(), { showBpm: false })

const m = computed(() => readHeartRateMetrics(props.data))
const hasHrv = computed(() => m.value.hrvMs !== null || m.value.sdnnMs !== null)
const hasTiles = computed(() => (props.showBpm && m.value.bpm !== null) || m.value.snrDb !== null || m.value.quality !== null || hasHrv.value)
const toneText = { success: "text-success", warning: "text-warning", danger: "text-danger" } as const
const toneBg = { success: "bg-success/10", warning: "bg-warning/10", danger: "bg-danger/10" } as const
const tone = computed(() => (m.value.quality ? SIGNAL_QUALITY_TONE[m.value.quality] : null))
</script>

<template>
  <div v-if="hasHeartRateTelemetry(m) || (showBpm && m.bpm !== null)" class="flex flex-col gap-3" data-testid="hr-metrics" dir="rtl">
    <div v-if="hasTiles" class="grid grid-cols-2 gap-2">
      <!-- ضربان قلب -->
      <section v-if="showBpm && m.bpm !== null" class="flex flex-col gap-1 rounded-2xl bg-surface-2 p-3" data-tile="pulse">
        <span class="text-[13px] font-medium text-fg-muted">{{ HEART_RATE_TEXT.pulse }}</span>
        <span class="text-[22px] font-bold text-fg">{{ heartRateFa(m.bpm) }}</span>
        <span class="text-[11px] text-fg-subtle">{{ HEART_RATE_TEXT.bpmUnit }}</span>
      </section>

      <!-- کیفیت سیگنال -->
      <section v-if="m.snrDb !== null || m.quality !== null" class="flex flex-col gap-1 rounded-2xl bg-surface-2 p-3" data-tile="sqi" :data-level="m.quality ?? ''">
        <span class="text-[13px] font-medium text-fg-muted">
          {{ HEART_RATE_TEXT.sqi }} <span class="text-[11px] font-normal text-fg-subtle" dir="ltr">{{ HEART_RATE_TEXT.sqiAbbr }}</span>
        </span>
        <span class="flex items-center gap-2">
          <span v-if="m.quality && tone" class="rounded-full px-[10px] py-[2px] text-[14px] font-bold" :class="[toneText[tone], toneBg[tone]]">
            {{ SIGNAL_QUALITY_TEXT[m.quality] }}
          </span>
          <span v-if="m.snrDb !== null" class="text-[14px] text-fg">{{ heartRateFa(m.snrDb, 1) }} <span class="text-[11px] text-fg-subtle">{{ HEART_RATE_TEXT.dbUnit }}</span></span>
        </span>
        <span class="text-[11px] leading-5 text-fg-subtle">{{ HEART_RATE_TEXT.sqiNote }}</span>
      </section>

      <!-- تغییرپذیری ضربان -->
      <section v-if="hasHrv" class="flex flex-col gap-1 rounded-2xl bg-surface-2 p-3" data-tile="hrv">
        <span class="text-[13px] font-medium text-fg-muted">
          {{ HEART_RATE_TEXT.hrv }} <span class="text-[11px] font-normal text-fg-subtle" dir="ltr">{{ HEART_RATE_TEXT.hrvAbbr }}</span>
        </span>
        <dl class="grid grid-cols-2 gap-2">
          <div data-value="rmssd">
            <dt class="text-[11px] text-fg-subtle">{{ HEART_RATE_TEXT.rmssd }} <span class="block" dir="ltr">{{ HEART_RATE_TEXT.rmssdAbbr }}</span></dt>
            <dd class="text-[18px] font-bold text-fg">{{ heartRateFa(m.hrvMs) }}</dd>
          </div>
          <div data-value="sdnn">
            <dt class="text-[11px] text-fg-subtle">{{ HEART_RATE_TEXT.sdnn }} <span class="block" dir="ltr">{{ HEART_RATE_TEXT.sdnnAbbr }}</span></dt>
            <dd class="text-[18px] font-bold text-fg">{{ heartRateFa(m.sdnnMs) }}</dd>
          </div>
        </dl>
        <span class="text-[11px] text-fg-subtle">{{ HEART_RATE_TEXT.msUnit }} · {{ HEART_RATE_TEXT.hrvNote }}</span>
      </section>
    </div>

    <p v-if="m.quality === 'low'" class="rounded-2xl bg-danger/10 px-3 py-2 text-[13px] leading-6 text-danger" role="note" data-testid="hr-low-quality">
      {{ HEART_RATE_TEXT.lowQuality }}
    </p>

    <HeartRatePulseWave v-if="m.wave.length >= 2" :wave="m.wave" :hz="m.waveHz"/>
    <HeartRateSpectrum v-if="m.psd.length >= 2" :psd="m.psd" :peak-bpm="m.psdPeakBpm"/>
  </div>
</template>
