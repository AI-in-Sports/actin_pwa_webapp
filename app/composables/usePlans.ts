/**
 * Client for training plan requests in actin_pwa_backend (/plans/v1/me/...).
 *
 * The member asks for a plan from one mirror assessment, picks one specialist and the
 * tests to share. The planner drafts it and the specialist reviews it; the member sees the
 * request status until a version is published, then the plan itself ("My Plan").
 */
import type { CenterRef, SpecialistKind } from "~/composables/useCare"
import type { MirrorTest } from "~/composables/useMirrorLink"

export type PlanGoal = "build_strength" | "lose_fat" | "general_fitness" | "improve_posture" | "endurance" | "mobility"
export type PlanExperience = "none" | "beginner" | "intermediate" | "advanced"
export type PlanEquipment =
    "bodyweight" | "dumbbells" | "barbell" | "kettlebell" | "bands" | "machines" | "cardio_machine" | "pull_up_bar" | "bench"
export type PlanPlace = "home" | "gym" | "outdoor"
/**
 * What the member sees: drafting while the first plan is written (then it is live at once);
 * pending_review when the specialist has to write or check it first.
 */
export type PlanStatus = "drafting" | "pending_review" | "needs_review" | "published" | "revision_requested" | "rejected" | "cancelled"

export type PlanExercise = {
    name: string
    sets: number
    reps?: string | null
    duration_seconds?: number | null
    intensity: string
    rest_seconds: number
    equipment: PlanEquipment
    technique_cue: string
    alternative?: string | null
    link?: string | null
}

export type PlanSession = {
    name: string
    focus: string
    warmup: string
    exercises: PlanExercise[]
    cooldown?: string | null
}

export type PlanBody = {
    title: string
    goal: string
    duration_weeks: number
    sessions_per_week: number
    review_after_weeks: number
    sessions: PlanSession[]
    progression: string
    cautions: string[]
}

export type PlanVersion = {
    version: number
    plan: PlanBody
    /** null for the AI version */
    published_by_name: string | null
    /** ai: sent as soon as it was drafted, before the specialist reviewed it. */
    source: "ai" | "specialist"
    published_at: string
    note: string | null
}

export type PlanFeedback = {
    id: string
    version: number
    kind: "comment" | "revision"
    message: string
    created_at: string
}

export type PlanRequest = {
    id: string
    status: PlanStatus
    session_id: string
    measured_at: string | null
    goal: PlanGoal
    goal_note: string | null
    experience: PlanExperience
    equipment: PlanEquipment[]
    place: PlanPlace | null
    days_per_week: number
    session_minutes: number
    limitations: string | null
    shared: MirrorTest[]
    specialist: { id: string, kind: SpecialistKind | null, name: string | null }
    center: CenterRef | null
    status_note: string | null
    active: PlanVersion | null
    feedback: PlanFeedback[]
    created_at: string
    updated_at: string
}

export type PlanSpecialistOption = {
    id: string
    kind: SpecialistKind
    title: string | null
    first_name: string | null
    last_name: string | null
    center: CenterRef
    assigned: boolean
}

export type PlanSessionOption = {
    session_id: string
    measured_at: string
    center_id: string | null
    tests: MirrorTest[]
}

export type PlanOptions = {
    planner_enabled: boolean
    specialists: PlanSpecialistOption[]
    sessions: PlanSessionOption[]
}

export type NewPlanRequest = {
    session_id: string
    specialist_id: string
    goal: PlanGoal
    goal_note?: string
    experience: PlanExperience
    equipment: PlanEquipment[]
    place?: PlanPlace
    days_per_week: number
    session_minutes: number
    limitations?: string
    share: MirrorTest[]
}

export const GOAL_TEXT: Record<PlanGoal, string> = {
    build_strength: "افزایش قدرت",
    lose_fat: "کاهش چربی",
    general_fitness: "آمادگی جسمانی عمومی",
    improve_posture: "بهبود وضعیت بدنی",
    endurance: "افزایش استقامت",
    mobility: "انعطاف و تحرک",
}

export const EXPERIENCE_TEXT: Record<PlanExperience, string> = {
    none: "تا حالا تمرین نکرده‌ام",
    beginner: "مبتدی (کمتر از ۶ ماه)",
    intermediate: "متوسط (۶ ماه تا ۲ سال)",
    advanced: "حرفه‌ای (بیش از ۲ سال)",
}

export const EQUIPMENT_TEXT: Record<PlanEquipment, string> = {
    bodyweight: "وزن بدن",
    dumbbells: "دمبل",
    barbell: "هالتر",
    kettlebell: "کتل‌بل",
    bands: "کش ورزشی",
    machines: "دستگاه‌های بدنسازی",
    cardio_machine: "دستگاه هوازی",
    pull_up_bar: "میله بارفیکس",
    bench: "نیمکت",
}

export const PLACE_TEXT: Record<PlanPlace, string> = {
    home: "خانه",
    gym: "باشگاه",
    outdoor: "فضای باز",
}

export const TEST_TEXT: Record<MirrorTest, string> = {
    body_composition: "ترکیب بدن",
    posture: "وضعیت بدنی",
    heart_rate: "ضربان قلب",
}

