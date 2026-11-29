<script setup lang="ts">
import { SPECIALIST_KIND_TEXT } from "~/composables/useCare"
import type { MirrorTest } from "~/composables/useMirrorLink"
import {
  EQUIPMENT_TEXT, EXPERIENCE_TEXT, GOAL_TEXT, PLACE_TEXT, SESSION_MINUTES, TEST_TEXT, usePlans,
  type PlanEquipment, type PlanExperience, type PlanGoal, type PlanOptions, type PlanPlace,
} from "~/composables/usePlans"

/**
 * Request Training Plan: the source assessment is already selected (?session=, or the
 * newest). The member gives their goal, experience, equipment, time and limitations,
 * chooses one specialist and which tests of that assessment to share.
 */
definePageMeta({
  layout: "main",
  middleware: ["normal-auth"]
})
useHead({ title: "اکتین - درخواست برنامه تمرینی اصلاحی" })

const route = useRoute()
const router = useRouter()
const plans = usePlans()

const options = shallowRef<PlanOptions | null>(null)
const state = shallowRef<"loading" | "ready" | "error">("loading")

const sessionId = shallowRef("")
const specialistId = shallowRef("")
const goal = shallowRef<PlanGoal | null>(null)
const goalNote = shallowRef("")
const experience = shallowRef<PlanExperience | null>(null)
const equipment = ref<PlanEquipment[]>(["bodyweight"])
const place = shallowRef<PlanPlace | null>(null)
const days = shallowRef(3)
const minutes = shallowRef(45)
const limitations = shallowRef("")
const share = ref<MirrorTest[]>([])
const sending = shallowRef(false)
const attempted = shallowRef(false)

const session = computed(() => options.value?.sessions.find(s => s.session_id === sessionId.value) ?? null)

const pickSession = (id: string) => {
  sessionId.value = id
  share.value = [...(options.value?.sessions.find(s => s.session_id === id)?.tests ?? [])]
}

const load = async () => {
  state.value = "loading"
  try {
    options.value = await plans.options()
    const wanted = route.query.session as string | undefined
    const first = options.value.sessions.find(s => s.session_id === wanted) ?? options.value.sessions[0]
    if (first) pickSession(first.session_id)
    // Preselect only when the choice is obvious: one specialist, or one assigned to the member.
    const assigned = options.value.specialists.filter(s => s.assigned)
    const only = options.value.specialists.length === 1 ? options.value.specialists : assigned
    if (only.length === 1) specialistId.value = only[0]!.id
    state.value = "ready"
  } catch (error: any) {
    if ((error?.status ?? error?.statusCode) === 401) {
      useAuthStore().logout()
      return location.replace("/")
    }
    state.value = "error"
  }
}
onMounted(load)

const toggle = <T>(list: T[], value: T) => {
  const i = list.indexOf(value)
  if (i >= 0) list.splice(i, 1)
  else list.push(value)
}

const specialistLabel = (s: PlanOptions["specialists"][number]) =>
  [s.title || SPECIALIST_KIND_TEXT[s.kind], s.first_name, s.last_name].filter(Boolean).join(" ")

const missing = computed(() => {
  const out: string[] = []
  if (!sessionId.value) out.push("ارزیابی")
  if (!goal.value) out.push("هدف")
  if (!experience.value) out.push("سابقه تمرین")
  if (!specialistId.value) out.push("متخصص")
  return out
})

