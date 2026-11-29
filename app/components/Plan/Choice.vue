<script setup lang="ts">
/** A selectable pill for the plan request form. `multiple` only changes the ARIA role. */
defineProps<{ selected: boolean, multiple?: boolean }>()
defineEmits<{ (e: "toggle"): void }>()
</script>

<template>
  <button
      type="button" :role="multiple ? 'checkbox' : 'radio'" :aria-checked="selected"
      class="inline-flex items-center gap-1 rounded-chip border px-4 h-control-sm text-body-sm transition active:scale-[0.97]"
      :class="selected ? 'bg-primary text-on-primary border-primary' : 'bg-canvas text-fg border-border'"
      @click="$emit('toggle')">
    <MaterialSymbols v-if="selected && multiple" theme="rounded" class="text-[18px]">check</MaterialSymbols>
    <slot/>
  </button>
</template>
