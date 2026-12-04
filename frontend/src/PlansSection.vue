<script setup lang="ts">
/* Plans: Yalla ERP Plus and YallaSign price cards from the page's own catalogs, as Yalla UI TabButtons and
   PricingCard. Same rules as the original script (ERP: total price leads, terms 3/6/12; Sign: monthly price leads,
   terms monthly/6/annual). Each card's button carries data-service/plan/term, so the quote form picks the plan up. */
import { computed, ref } from "vue"
import { PricingCard, TabButtons } from "@yalla/ui-vue"

interface Price { term_months: number; total_sar: number; monthly_sar: number; discount_percent?: number }
interface Plan {
  plan_key: string
  title_ar: string
  title_en: string
  name?: string
  blurb_ar?: string
  blurb_en?: string
  highlighted?: number
  highlight_label_ar?: string
  highlight_label_en?: string
  features_ar?: string[]
  features_en?: string[]
  limit_ar?: string
  limit_en?: string
  prices: Price[]
}
interface Panel {
  key: "erp" | "sign"
  label: string
  lead: string
  terms: number[]
  termLabels: Record<string, string>
  bigPrice: "total" | "monthly"
  catalog: Plan[]
  limits?: { code: string; text: string }[]
  fineprint: string[]
}
interface Data { lang: "ar" | "en"; serviceLabel: string; termLabel: string; panels: Panel[]; words: Record<string, string> }

const props = defineProps<{ data: Data }>()
const en = computed(() => props.data.lang === "en")
const w = (k: string) => props.data.words[k] || ""
const latn = (n: number) => Math.round(Number(n)).toLocaleString("en-US")

const service = ref<Panel["key"]>(props.data.panels[0].key)
const panel = computed(() => props.data.panels.find((p) => p.key === service.value) || props.data.panels[0])
const terms = ref<Record<string, number>>({ erp: 12, sign: 12 })
const term = computed({
  get: () => terms.value[service.value],
  set: (v: number) => { terms.value[service.value] = Number(v) },
})
const serviceOptions = computed(() => props.data.panels.map((p) => ({ label: p.label, value: p.key })))
const termOptions = computed(() => panel.value.terms.map((m) => ({ label: panel.value.termLabels[String(m)], value: m })))

function card(plan: Plan) {
  const row = plan.prices.find((p) => Number(p.term_months) === term.value)
  if (!row) return null
  const monthly = panel.value.bigPrice === "monthly"
  const save = Number(row.discount_percent || 0)
  return {
    title: en.value ? plan.title_en : plan.title_ar,
    subtitle: plan.name,
    description: en.value ? plan.blurb_en : plan.blurb_ar,
    limit: en.value ? plan.limit_en : plan.limit_ar,
    badge: plan.highlighted
      ? (en.value ? plan.highlight_label_en || "Recommended" : plan.highlight_label_ar || "نوصي بها")
      : w("package"),
    highlighted: !!plan.highlighted,
    amount: monthly ? row.monthly_sar : row.total_sar,
    unit: monthly ? w("sarMonth") : w("sar"),
    notes: monthly
      ? [`${w("termTotal")} ${latn(row.total_sar)} ${w("sar")}`]
      : [w("totalForTerm"), `${w("equivalent")} ${latn(row.monthly_sar)} ${w("sarPerMonth")}`],
    saving: save ? (en.value ? `${save}% off` : `خصم ${save}٪`) : undefined,
    includedLabel: w("included"),
    features: (en.value ? plan.features_en : plan.features_ar) || [],
  }
}
const cards = computed(() =>
  panel.value.catalog.map((plan) => ({ plan, c: card(plan) })).filter((x): x is { plan: Plan; c: NonNullable<ReturnType<typeof card>> } => !!x.c),
)

const BTN = "inline-flex h-11 w-full items-center justify-center rounded-full px-5 text-base font-semibold no-underline transition-colors focus-visible:focus-ring-blue"
const SOLID = `${BTN} bg-surface-blue-6 text-ink-base hover:bg-surface-blue-7`
const OUTLINE = `${BTN} border border-solid border-outline-blue-1 bg-surface-base text-ink-blue-6 hover:border-outline-blue-4`
</script>

<template>
  <div class="flex flex-col items-center gap-6">
    <TabButtons v-model="service" :options="serviceOptions" size="md" :aria-label="data.serviceLabel" />
    <p class="m-0 max-w-2xl text-center text-lg leading-relaxed text-ink-gray-5">{{ panel.lead }}</p>

    <ul v-if="panel.limits?.length" class="m-0 grid w-full max-w-3xl list-none gap-3 p-0 sm:grid-cols-3">
      <li v-for="l in panel.limits" :key="l.code" class="flex flex-col items-center gap-1 rounded-2xl border border-outline-gray-2 bg-surface-elevation-1 p-4 text-center">
        <strong class="text-2xl font-bold text-ink-blue-6" lang="en">{{ l.code }}</strong>
        <span class="text-sm text-ink-gray-7">{{ l.text }}</span>
      </li>
    </ul>

    <TabButtons v-model="term" :options="termOptions" size="md" :aria-label="data.termLabel" />

    <div class="grid w-full gap-5 lg:grid-cols-3">
      <PricingCard v-for="x in cards" :key="x.plan.plan_key" v-bind="x.c">
        <a
          href="#ybs-inquiry"
          :data-service="panel.key"
          :data-plan="x.plan.plan_key"
          :data-term="term"
          :class="x.c.highlighted ? SOLID : OUTLINE"
        >{{ w("request") }}</a>
      </PricingCard>
    </div>

    <div class="max-w-3xl text-center">
      <p v-for="(f, i) in panel.fineprint" :key="f" class="m-0 mt-1 text-sm" :class="i === 0 ? 'font-semibold text-ink-gray-8' : 'text-ink-gray-5'">{{ f }}</p>
    </div>
  </div>
</template>
