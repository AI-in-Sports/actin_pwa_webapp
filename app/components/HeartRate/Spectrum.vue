<script setup lang="ts">
// «طیف ضربان»: the Welch power spectrum of the pulse over 45–180 beats per minute, in dB
// relative to its peak, with the heart rate peak marked, as on the mirror.
const props = defineProps<{ psd: [number, number][], peakBpm?: number | null }>()

const W = 320
const H = 104
const TOP = 8
const gradId = `hr-psd-${useId()}`
const geo = computed(() => spectrumGeometry(props.psd, W, H, TOP))
const peak = computed(() => {
  const b = props.peakBpm ?? spectrumPeak(props.psd)
  return b !== null && b >= SPECTRUM_MIN_BPM && b <= SPECTRUM_MAX_BPM ? b : null
})
/** Peak position along the axis, 0..100 %. */
const peakPct = computed(() => (peak.value === null ? 0 : (geo.value.x(peak.value) / W) * 100))
const label = computed(() =>
    `${HEART_RATE_TEXT.psd}` + (peak.value !== null ? `: قله در ${heartRateFa(peak.value)} ${HEART_RATE_TEXT.bpmUnit}` : ""))
</script>

<template>
  <figure v-if="geo.line" class="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3" data-testid="hr-spectrum" :data-bins="psd.length" :data-peak="peak ?? ''">
    <figcaption class="flex items-baseline justify-between gap-2">
      <span class="text-[15px] font-bold text-fg">{{ HEART_RATE_TEXT.psd }}</span>
      <span class="text-[12px] text-fg-muted">{{ HEART_RATE_TEXT.bpmUnit }}</span>
    </figcaption>
    <div class="relative" dir="ltr">
      <!-- Peak label above the chart, kept inside the box at the edges. -->
      <div class="relative h-[24px]">
        <span v-if="peak !== null" data-testid="hr-spectrum-peak"
              class="absolute top-0 whitespace-nowrap rounded-full bg-accent px-[10px] py-[2px] text-[12px] font-bold text-on-accent"
              :style="{ left: `clamp(0px, calc(${peakPct}% - 32px), calc(100% - 64px))` }" dir="rtl">
          {{ heartRateFa(peak) }} {{ HEART_RATE_TEXT.peakUnit }}
        </span>
      </div>
      <svg :viewBox="`0 0 ${W} ${H}`" class="h-[104px] w-full text-accent" preserveAspectRatio="none" role="img" :aria-label="label">
        <defs>
          <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="currentColor" stop-opacity="0.35"/>
            <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <g class="text-border" stroke="currentColor" stroke-width="1">
          <line v-for="t in SPECTRUM_TICKS" :key="t" :x1="geo.x(t)" :x2="geo.x(t)" :y1="TOP" :y2="H" vector-effect="non-scaling-stroke"/>
        </g>
        <path :d="geo.area!" :fill="`url(#${gradId})`"/>
        <path :d="geo.line" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        <line v-if="peak !== null" :x1="geo.x(peak)" :x2="geo.x(peak)" :y1="TOP" :y2="H" class="text-fg" stroke="currentColor"
              stroke-opacity="0.7" stroke-width="1.5" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
      </svg>
      <div class="relative mt-[2px] h-[16px] text-[11px] text-fg-muted tabular-nums">
        <span v-for="t in SPECTRUM_TICKS" :key="t" class="absolute top-0"
              :class="t === SPECTRUM_MAX_BPM ? '-translate-x-full' : '-translate-x-1/2'"
              :style="{ left: `${(geo.x(t) / W) * 100}%` }">{{ heartRateFa(t) }}</span>
      </div>
    </div>
    <p class="text-[12px] text-fg-muted">{{ HEART_RATE_TEXT.psdNote }}</p>
  </figure>
</template>
