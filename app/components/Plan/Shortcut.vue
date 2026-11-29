<script setup lang="ts">
import { PLAN_STATUS, sessionLabel, sessionName, usePlans, useNextSession, type PlanRequest } from "~/composables/usePlans"

/** Home's shortcut to My Plan: the live plan and its next session, a pending request, or an invitation. */
const plans = usePlans()
const live = shallowRef<PlanRequest | null>(null)
const pending = shallowRef<PlanRequest | null>(null)
const loaded = shallowRef(false)

onMounted(async () => {
  try {
    const [plan, list] = await Promise.all([plans.myPlan(), plans.requests()])
    live.value = plan
    pending.value = list.find(r => r.status === "drafting" || r.status === "pending_review" || r.status === "needs_review") ?? null
  } catch { /* the shortcut is optional */ }
  loaded.value = true
})

const { next } = useNextSession(
    () => live.value?.id ?? "", () => live.value?.active?.version ?? 0, () => live.value?.active?.plan.sessions.length ?? 0)
const nextSession = computed(() => live.value?.active?.plan.sessions[next.value] ?? null)
</script>

<template>
  <NuxtLink v-if="loaded" :to="live || pending ? '/plan' : '/plan/request'" data-testid="plan-shortcut"
            class="w-full flex items-center gap-3 rounded-card border border-border bg-canvas p-card">
    <span class="w-11 h-11 shrink-0 rounded-full bg-accent/10 flex items-center justify-center">
      <MaterialSymbols theme="rounded" class="text-accent">exercise</MaterialSymbols>
    </span>
    <span class="flex-grow min-w-0">
      <span class="flex items-center gap-2">
        <span class="text-body font-bold text-fg">برنامه من</span>
        <DsBadge v-if="live" tone="success">نسخه {{ persianNumber(String(live.active!.version)) }}</DsBadge>
        <DsBadge v-else-if="pending" :tone="PLAN_STATUS[pending.status].tone">{{ PLAN_STATUS[pending.status].text }}</DsBadge>
      </span>
      <span class="block text-body-sm text-fg-muted truncate">
        <template v-if="live && nextSession">جلسه بعدی: {{ sessionLabel(next) }} · {{ sessionName(nextSession) }}</template>
        <template v-else-if="pending">برنامه شما در حال آماده‌سازی است.</template>
        <template v-else>بر اساس همین ارزیابی، برنامه تمرینی اصلاحی بگیرید.</template>
      </span>
    </span>
    <MaterialSymbols theme="rounded" class="text-fg-subtle">chevron_left</MaterialSymbols>
  </NuxtLink>
</template>