const submit = async () => {
  attempted.value = true
  if (missing.value.length) return useToast.warning(`لطفا ${missing.value.join("، ")} را انتخاب کنید.`)
  sending.value = true
  try {
    const created = await plans.create({
      session_id: sessionId.value,
      specialist_id: specialistId.value,
      goal: goal.value!,
      goal_note: goalNote.value.trim() || undefined,
      experience: experience.value!,
      equipment: equipment.value.length ? equipment.value : ["bodyweight"],
      place: place.value ?? undefined,
      days_per_week: days.value,
      session_minutes: minutes.value,
      limitations: limitations.value.trim() || undefined,
      share: share.value,
    })
    await router.replace(`/plan/${created.id}?act=sent`)
  } catch (error: any) {
    const status = error?.status ?? error?.statusCode
    if (status === 409 && error?.data?.request_id) {
      useToast.info("برای این ارزیابی قبلا درخواست داده‌اید.")
      return router.replace(`/plan/${error.data.request_id}`)
    }
    useToast.error(status === 404 ? "این متخصص یا ارزیابی دیگر در دسترس نیست." : "ارسال درخواست انجام نشد. دوباره تلاش کنید.")
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="flex flex-col items-center w-full px-4 pt-6 pb-10">
    <div class="w-full max-w-[500px] flex flex-col gap-6">
      <header class="flex items-center gap-2">
        <button type="button" aria-label="بازگشت" class="p-1 -mr-1" @click="$router.back()">
          <MaterialSymbols theme="rounded" class="text-fg">arrow_forward</MaterialSymbols>
        </button>
        <h1 class="text-title-sm font-bold text-fg">درخواست برنامه تمرینی اصلاحی</h1>
      </header>

      <div v-if="state === 'loading'" class="flex flex-col gap-3">
        <Skeletor width="100%" height="88px" class="rounded-3xl"/>
        <Skeletor width="100%" height="220px" class="rounded-3xl"/>
      </div>

      <ThemeEmptyState v-else-if="state === 'error'" icon="cloud_off" title="بارگذاری نشد">
        <DsButton class="mt-4" @click="load">تلاش دوباره</DsButton>
      </ThemeEmptyState>

      <ThemeEmptyState v-else-if="!options?.sessions.length" icon="body_system" title="ابتدا یک ارزیابی آینه لازم است">
        برنامه تمرینی اصلاحی بر اساس نتایج آینه هوشمند ساخته می‌شود. پس از تست در یکی از مراکز، کد QR را اسکن کنید.
        <DsButton class="mt-4" @click="$router.push('/scan')">ثبت کد آینه</DsButton>
      </ThemeEmptyState>

      <ThemeEmptyState v-else-if="!options.specialists.length" icon="person_search" title="متخصصی در دسترس نیست">
        مرکزی که در آن تست داده‌اید هنوز مربی یا متخصصی در اکتین ثبت نکرده است. از مرکز بخواهید متخصص خود را اضافه کند.
      </ThemeEmptyState>

      <form v-else class="flex flex-col gap-6" novalidate @submit.prevent="submit">
        <!-- Source assessment -->
        <section class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">بر اساس ارزیابی</h2>
          <div class="flex flex-col gap-2" role="radiogroup">
            <button v-for="s in options.sessions.slice(0, 4)" :key="s.session_id" type="button" role="radio"
                    :aria-checked="sessionId === s.session_id"
                    class="flex items-center justify-between gap-2 rounded-card border p-card text-right"
                    :class="sessionId === s.session_id ? 'border-primary bg-surface-2' : 'border-border bg-canvas'"
                    @click="pickSession(s.session_id)">
              <span>
                <span class="block text-body font-semibold text-fg">{{ faDate(s.measured_at) }}</span>
                <span class="block text-body-sm text-fg-muted">{{ s.tests.map(t => TEST_TEXT[t]).join("، ") }}</span>
              </span>
              <MaterialSymbols theme="rounded" :filled="sessionId === s.session_id"
                               :class="sessionId === s.session_id ? 'text-fg' : 'text-fg-subtle'">
                {{ sessionId === s.session_id ? 'radio_button_checked' : 'radio_button_unchecked' }}
              </MaterialSymbols>
            </button>
          </div>
        </section>

        <!-- Goal -->
        <section class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">هدف شما <span class="text-danger" v-if="attempted && !goal">*</span></h2>
          <div class="flex flex-wrap gap-2" role="radiogroup">
            <PlanChoice v-for="(text, key) in GOAL_TEXT" :key="key" :selected="goal === key" @toggle="goal = key">{{ text }}</PlanChoice>
          </div>
          <input v-model="goalNote" maxlength="500" placeholder="توضیح بیشتر (اختیاری)"
                 class="w-full rounded-input border border-border bg-canvas px-3 h-control-md text-body text-fg outline-none focus:border-fg">
        </section>

        <!-- Experience -->
        <section class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">سابقه تمرین <span class="text-danger" v-if="attempted && !experience">*</span></h2>
          <div class="flex flex-wrap gap-2" role="radiogroup">
            <PlanChoice v-for="(text, key) in EXPERIENCE_TEXT" :key="key" :selected="experience === key" @toggle="experience = key">{{ text }}</PlanChoice>
          </div>
        </section>

        <!-- Equipment and place -->
        <section class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">تجهیزات در دسترس</h2>
          <div class="flex flex-wrap gap-2">
            <PlanChoice v-for="(text, key) in EQUIPMENT_TEXT" :key="key" multiple
                        :selected="equipment.includes(key)" @toggle="toggle(equipment, key)">{{ text }}</PlanChoice>
          </div>
          <h3 class="text-body-sm font-semibold text-fg mt-2">محل تمرین</h3>
          <div class="flex flex-wrap gap-2" role="radiogroup">
            <PlanChoice v-for="(text, key) in PLACE_TEXT" :key="key" :selected="place === key"
                        @toggle="place = place === key ? null : key">{{ text }}</PlanChoice>
          </div>
        </section>

        <!-- Time -->
        <section class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">زمان</h2>
          <p class="text-body-sm text-fg-muted">چند روز در هفته می‌توانید تمرین کنید؟</p>
          <div class="grid grid-cols-7 gap-1" role="radiogroup">
            <button v-for="d in 7" :key="d" type="button" role="radio" :aria-checked="days === d"
                    class="h-control-md rounded-input border text-body font-semibold"
                    :class="days === d ? 'bg-primary text-on-primary border-primary' : 'bg-canvas text-fg border-border'"
                    @click="days = d">{{ persianNumber(String(d)) }}</button>
          </div>
          <p class="text-body-sm text-fg-muted mt-2">هر جلسه چند دقیقه؟</p>
          <div class="flex flex-wrap gap-2" role="radiogroup">
            <PlanChoice v-for="m in SESSION_MINUTES" :key="m" :selected="minutes === m" @toggle="minutes = m">
              {{ persianNumber(String(m)) }} دقیقه
            </PlanChoice>
          </div>
        </section>

        <!-- Limitations -->
        <section class="flex flex-col gap-2">
          <label for="plan-limitations" class="text-body font-bold text-fg">محدودیت‌ها یا آسیب‌ها</label>
          <textarea id="plan-limitations" v-model="limitations" rows="3" maxlength="1000"
                    placeholder="مثلا: زانوی چپ هنگام بالا رفتن از پله درد می‌گیرد. اگر چیزی نیست خالی بگذارید."
                    class="w-full rounded-input border border-border bg-canvas p-3 text-body text-fg outline-none focus:border-fg"/>
        </section>

        <!-- Specialist -->
        <section class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">متخصص بررسی‌کننده <span class="text-danger" v-if="attempted && !specialistId">*</span></h2>
          <p class="text-body-sm text-fg-muted">یک نفر را انتخاب کنید. او برنامه را بررسی و تنظیم می‌کند.</p>
          <div class="flex flex-col gap-2" role="radiogroup">
            <button v-for="s in options.specialists" :key="s.id" type="button" role="radio" :aria-checked="specialistId === s.id"
                    class="flex items-center gap-3 rounded-card border p-card text-right"
                    :class="specialistId === s.id ? 'border-primary bg-surface-2' : 'border-border bg-canvas'"
                    @click="specialistId = s.id">
              <span class="w-10 h-10 shrink-0 rounded-full bg-surface-3 flex items-center justify-center">
                <MaterialSymbols theme="rounded" class="text-fg-muted">{{ s.kind === 'trainer' ? 'fitness_center' : 'stethoscope' }}</MaterialSymbols>
              </span>
              <span class="flex-grow min-w-0">
                <span class="block text-body font-semibold text-fg truncate">{{ specialistLabel(s) }}</span>
                <span class="block text-body-sm text-fg-muted truncate">{{ SPECIALIST_KIND_TEXT[s.kind] }} · {{ s.center.name }}</span>
              </span>
              <DsBadge v-if="s.assigned" tone="success">متخصص شما</DsBadge>
            </button>
          </div>
        </section>

        <!-- What to share -->
        <section v-if="session" class="flex flex-col gap-2">
          <h2 class="text-body font-bold text-fg">داده‌هایی که به اشتراک می‌گذارید</h2>
          <p class="text-body-sm text-fg-muted leading-6">
            فقط نتایج انتخاب‌شده از همین ارزیابی، همراه با سن، جنسیت، قد و وزن، برای متخصص انتخابی و دستیار برنامه‌ریزی اکتین فرستاده می‌شود. نام و شماره تلفن شما ارسال نمی‌شود.
          </p>
          <label v-for="t in session.tests" :key="t" class="flex items-center gap-3 rounded-input bg-surface-2 px-3 h-control-md">
            <input type="checkbox" class="w-5 h-5 accent-[rgb(var(--ds-color-primary))]" :checked="share.includes(t)" @change="toggle(share, t)">
            <span class="text-body text-fg">{{ TEST_TEXT[t] }}</span>
          </label>
        </section>

        <DsButton type="submit" size="lg" block :loading="sending">ارسال درخواست</DsButton>
        <p class="text-caption text-fg-muted text-center leading-5 -mt-3">
          برنامه چند لحظه پس از ارسال در «برنامه من» نمایش داده می‌شود و متخصص شما آن را بررسی می‌کند.
        </p>
      </form>
    </div>
  </div>
</template>
