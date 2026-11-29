<script setup lang="ts">
import {
  EQUIPMENT_TEXT, EXPERIENCE_TEXT, GOAL_TEXT, PLACE_TEXT, TEST_TEXT, usePlans, type PlanRequest,
} from "~/composables/usePlans"

/** One plan request: its status or live version, and what the member sent with it. */
definePageMeta({
  layout: "main",
  middleware: ["normal-auth"]
})
useHead({ title: "اکتین - درخواست برنامه" })

const route = useRoute()
const router = useRouter()
const plans = usePlans()
const id = route.params.id as string
const request = shallowRef<PlanRequest | null>(null)
const state = shallowRef<"loading" | "ready" | "error">("loading")

const load = async () => {
  try {
    request.value = await plans.request(id)
    state.value = "ready"
  } catch (error: any) {
    const status = error?.status ?? error?.statusCode
    if (status === 401) {
      useAuthStore().logout()
      return location.replace("/")
    }
    if (status === 404) {
      useToast.error("این درخواست پیدا نشد.")
      return router.replace("/plan")
    }
    state.value = "error"
  }
}
onMounted(() => {
  if (route.query.act === "sent") useToast.success("درخواست شما ارسال شد.")
  load()
})

// The first plan goes live a few seconds after the request: then show it in My Plan.
usePlanPolling(() => request.value?.status === "drafting", async () => {
  await load()
  if (request.value?.active) {
    useToast.success("برنامه شما آماده است.")
    await router.replace("/plan")
  }
})

const cancel = async () => {
  if (!confirm("درخواست برنامه لغو شود؟")) return
  try {
    request.value = await plans.cancel(id)
  } catch {
    useToast.error("لغو انجام نشد.")
  }
}
</script>

<template>
  <div class="flex flex-col items-center w-full px-4 pt-6 pb-10">
    <div class="w-full max-w-[500px] flex flex-col gap-5">
      <header class="flex items-center gap-2">
        <button type="button" aria-label="بازگشت" class="p-1 -mr-1" @click="$router.push('/plan')">
          <MaterialSymbols theme="rounded" class="text-fg">arrow_forward</MaterialSymbols>
        </button>
        <h1 class="text-title-sm font-bold text-fg">درخواست برنامه</h1>
      </header>

      <Skeletor v-if="state === 'loading'" width="100%" height="200px" class="rounded-3xl"/>

      <ThemeEmptyState v-else-if="state === 'error'" icon="cloud_off" title="بارگذاری نشد">
        <DsButton class="mt-4" @click="state = 'loading'; load()">تلاش دوباره</DsButton>
      </ThemeEmptyState>

      <template v-else-if="request">
        <template v-if="request.active">
          <PlanVersion :request="request"/>
          <PlanFeedback :request="request" @updated="(r) => request = r"/>
        </template>
        <PlanStatus v-else :request="request" @cancel="cancel"/>

        <DsCard tone="canvas" class="flex flex-col gap-1" data-testid="plan-request-sent">
          <h2 class="text-body font-bold text-fg mb-1">آنچه ارسال کردید</h2>
          <ThemeInfoRow title="هدف" :value="GOAL_TEXT[request.goal]"/>
          <p v-if="request.goal_note" class="text-body-sm text-fg-muted leading-6">{{ request.goal_note }}</p>
          <ThemeInfoRow title="سابقه تمرین" :value="EXPERIENCE_TEXT[request.experience]"/>
          <ThemeInfoRow title="زمان" :value="`${persianNumber(String(request.days_per_week))} روز در هفته، ${persianNumber(String(request.session_minutes))} دقیقه`"/>
          <ThemeInfoRow title="تجهیزات" :value="request.equipment.map(e => EQUIPMENT_TEXT[e]).join('، ') || '-'"/>
          <ThemeInfoRow v-if="request.place" title="محل تمرین" :value="PLACE_TEXT[request.place]"/>
          <ThemeInfoRow title="ارزیابی" :value="faDate(request.measured_at)"/>
          <ThemeInfoRow title="داده‌های اشتراک‌گذاشته" :value="request.shared.map(t => TEST_TEXT[t]).join('، ') || 'هیچ'"/>
          <p v-if="request.limitations" class="text-body-sm text-fg leading-6 mt-1">
            <span class="font-semibold">محدودیت‌ها: </span>{{ request.limitations }}
          </p>
        </DsCard>
      </template>
    </div>
  </div>
</template>
