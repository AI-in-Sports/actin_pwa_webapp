<script setup lang="ts">
import { SPECIALIST_KIND_TEXT } from "~/composables/useCare"
import { GOAL_TEXT, PLAN_STATUS, type PlanRequest } from "~/composables/usePlans"

/** A request that has no live version yet: where it is and who is handling it. */
const props = defineProps<{ request: PlanRequest }>()
defineEmits<{ (e: "cancel"): void }>()

const specialist = computed(() => {
  const s = props.request.specialist
  const kind = s.kind ? SPECIALIST_KIND_TEXT[s.kind] : "متخصص"
  return s.name ? `${kind} ${s.name}` : kind
})

const steps = computed(() => props.request.status === "drafting"
  ? [
      { text: "درخواست برنامه ثبت شد", done: true },
      { text: "ساخت برنامه بر اساس ارزیابی شما", done: false },
      { text: "نمایش در «برنامه من»", done: false },
    ]
  : [
      { text: "درخواست برنامه ثبت شد", done: true },
      { text: `آماده‌سازی برنامه توسط ${specialist.value}`, done: false },
      { text: "نمایش در «برنامه من»", done: false },
    ])
</script>

<template>
  <DsCard class="flex flex-col gap-3 w-full">
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-body-lg font-bold text-fg">{{ GOAL_TEXT[request.goal] }}</h2>
      <DsBadge :tone="PLAN_STATUS[request.status].tone">{{ PLAN_STATUS[request.status].text }}</DsBadge>
    </div>
    <p class="text-body-sm text-fg-muted">
      {{ specialist }}<template v-if="request.center"> · {{ request.center.name }}</template>
    </p>

    <JourneyTimeline v-if="request.status === 'drafting' || request.status === 'pending_review'" :steps="steps"/>

    <p v-if="request.status === 'drafting'" class="text-body-sm text-fg-muted leading-6">
      برنامه شما بر اساس ارزیابی آماده می‌شود و معمولاً کمتر از یک دقیقه طول می‌کشد. پس از آن، {{ specialist }} برنامه را بررسی می‌کند و در صورت نیاز تغییر می‌دهد.
    </p>
    <p v-if="request.status === 'pending_review'" class="text-body-sm text-fg-muted leading-6">
      {{ specialist }} برنامه شما را آماده می‌کند. پس از آماده شدن، برنامه همین‌جا نمایش داده می‌شود.
    </p>

    <div v-if="request.status === 'needs_review'" class="rounded-input bg-warning/[0.08] p-3 text-body-sm text-fg leading-6">
      پیش از شروع تمرین، یکی از نتایج یا محدودیت‌های شما باید توسط پزشک بررسی شود. {{ specialist }} در این باره با شما هماهنگ می‌کند.
      <p v-if="request.status_note" class="mt-1 text-fg-muted">{{ request.status_note }}</p>
    </div>

    <div v-if="request.status === 'rejected'" class="rounded-input bg-danger/[0.08] p-3 text-body-sm text-fg leading-6">
      {{ specialist }} این درخواست را نپذیرفت.
      <p v-if="request.status_note" class="mt-1 text-fg-muted">{{ request.status_note }}</p>
    </div>

    <DsButton v-if="request.status === 'drafting' || request.status === 'pending_review' || request.status === 'needs_review'"
              variant="ghost" size="sm" class="self-start !px-0 text-fg-muted" @click="$emit('cancel')">
      لغو درخواست
    </DsButton>
  </DsCard>
</template>
