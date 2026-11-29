<script setup lang="ts">
import { GOAL_TEXT, PLAN_STATUS, usePlans, type PlanRequest } from "~/composables/usePlans"

/**
 * My Plan: the live (published) plan with its version and feedback, the status of a
 * request still being prepared, and earlier requests.
 */
definePageMeta({
  layout: "main",
  middleware: ["normal-auth"]
})
useHead({ title: "اکتین - برنامه من" })

const plans = usePlans()
const live = shallowRef<PlanRequest | null>(null)
const requests = shallowRef<PlanRequest[]>([])
const state = shallowRef<"loading" | "ready" | "error">("loading")

const load = async () => {
  try {
    const [plan, list] = await Promise.all([plans.myPlan(), plans.requests()])
    live.value = plan
    requests.value = list
    state.value = "ready"
  } catch (error: any) {
    if ((error?.status ?? error?.statusCode) === 401) {
      useAuthStore().logout()
      return location.replace("/")
    }
    state.value = "error"
  }
}
/** Requests still being prepared that are not the live one. */
const preparing = computed(() => requests.value.filter(r =>
    r.id !== live.value?.id && (r.status === "drafting" || r.status === "pending_review" || r.status === "needs_review")))

// While a plan is being written, check again every few seconds: it goes live on its own.
usePlanPolling(() => preparing.value.some(r => r.status === "drafting"), load)
onMounted(load)
const earlier = computed(() => requests.value.filter(r => r.id !== live.value?.id && !preparing.value.includes(r)))

const cancel = async (r: PlanRequest) => {
  if (!confirm("درخواست برنامه لغو شود؟")) return
  try {
    await plans.cancel(r.id)
    await load()
  } catch {
    useToast.error("لغو انجام نشد.")
  }
}
</script>

<template>
  <div class="flex flex-col items-center w-full px-4 pt-6 pb-10">
    <div class="w-full max-w-[500px] flex flex-col gap-5">
      <h1 class="text-title-sm font-bold text-fg">برنامه من</h1>

      <div v-if="state === 'loading'" class="flex flex-col gap-3">
        <Skeletor width="100%" height="180px" class="rounded-3xl"/>
        <Skeletor width="100%" height="96px" class="rounded-3xl"/>
      </div>

      <ThemeEmptyState v-else-if="state === 'error'" icon="cloud_off" title="بارگذاری نشد">
        <DsButton class="mt-4" @click="state = 'loading'; load()">تلاش دوباره</DsButton>
      </ThemeEmptyState>

      <template v-else>
        <template v-if="live">
          <PlanVersion :request="live"/>
          <PlanFeedback :request="live" @updated="(r) => live = r"/>
        </template>

        <section v-if="preparing.length" class="flex flex-col gap-3">
          <h2 v-if="live" class="text-body font-bold text-fg">درخواست در حال بررسی</h2>
          <PlanStatus v-for="r in preparing" :key="r.id" :request="r" @cancel="cancel(r)"/>
        </section>

        <ThemeEmptyState v-if="!live && !preparing.length" icon="exercise" title="هنوز برنامه‌ای ندارید">
          بر اساس آخرین ارزیابی آینه، هدف و زمان خود را بگویید تا برنامه تمرینی اصلاحی‌تان ساخته شود. متخصص شما آن را بررسی می‌کند.
          <DsButton class="mt-4" @click="$router.push('/plan/request')">درخواست برنامه تمرینی اصلاحی</DsButton>
        </ThemeEmptyState>

        <DsButton v-else-if="live && !preparing.length" variant="ghost" block class="text-fg-muted"
                  @click="$router.push('/plan/request')">
          <MaterialSymbols theme="rounded">add</MaterialSymbols>
          درخواست برنامه بر اساس ارزیابی جدید
        </DsButton>

        <section v-if="earlier.length" class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">درخواست‌های قبلی</h2>
          <NuxtLink v-for="r in earlier" :key="r.id" :to="`/plan/${r.id}`"
                    class="flex items-center justify-between gap-2 rounded-card bg-surface-2 px-4 py-3">
            <span>
              <span class="block text-body font-semibold text-fg">{{ GOAL_TEXT[r.goal] }}</span>
              <span class="block text-caption text-fg-muted">{{ faDate(r.created_at) }}</span>
            </span>
            <DsBadge :tone="PLAN_STATUS[r.status].tone">{{ PLAN_STATUS[r.status].text }}</DsBadge>
          </NuxtLink>
        </section>
      </template>
    </div>
  </div>
</template>
