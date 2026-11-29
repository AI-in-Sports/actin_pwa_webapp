<script setup lang="ts">
import { planReviewDate, sessionLabel, sessionName, useNextSession, type PlanRequest } from "~/composables/usePlans"

/**
 * The published plan: goal, duration, sessions per week, review date and who published
 * which version, then the next session first and every session with its exercises.
 */
const props = defineProps<{ request: PlanRequest }>()

const version = computed(() => props.request.active!)
const plan = computed(() => version.value.plan)
const { next, markDone } = useNextSession(
    () => props.request.id, () => version.value.version, () => plan.value.sessions.length)

const opened = shallowRef<number | null>(null)
watch(next, (n) => { opened.value = n }, { immediate: true })

const sessionDone = () => {
  markDone()
  useToast.success("آفرین! جلسه بعدی آماده است.")
}
</script>

<template>
  <div class="flex flex-col gap-4 w-full">
    <DsCard class="flex flex-col gap-3">
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="text-caption text-fg-muted">برنامه من</p>
          <h2 class="text-title-sm font-bold text-fg">{{ plan.title }}</h2>
        </div>
        <DsBadge tone="success">نسخه {{ persianNumber(String(version.version)) }}</DsBadge>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="rounded-input bg-surface-2 p-2">
          <p class="text-caption text-fg-muted">مدت</p>
          <p class="text-body font-semibold text-fg">{{ persianNumber(String(plan.duration_weeks)) }} هفته</p>
        </div>
        <div class="rounded-input bg-surface-2 p-2">
          <p class="text-caption text-fg-muted">جلسه در هفته</p>
          <p class="text-body font-semibold text-fg">{{ persianNumber(String(plan.sessions_per_week)) }}</p>
        </div>
        <div class="rounded-input bg-surface-2 p-2">
          <p class="text-caption text-fg-muted">بازبینی</p>
          <p class="text-body-sm font-semibold text-fg">{{ faDate(planReviewDate(version)) }}</p>
        </div>
      </div>
      <ThemeInfoRow title="هدف" :value="plan.goal"/>
      <p v-if="version.source === 'ai'" class="rounded-input bg-info/[0.08] p-3 text-body-sm text-fg leading-6 flex gap-2">
        <MaterialSymbols theme="rounded" class="text-info text-[20px] shrink-0">auto_awesome</MaterialSymbols>
        <span>
          این برنامه بر اساس ارزیابی شما ساخته شده است. {{ request.specialist.name ?? "متخصص شما" }} آن را بررسی می‌کند و اگر تغییری لازم باشد، نسخه جدید همین‌جا نمایش داده می‌شود.
        </span>
      </p>
      <p class="text-caption text-fg-muted">
        <template v-if="version.source === 'ai'">ساخته شده در {{ faDate(version.published_at) }}</template>
        <template v-else>منتشر شده توسط {{ version.published_by_name ?? request.specialist.name ?? "متخصص شما" }} · {{ faDate(version.published_at) }}</template>
      </p>
    </DsCard>

    <DsCard v-if="plan.cautions?.length" tone="canvas" class="flex flex-col gap-1">
      <p class="text-body-sm font-semibold text-warning flex items-center gap-1">
        <MaterialSymbols theme="rounded" class="text-[18px]">info</MaterialSymbols>
        پیش از شروع
      </p>
      <p v-for="c in plan.cautions" :key="c" class="text-body-sm text-fg leading-6">{{ c }}</p>
    </DsCard>

    <section v-for="(s, i) in plan.sessions" :key="i"
             class="rounded-card border p-card flex flex-col gap-2"
             :class="i === next ? 'border-accent bg-accent/5' : 'border-border bg-canvas'">
      <button type="button" class="flex items-center justify-between gap-2 text-right" :aria-expanded="opened === i" @click="opened = opened === i ? null : i">
        <span class="min-w-0">
          <span class="flex items-center gap-2">
            <span class="text-body-lg font-bold text-fg">{{ sessionLabel(i) }}</span>
            <DsBadge v-if="i === next" tone="accent">جلسه بعدی</DsBadge>
          </span>
          <span class="block text-body font-semibold text-fg">{{ sessionName(s) }}</span>
          <span class="block text-body-sm text-fg-muted">{{ s.focus }} · {{ persianNumber(String(s.exercises.length)) }} حرکت</span>
        </span>
        <MaterialSymbols theme="rounded" class="text-fg-subtle transition" :class="{ 'rotate-180': opened === i }">expand_more</MaterialSymbols>
      </button>

      <template v-if="opened === i">
        <p class="text-body-sm text-fg-muted leading-6"><span class="font-semibold text-fg">گرم کردن: </span>{{ s.warmup }}</p>
        <ol class="flex flex-col">
          <PlanExercise v-for="(e, j) in s.exercises" :key="e.name + j" :exercise="e" :index="j"/>
        </ol>
        <p v-if="s.cooldown" class="text-body-sm text-fg-muted leading-6"><span class="font-semibold text-fg">سرد کردن: </span>{{ s.cooldown }}</p>
        <DsButton v-if="i === next" variant="accent" block @click="sessionDone">
          <MaterialSymbols theme="rounded">task_alt</MaterialSymbols>
          این جلسه را انجام دادم
        </DsButton>
      </template>
    </section>

    <DsCard tone="canvas" class="flex flex-col gap-1">
      <p class="text-body-sm font-semibold text-fg">پیشرفت تمرین</p>
      <p class="text-body-sm text-fg-muted leading-6">{{ plan.progression }}</p>
    </DsCard>
  </div>
</template>
