<script setup lang="ts">
// The mirror's QR link is app.actinhealth.ir/scan/<session id>. When that link opens
// the app (or a web build of it), go to the claim screen with the session filled in.
// The link's one-time token (?t=) comes along so the code on the mirror isn't needed.
definePageMeta({ middleware: 'signed-in' })
const route = useRoute()
const t = typeof route.query.t === 'string' ? route.query.t : undefined
await navigateTo({ path: '/claim', query: { ref: String(route.params.id), ...(t ? { t } : {}) } }, { replace: true })
</script>

<template>
  <div/>
</template>
