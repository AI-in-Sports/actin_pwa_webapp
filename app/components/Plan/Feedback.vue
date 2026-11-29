<script setup lang="ts">
import { usePlans, type PlanRequest } from "~/composables/usePlans"

/** Comment on the live version or ask for a revision. Both are linked to that version. */
const props = defineProps<{ request: PlanRequest }>()
const emit = defineEmits<{ (e: "updated", value: PlanRequest): void }>()

const plans = usePlans()
const message = shallowRef("")
const sending = shallowRef(false)
const open = shallowRef(false)

const send = async (revision: boolean) => {
  if (!message.value.trim()) return useToast.warning("لطفا پیام خود را بنویسید.")
  sending.value = true
  try {
    const updated = await plans.feedback(props.request.id, message.value.trim(), revision)
    message.value = ""
    open.value = false
    useToast.success(revision ? "درخواست اصلاح برای متخصص شما ارسال شد." : "نظر شما ارسال شد.")
    emit("updated", updated)
  } catch {
    useToast.error("ارسال نشد. دوباره تلاش کنید.")
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="flex flex-col gap-3 w-full">
    <p v-if="request.status === 'revision_requested'" class="rounded-input bg-accent/10 p-3 text-body-sm text-fg leading-6">
      درخواست اصلاح شما ارسال شده است. تا انتشار نسخه بعدی، همین نسخه فعال می‌ماند.
    </p>

    <DsButton v-if="!open" variant="secondary" block @click="open = true">
      <MaterialSymbols theme="rounded">edit_note</MaterialSymbols>
      درخواست اصلاح یا ارسال نظر
    </DsButton>

    <DsCard v-else tone="canvas" class="flex flex-col gap-3">
      <label for="plan-feedback" class="text-body-sm font-semibold text-fg">
        نظر شما درباره نسخه {{ persianNumber(String(request.active?.version ?? 1)) }}
      </label>
      <textarea id="plan-feedback" v-model="message" rows="4" maxlength="1000"
                class="w-full rounded-input border border-border bg-canvas p-3 text-body text-fg outline-none focus:border-fg"
                placeholder="مثلا: جلسه دوم برای من طولانی است."/>
      <div class="flex gap-2">
        <DsButton variant="primary" class="flex-1" :loading="sending" @click="send(true)">درخواست اصلاح</DsButton>
        <DsButton variant="secondary" class="flex-1" :disabled="sending" @click="send(false)">فقط ارسال نظر</DsButton>
      </div>
      <DsButton variant="ghost" size="sm" class="self-start !px-0 text-fg-muted" @click="open = false">انصراف</DsButton>
    </DsCard>

    <div v-if="request.feedback.length" class="flex flex-col gap-2">
      <p class="text-body-sm font-semibold text-fg">پیام‌های شما</p>
      <div v-for="f in request.feedback" :key="f.id" class="rounded-input bg-surface-2 p-3 text-body-sm leading-6">
        <p class="text-caption text-fg-muted mb-1">
          {{ f.kind === 'revision' ? 'درخواست اصلاح' : 'نظر' }} · نسخه {{ persianNumber(String(f.version)) }} · {{ faDate(f.created_at) }}
        </p>
        <p class="text-fg">{{ f.message }}</p>
      </div>
    </div>
  </section>
</template>
