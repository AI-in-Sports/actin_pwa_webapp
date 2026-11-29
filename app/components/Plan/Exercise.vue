<script setup lang="ts">
import { EQUIPMENT_TEXT, exerciseDose, restText, type PlanExercise } from "~/composables/usePlans"

/** One exercise of a session: name and dose, opening to intensity, rest, cue and alternative. */
defineProps<{ exercise: PlanExercise, index: number }>()
const open = shallowRef(false)
</script>

<template>
  <li class="border-b border-border last:border-b-0">
    <button type="button" class="w-full flex items-center gap-3 py-3 text-right" :aria-expanded="open" @click="open = !open">
      <span class="w-7 h-7 shrink-0 rounded-full bg-surface-3 text-fg-muted text-caption flex items-center justify-center">
        {{ persianNumber(String(index + 1)) }}
      </span>
      <span class="flex-grow min-w-0">
        <span class="block text-body font-semibold text-fg leading-6">{{ exercise.name }}</span>
        <span class="block text-body-sm text-fg-muted" dir="rtl">{{ exerciseDose(exercise) }} · {{ EQUIPMENT_TEXT[exercise.equipment] ?? exercise.equipment }}</span>
      </span>
      <MaterialSymbols theme="rounded" class="text-fg-subtle transition" :class="{ 'rotate-180': open }">expand_more</MaterialSymbols>
    </button>

    <div v-if="open" class="pb-3 pr-10 flex flex-col gap-2 text-body-sm">
      <ThemeInfoRow title="شدت" :value="exercise.intensity"/>
      <ThemeInfoRow title="استراحت بین ست‌ها" :value="restText(exercise.rest_seconds)"/>
      <p class="rounded-input bg-surface-2 p-3 text-fg leading-6">
        <span class="font-semibold">نکته اجرا: </span>{{ exercise.technique_cue }}
      </p>
      <p v-if="exercise.alternative" class="text-fg-muted leading-6">
        <span class="font-semibold text-fg">جایگزین: </span>{{ exercise.alternative }}
      </p>
      <a v-if="exercise.link" :href="exercise.link" target="_blank" rel="noopener noreferrer"
         class="inline-flex items-center gap-1 text-info w-fit">
        <MaterialSymbols theme="rounded" class="text-[18px]">play_circle</MaterialSymbols>
        آموزش حرکت
      </a>
    </div>
  </li>
</template>