export const PLAN_STATUS: Record<PlanStatus, { text: string, tone: "neutral" | "success" | "warning" | "danger" | "info" | "accent" }> = {
    drafting: { text: "در حال آماده‌سازی", tone: "info" },
    pending_review: { text: "در انتظار بررسی", tone: "info" },
    needs_review: { text: "نیاز به بررسی پزشک", tone: "warning" },
    published: { text: "فعال", tone: "success" },
    revision_requested: { text: "درخواست اصلاح ارسال شد", tone: "accent" },
    rejected: { text: "رد شد", tone: "danger" },
    cancelled: { text: "لغو شد", tone: "neutral" },
}

export const SESSION_MINUTES = [20, 30, 45, 60, 90]

/** The date the plan is due for review: publish date plus review_after_weeks. */
export const planReviewDate = (v: PlanVersion) => {
    const d = new Date(v.published_at)
    d.setDate(d.getDate() + 7 * (v.plan.review_after_weeks || 4))
    return d
}

/** Sessions are numbered by the app: "جلسه ۱", "جلسه ۲"... */
export const sessionLabel = (index: number) => `جلسه ${persianNumber(String(index + 1))}`

/**
 * The session's own name without a leading letter or number the draft may carry
 * ("جلسه الف: تمام بدن" or "Session A - Full body" -> "تمام بدن"), since the app numbers sessions.
 */
export const sessionName = (s: PlanSession) =>
    s.name.replace(/^\s*(جلسه|session)\s*[^\s:：\-–—]{1,4}\s*[:：\-–—]\s*/i, "").trim() || s.focus

/** "۳ × ۸-۱۰" or "۳ × ۴۵ ثانیه". */
export const exerciseDose = (e: PlanExercise) => {
    const sets = persianNumber(String(e.sets))
    if (e.reps) return `${sets} × ${persianNumber(e.reps)}`
    if (e.duration_seconds) return `${sets} × ${persianNumber(String(e.duration_seconds))} ثانیه`
    return `${sets} ست`
}

export const restText = (seconds: number) =>
    seconds >= 60 && seconds % 60 === 0
        ? `${persianNumber(String(seconds / 60))} دقیقه`
        : `${persianNumber(String(seconds))} ثانیه`

/**
 * Which session is next, from the sessions the member marked done on this device.
 * Kept per version in local storage: a convenience, not a training log.
 */
export const useNextSession = (requestId: () => string, version: () => number, count: () => number) => {
    const key = computed(() => `planDone:${requestId()}:v${version()}`)
    const done = shallowRef(0)
    const read = () => {
        try { done.value = Number(localStorage.getItem(key.value) ?? 0) || 0 } catch { done.value = 0 }
    }
    onMounted(read)
    watch(key, read)
    const next = computed(() => count() ? done.value % count() : 0)
    const markDone = () => {
        done.value++
        try { localStorage.setItem(key.value, String(done.value)) } catch { /* private mode */ }
    }
    return { next, done, markDone }
}

/**
 * Calls `tick` every few seconds while `active()` is true (a plan is being written),
 * for at most a few minutes. Stops when the page unmounts.
 */
export const usePlanPolling = (active: () => boolean, tick: () => Promise<unknown>, everyMs = 3000, maxTicks = 60) => {
    let timer: ReturnType<typeof setTimeout> | null = null
    let ticks = 0
    const stop = () => { if (timer) clearTimeout(timer); timer = null }
    const schedule = () => {
        stop()
        if (!active() || ticks >= maxTicks) return
        timer = setTimeout(async () => {
            ticks++
            try { await tick() } catch { /* the next tick tries again */ }
            schedule()
        }, everyMs)
    }
    watch(active, (on) => { if (on) schedule(); else stop() })
    onBeforeUnmount(stop)
}

export const usePlans = () => {
    const call = <T>(path: string, options: { method?: "GET" | "POST", body?: any } = {}) =>
        $fetch<T>(`/plans/v1/me${path}`, {
            baseURL: useRuntimeConfig().public.APP_BACKEND as string,
            method: options.method ?? "GET",
            body: options.body,
            headers: { Authorization: useAuthStore().getToken },
        })

    const options = () => call<PlanOptions>("/options")
    const requests = () => call<PlanRequest[]>("/requests")
    const request = (id: string) => call<PlanRequest>(`/requests/${encodeURIComponent(id)}`)
    /** 409 means this assessment already has an open request: `error.data.request_id`. */
    const create = (body: NewPlanRequest) => call<PlanRequest>("/requests", { method: "POST", body })
    const cancel = (id: string) => call<PlanRequest>(`/requests/${encodeURIComponent(id)}/cancel`, { method: "POST" })
    const feedback = (id: string, message: string, revision: boolean) =>
        call<PlanRequest>(`/requests/${encodeURIComponent(id)}/feedback`, { method: "POST", body: { message, revision } })
    /** The live plan, or null when nothing is published yet. */
    const myPlan = () => call<PlanRequest>("/plan").catch((e: any) => {
        if ((e?.status ?? e?.statusCode) === 404) return null
        throw e
    })

    return { options, requests, request, create, cancel, feedback, myPlan }
}
