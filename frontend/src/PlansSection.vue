<script setup lang="ts">
/* Plans: Yalla ERP Plus and YallaSign price cards from the page's own catalogs, as Yalla UI TabButtons and
   PricingCard. Same rules as the original script (ERP: total price leads, terms 3/6/12; Sign: monthly price leads,
   terms monthly/6/annual). Each card's button carries data-service/plan/term, so the quote form picks the plan up. */
import { computed, h, ref, watch, type FunctionalComponent } from "vue"
import { PricingCard, TabButtons } from "@yalla/ui-vue"

declare global {
  interface Window { ybSwarm?: { refresh(): void } }
}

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
  /** Not shown as its own row any more: each card already shows its plan's limit. */
  limits?: { code: string; text: string }[]
  fineprint: string[]
  /** Terms confirmed in the quotation (VAT, hosting, users…), shown as chips under the fine print's title. */
  quoteItems?: string[]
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
/* Each service tab carries its app's icon: Yalla ERP Plus as an app tile with rising report bars (in its indigo; no
   plus sign, as a cross shape is not used), and YallaSign's YB mark. */
const ErpPlusIcon: FunctionalComponent = () =>
  h("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" }, [
    h("rect", { width: 64, height: 64, rx: 14, fill: "#0e1624" }),
    h("rect", { x: 13, y: 34, width: 9, height: 17, rx: 3, fill: "#6366f1" }),
    h("rect", { x: 27.5, y: 24, width: 9, height: 27, rx: 3, fill: "#6366f1" }),
    h("rect", { x: 42, y: 13, width: 9, height: 38, rx: 3, fill: "#818cf8" }),
  ])
const SignIcon: FunctionalComponent = () =>
  h("img", { src: "/assets/yalla_business/images/logo-mark.webp", alt: "", width: 18, height: 18, style: "object-fit:contain" })
const ICONS: Record<Panel["key"], FunctionalComponent> = { erp: ErpPlusIcon, sign: SignIcon }
const serviceOptions = computed(() => props.data.panels.map((p) => ({ label: p.label, value: p.key, iconLeft: ICONS[p.key] })))

/* The section's dot swarm shows the chosen app's icon: the ERP Plus tile, or YallaSign's mark and its pen. */
const SWARM: Record<Panel["key"], { shape: string; tint: string }> = {
  erp: { shape: "erp-bars", tint: "indigo" },
  sign: { shape: "yb sign-pen", tint: "lilac" },
}
const root = ref<HTMLElement>()
watch(service, (key) => {
  const spot = root.value?.closest("section")?.querySelector<HTMLElement>("[data-swarm]")
  if (!spot) return
  spot.dataset.swarmShape = SWARM[key].shape
  spot.dataset.swarmTint = SWARM[key].tint
  window.ybSwarm?.refresh()
})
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
    // Only the recommended plan gets a badge; a "Package" label on the others said nothing.
    badge: plan.highlighted
      ? (en.value ? plan.highlight_label_en || "Recommended" : plan.highlight_label_ar || "نوصي بها")
      : undefined,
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
  <div ref="root" class="flex flex-col items-center gap-5">
    <div class="flex flex-wrap items-center justify-center gap-3">
      <TabButtons v-model="service" :options="serviceOptions" size="md" :aria-label="data.serviceLabel" />
      <span class="hidden h-6 w-px bg-outline-gray-2 sm:block" aria-hidden="true" />
      <TabButtons v-model="term" :options="termOptions" size="md" :aria-label="data.termLabel" />
    </div>
    <p class="m-0 max-w-2xl text-center text-base leading-relaxed text-ink-gray-5">{{ panel.lead }}</p>

    <!-- Phones: the plans swipe sideways, recommended first. Wide screens: three columns. -->
    <div class="-mx-4 flex w-[calc(100%+2rem)] snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] lg:mx-0 lg:grid lg:w-full lg:grid-cols-3 lg:gap-5 lg:overflow-visible lg:p-0">
      <div
        v-for="x in cards"
        :key="x.plan.plan_key"
        class="w-[84%] max-w-sm shrink-0 snap-center lg:w-auto lg:max-w-none"
        :class="x.c.highlighted ? 'order-first lg:order-none' : ''"
      >
        <PricingCard v-bind="x.c">
          <a
            href="#ybs-inquiry"
            :data-service="panel.key"
            :data-plan="x.plan.plan_key"
            :data-term="term"
            :class="x.c.highlighted ? SOLID : OUTLINE"
          >{{ w("request") }}</a>
        </PricingCard>
      </div>
    </div>

    <!-- Fine print: its title, then the terms confirmed in the quotation as chips, then the remaining lines. -->
    <div class="flex max-w-4xl flex-col items-center gap-2 text-center">
      <p class="m-0 text-sm font-semibold text-ink-gray-8">{{ panel.fineprint[0] }}</p>
      <div v-if="panel.quoteItems?.length" class="flex flex-wrap justify-center gap-2">
        <span v-for="q in panel.quoteItems" :key="q" class="rounded-full border border-outline-gray-2 bg-surface-elevation-1 px-3 py-1 text-sm text-ink-gray-7">{{ q }}</span>
      </div>
      <p v-for="f in panel.fineprint.slice(1)" :key="f" class="m-0 max-w-3xl text-sm text-ink-gray-5">{{ f }}</p>
    </div>
  </div>
</template>
