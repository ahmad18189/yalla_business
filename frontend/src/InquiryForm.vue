<script setup lang="ts">
/* The quote form as a Yalla UI island. It sends exactly what the page's original form sent: the same fields
   (plan_interest and plan_term always included, privacy "1", the honeypot), the same tracking, endpoint and CSRF
   header. It keeps the original rules: plan fields only for ERP / Sign / both with options per service, pre-filling
   from any "#ybs-inquiry" link that carries data-service / data-plan / data-term or from ?service=&plan=&term=, and
   the same messages for missing fields, rate limits and server-side field errors. */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue"
import { Button, Checkbox, Select, TextInput, Textarea } from "@yalla/ui-vue"

interface Opt { value: string; label: string; group?: "erp" | "sign" }
interface Data {
  lang: "ar" | "en"
  labels: Record<string, string>
  placeholders: Record<string, string>
  services: Opt[]
  plans: Opt[]
  terms: Opt[]
  errors: Record<string, string>
  text: Record<string, string>
}
declare global {
  interface Window { YB_CSRF?: string; ybInquiryTracking?: () => Record<string, string> }
}

const props = defineProps<{ data: Data }>()
const ENDPOINT = "/api/method/yalla_business.www.submit_inquiry.submit_inquiry"
const SERVICES = ["marketing", "erp", "sign", "both", "ai", "consulting"]
const REQUIRED = ["full_name", "email", "phone", "service_interest", "privacy"] as const
// Yalla UI's Select cannot hold an empty value, so "Not specified" lives as NONE and is sent as "".
const NONE = "none"
// The browser's own rule for type="email", so validation matches the original form.
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

const f = reactive({
  full_name: "",
  company: "",
  email: "",
  phone: "",
  service_interest: undefined as string | undefined,
  plan_interest: NONE,
  plan_term: "12",
  message: "",
  privacy: false,
  honeypot: "",
})
const errors = reactive<Record<string, string>>({})
const sending = ref(false)
const live = ref("")
const done = ref(false)
const rootEl = ref<HTMLElement>()
const successEl = ref<HTMLElement>()

const forService = (group: Opt["group"], service?: string) =>
  !group || !service ? true : group === "erp" ? service === "erp" || service === "both" : service === "sign" || service === "both"
const showPlan = computed(() => ["erp", "sign", "both"].includes(f.service_interest || ""))
const serviceOptions = computed(() => props.data.services.map((o) => ({ label: o.label, value: o.value })))
const planOptions = computed(() => [
  { label: props.data.text.planNone, value: NONE },
  ...props.data.plans.filter((o) => forService(o.group, f.service_interest)).map((o) => ({ label: o.label, value: o.value })),
])
const termOptions = computed(() =>
  props.data.terms.filter((o) => forService(o.group, f.service_interest)).map((o) => ({ label: o.label, value: o.value })),
)

function valid(key: (typeof REQUIRED)[number]) {
  if (key === "privacy") return f.privacy
  if (key === "service_interest") return SERVICES.includes(f.service_interest || "")
  if (key === "email") return EMAIL.test(f.email)
  return f[key].trim().length > 0
}
/* Like the original: a plan that does not fit the service is cleared, an unavailable term falls back to 12. */
watch(
  () => f.service_interest,
  () => {
    if (f.plan_interest !== NONE && !planOptions.value.some((o) => o.value === f.plan_interest)) f.plan_interest = NONE
    if (!termOptions.value.some((o) => o.value === f.plan_term)) f.plan_term = "12"
    if (valid("service_interest")) delete errors.service_interest
  },
)
// The thank-you panel appears only after the form has faded out, so focus it when it is actually there.
watch(successEl, (el) => el?.focus())
for (const key of REQUIRED) {
  watch(() => f[key], () => { if (errors[key] && valid(key)) delete errors[key] })
}

function preselect(opts: { service?: string | null; plan?: string | null; term?: string | null }) {
  if (opts.service) f.service_interest = opts.service
  if (opts.plan) f.plan_interest = opts.plan
  if (opts.term) f.plan_term = String(opts.term)
  delete errors.service_interest
}
const onLinkClick = (e: MouseEvent) => {
  const link = (e.target as Element | null)?.closest?.("a[href^='#ybs-inquiry'][data-service]")
  if (link) preselect({ service: link.getAttribute("data-service"), plan: link.getAttribute("data-plan"), term: link.getAttribute("data-term") })
}
onMounted(() => {
  document.addEventListener("click", onLinkClick)
  const q = new URLSearchParams(window.location.search)
  const service = (q.get("service") || "").toLowerCase()
  const plan = (q.get("plan") || "").toLowerCase()
  const term = q.get("term") || ""
  if (service || plan || term) preselect({ service, plan, term })
})
onBeforeUnmount(() => document.removeEventListener("click", onLinkClick))

function focusField(key: string) {
  nextTick(() => rootEl.value?.querySelector<HTMLElement>(`[data-field="${key}"] :is(input, textarea, button)`)?.focus())
}
function sourcePage() {
  const path = window.location.pathname || "/"
  return (path + (window.location.search || "")).slice(0, 200) || "/"
}

