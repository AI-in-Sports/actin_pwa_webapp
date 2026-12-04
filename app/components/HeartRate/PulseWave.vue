<script setup lang="ts">
// «موج نبض»: the PPG pulse waveform of the final measuring window, newest on the
// right, with each beat marked, as on the mirror's result screen.
const props = defineProps<{ wave: number[], hz?: number | null }>()

const W = 320
const H = 96
const gradId = `hr-wave-${useId()}`
const geo = computed(() => pulseWaveGeometry(props.wave, W, H))
const seconds = computed(() => (props.hz && props.hz > 0 ? Math.round(props.wave.length / props.hz) : null))
const label = computed(() =>
    `${HEART_RATE_TEXT.wave}: ${heartRateFa(geo.value?.beats.length ?? 0)} ضربان`
    + (seconds.value ? ` در ${heartRateFa(seconds.value)} ثانیه` : ""))
</script>

<template>
  <figure v-if="geo" class="flex flex-col gap-2 rounded-2xl bg-surface-2 p-3" data-testid="hr-pulse-wave" :data-points="wave.length">
    <figcaption class="flex items-baseline justify-between gap-2">
      <span class="text-[15px] font-bold text-fg">
        {{ HEART_RATE_TEXT.wave }}
        <span class="text-[11px] font-normal text-fg-subtle" dir="ltr">{{ HEART_RATE_TEXT.waveAbbr }}</span>
      </span>
      <span v-if="seconds" class="text-[12px] text-fg-muted">{{ heartRateFa(seconds) }} ثانیه‌ی آخر</span>
    </figcaption>
    <div class="relative h-[96px]" dir="ltr">
      <svg :viewBox="`0 0 ${W} ${H}`" class="absolute inset-0 h-full w-full text-danger" preserveAspectRatio="none" role="img" :aria-label="label">
        <defs>
          <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="currentColor" stop-opacity="0.3"/>
            <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <g class="text-border" stroke="currentColor" stroke-width="1">
          <line v-for="i in 3" :key="i" x1="0" :x2="W" :y1="(H / 4) * i" :y2="(H / 4) * i" vector-effect="non-scaling-stroke"/>
        </g>
        <path :d="geo.area" :fill="`url(#${gradId})`"/>
        <path :d="geo.line" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      </svg>
      <!-- The beats as HTML dots over the chart, so they stay round however the chart stretches. -->
      <span v-for="([x, y], i) in geo.beats" :key="i" aria-hidden="true" data-beat
            class="absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg"
            :style="{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` }"/>
    </div>
    <p class="text-[12px] text-fg-muted">{{ HEART_RATE_TEXT.waveNote }}</p>
  </figure>
</template>