async function submit() {
  if (sending.value) return
  live.value = ""
  const invalid = REQUIRED.filter((k) => !valid(k))
  for (const k of REQUIRED) {
    if (invalid.includes(k)) errors[k] = props.data.errors[k]
    else delete errors[k]
  }
  if (invalid.length) return focusField(invalid[0])

  sending.value = true
  const body: Record<string, string> = {
    full_name: f.full_name,
    company: f.company,
    email: f.email,
    phone: f.phone,
    service_interest: f.service_interest || "",
    plan_interest: f.plan_interest === NONE ? "" : f.plan_interest,
    plan_term: f.plan_term,
    message: f.message,
    privacy: f.privacy ? "1" : "",
    honeypot: f.honeypot,
    preferred_language: props.data.lang,
    source_page: sourcePage(),
  }
  if (typeof window.ybInquiryTracking === "function") Object.assign(body, window.ybInquiryTracking())
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Frappe-CSRF-Token": window.YB_CSRF || "" },
      body: JSON.stringify(body),
    })
    const payload = await res.json()
    const result = payload.message || payload
    if (res.ok && result.ok) {
      done.value = true
    } else if (result.code === "rate_limited") {
      live.value = props.data.text.rateLimited
    } else {
      const fields: string[] = result.fields || []
      fields.forEach((k) => { errors[k] = props.data.errors[k] || props.data.text.fieldDefault })
      if (fields[0]) focusField(fields[0])
      live.value = props.data.text.failed
    }
  } catch {
    live.value = props.data.text.offline
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div ref="rootEl" class="mx-auto w-full max-w-3xl">
    <Transition mode="out-in" enter-from-class="opacity-0 translate-y-2" enter-active-class="transition duration-300 ease-out" leave-to-class="opacity-0" leave-active-class="transition duration-150">
      <form
        v-if="!done"
        novalidate
        class="grid gap-5 rounded-2xl border border-outline-gray-2 bg-surface-elevation-1 p-6 shadow-sm sm:grid-cols-2 sm:p-8"
        @submit.prevent="submit"
      >
        <div data-field="full_name">
          <TextInput v-model="f.full_name" type="text" size="md" :label="data.labels.full_name" :placeholder="data.placeholders.full_name"
            :required="true" :error="errors.full_name" autocomplete="name" maxlength="120" />
        </div>
        <div data-field="company">
          <TextInput v-model="f.company" type="text" size="md" :label="data.labels.company" :placeholder="data.placeholders.company"
            autocomplete="organization" maxlength="160" />
        </div>
        <div data-field="email">
          <TextInput v-model="f.email" type="email" size="md" :label="data.labels.email" placeholder="name@company.com"
            :required="true" :error="errors.email" autocomplete="email" maxlength="140" dir="ltr" />
        </div>
        <div data-field="phone">
          <TextInput v-model="f.phone" type="tel" size="md" :label="data.labels.phone" placeholder="+9665xxxxxxxx"
            :required="true" :error="errors.phone" autocomplete="tel" inputmode="tel" maxlength="40" dir="ltr" />
        </div>
        <div data-field="service_interest" :class="showPlan ? '' : 'sm:col-span-2'">
          <Select v-model="f.service_interest" size="md" :label="data.labels.service_interest"
            :placeholder="data.placeholders.service_interest" :options="serviceOptions" :required="true" :error="errors.service_interest" />
        </div>
        <template v-if="showPlan">
          <div data-field="plan_interest">
            <Select v-model="f.plan_interest" size="md" :label="data.labels.plan_interest" :options="planOptions" />
          </div>
          <div data-field="plan_term" class="sm:col-span-2">
            <Select v-model="f.plan_term" size="md" :label="data.labels.plan_term" :options="termOptions" />
          </div>
        </template>
        <div data-field="message" class="sm:col-span-2">
          <Textarea v-model="f.message" size="md" :label="data.labels.message" :placeholder="data.placeholders.message"
            :rows="4" maxlength="2000" />
        </div>
        <div data-field="privacy" class="sm:col-span-2">
          <Checkbox v-model="f.privacy" size="md" :label="data.labels.privacy" :error="errors.privacy" />
        </div>
        <div class="ybs2-hp" aria-hidden="true">
          <label>Website<input v-model="f.honeypot" type="text" name="honeypot" tabindex="-1" autocomplete="off" /></label>
        </div>
        <div class="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <p class="m-0 text-sm text-ink-red-4" role="status" aria-live="polite">{{ live }}</p>
          <Button type="submit" theme="blue" variant="solid" size="xl" :loading="sending" :loading-text="data.text.sending" class="w-full sm:w-auto">
            {{ data.text.send }}
          </Button>
        </div>
      </form>

      <div v-else ref="successEl" tabindex="-1" class="flex flex-col items-center gap-5 rounded-2xl border border-outline-gray-2 bg-surface-elevation-1 p-10 text-center shadow-sm outline-none">
        <span class="inline-flex size-14 items-center justify-center rounded-full bg-surface-blue-2 text-2xl font-bold text-ink-blue-6" aria-hidden="true">✓</span>
        <p class="m-0 max-w-md text-xl font-semibold text-ink-gray-9">{{ data.text.success }}</p>
        <a href="#ybs-services" class="inline-flex h-11 items-center justify-center rounded-full border border-solid border-outline-blue-1 bg-surface-base px-5 font-semibold text-ink-blue-6 no-underline hover:border-outline-blue-4">{{ data.text.back }}</a>
      </div>
    </Transition>
  </div>
</template>
