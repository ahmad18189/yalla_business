<script setup lang="ts">
/* Product tour: one product screen per chapter (operations, Kateb, signature), built from Yalla UI parts, so the
   homepage shows the real product language instead of placeholder boxes. Sample data, from the page's own story.
   Each screen plays its story (numbers count up, Kateb reads clause by clause, the signature steps complete), and the
   tour moves on by itself while it is on screen until the reader picks a chapter. Reduced motion shows end states. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import {
  AnimatedNumber,
  Badge,
  LedgerTable,
  StatCard,
  StatCardLabel,
  StatCardValue,
  Status,
  Steps,
  TabButtons,
  useMotion,
  type LedgerRow,
  type StatusTone,
  type Step,
} from "@yalla/ui-vue"

type Key = "ops" | "kateb" | "sign"
interface Tab { key: Key; label: string; product: string; title: string; body: string; link?: { label: string; href: string } }
interface TourData {
  label: string
  locale: string
  more: string
  tabs: Tab[]
  ops: {
    sale: string
    stats: { label: string; text?: string; money?: number }[]
    ledger: LedgerRow[]
    ledgerLabels: Record<string, string>
    events: { tone: StatusTone; label: string }[]
  }
  kateb: { doc: string; clauses: { tone: StatusTone; label: string }[]; actions: string[]; done: string }
  sign: { status: string; steps: Step[] }
}

const props = defineProps<{ data: TourData }>()
const motion = useMotion()
const rootEl = ref<HTMLElement>()
const tab = ref<Key>(props.data.tabs[0].key)
const current = computed(() => props.data.tabs.find((t) => t.key === tab.value) || props.data.tabs[0])
const options = computed(() => props.data.tabs.map((t) => ({ label: t.label, value: t.key })))
const ar = computed(() => props.data.locale.startsWith("ar"))
const money = (v: number) => ({ value: v, decimals: 2, locale: "en-US", prefix: ar.value ? "" : "SAR ", suffix: ar.value ? " ر.س" : "" })

/* ---- Story steps inside each screen ---- */
const scanned = ref(0) // Kateb: clauses read so far
const signed = ref(0) // Signature: steps completed so far
let timers: number[] = []
const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))
function clearTimers() { timers.forEach(clearTimeout); timers = [] }
const STORY_MS: Record<Key, number> = { ops: 1800, kateb: 0, sign: 0 }

function playStory(key: Key) {
  clearTimers()
  const nClauses = props.data.kateb.clauses.length
  const nSteps = props.data.sign.steps.length
  if (motion.reduced()) { scanned.value = nClauses; signed.value = nSteps; return }
  if (key === "kateb") {
    scanned.value = 0
    for (let i = 1; i <= nClauses; i++) later(450 + i * 700, () => { scanned.value = i })
    STORY_MS.kateb = 450 + nClauses * 700 + 600
  } else if (key === "sign") {
    signed.value = 0
    for (let i = 1; i <= nSteps; i++) later(400 + i * 750, () => { signed.value = i })
    STORY_MS.sign = 400 + nSteps * 750 + 600
  }
  scheduleNext(key)
}
const kateDone = computed(() => scanned.value >= props.data.kateb.clauses.length)
const signDone = computed(() => signed.value >= props.data.sign.steps.length)
const signSteps = computed<Step[]>(() =>
  props.data.sign.steps.map((s, i) => ({ label: s.label, state: i < signed.value ? "done" : i === signed.value ? "current" : "upcoming" })),
)

/* ---- Moving on by itself while on screen, until the reader picks a chapter ---- */
const auto = ref(true)
const inView = ref(false)
let autoMove = false
function scheduleNext(key: Key) {
  later(STORY_MS[key] + 4200, () => {
    if (!auto.value || !inView.value || motion.reduced()) return
    const keys = props.data.tabs.map((t) => t.key)
    autoMove = true
    tab.value = keys[(keys.indexOf(key) + 1) % keys.length]
  })
}
watch(tab, (key) => {
  if (!autoMove) auto.value = false
  autoMove = false
  playStory(key)
})
let io: IntersectionObserver | undefined
onMounted(() => {
  io = new IntersectionObserver(([e]) => {
    const was = inView.value
    inView.value = e.isIntersecting
    if (e.isIntersecting && !was) playStory(tab.value)
  }, { threshold: 0.35 })
  if (rootEl.value) io.observe(rootEl.value)
})
onBeforeUnmount(() => { io?.disconnect(); clearTimers() })

/* ---- Screen change: the old screen steps back, the new one rises and its parts follow in turn ---- */
function onEnter(el: Element, done: () => void) {
  motion.play(el, { opacity: [0, 1], translateY: [14, 0], duration: 420, ease: "outCubic", onComplete: done })
  el.querySelectorAll("[data-step], tbody tr").forEach((part, i) =>
    motion.play(part, { opacity: [0, 1], translateY: [10, 0], duration: 420, delay: 140 + i * 80, ease: "outCubic" }),
  )
}
function onLeave(el: Element, done: () => void) {
  motion.play(el, { opacity: [1, 0], translateY: [0, -8], duration: 200, ease: "inQuad", onComplete: done })
}
</script>

<template>
  <div ref="rootEl" class="flex flex-col items-center gap-8">
    <TabButtons v-model="tab" :options="options" size="md" :aria-label="data.label" />

    <div class="w-full max-w-5xl overflow-hidden rounded-[28px] border border-outline-gray-2 bg-surface-elevation-1 p-4 shadow-xl sm:p-7">
      <Transition mode="out-in" :css="false" @enter="onEnter" @leave="onLeave">
        <div :key="tab">
          <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <span class="relative flex size-2.5" aria-hidden="true">
                <span class="absolute inset-0 rounded-full bg-surface-blue-6 opacity-60 motion-safe:animate-ping" />
                <span class="relative size-2.5 rounded-full bg-surface-blue-6" />
              </span>
              <span class="text-base font-semibold text-ink-gray-8">{{ current.product }}</span>
            </div>
            <Transition enter-from-class="opacity-0 scale-75" enter-active-class="transition duration-300 ease-out">
              <Status v-if="tab === 'sign' && signDone" tone="success" :label="data.sign.status" />
            </Transition>
            <span v-if="tab === 'ops'" class="text-sm text-ink-gray-5">{{ data.ops.sale }}</span>
          </div>

          <div v-if="tab === 'ops'" class="grid gap-5">
            <div class="grid gap-3 sm:grid-cols-3">
              <StatCard v-for="s in data.ops.stats" :key="s.label" data-step>
                <StatCardLabel>{{ s.label }}</StatCardLabel>
                <StatCardValue>
                  <AnimatedNumber v-if="s.money != null" v-bind="money(s.money)" />
                  <bdi v-else dir="ltr">{{ s.text }}</bdi>
                </StatCardValue>
              </StatCard>
            </div>
            <!-- The ledger needs width; phones get the figures and the status lines instead. -->
            <div class="hidden sm:block"><LedgerTable :rows="data.ops.ledger" :locale="data.locale" v-bind="data.ops.ledgerLabels" /></div>
            <ul class="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0">
              <li v-for="e in data.ops.events" :key="e.label" data-step><Status :tone="e.tone" :label="e.label" /></li>
            </ul>
          </div>

          <div v-else-if="tab === 'kateb'" class="grid gap-4 md:grid-cols-[1.4fr_1fr]">
            <div class="rounded-2xl border border-outline-gray-1 bg-surface-base p-4 sm:p-5" data-step>
              <p class="mb-4 text-base font-semibold text-ink-gray-8">{{ data.kateb.doc }}</p>
              <ul class="m-0 grid list-none gap-2 p-0">
                <li
                  v-for="(c, i) in data.kateb.clauses"
                  :key="c.label"
                  class="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-base text-ink-gray-8 transition-colors duration-300"
                  :class="i === scanned && !kateDone ? 'border-outline-blue-4 bg-surface-blue-2' : 'border-outline-gray-1 bg-surface-elevation-1'"
                >
                  <span>{{ c.label }}</span>
                  <span class="relative flex items-center">
                    <span v-if="i < scanned && c.tone === 'warning'" class="absolute -inset-1.5 rounded-full bg-surface-amber-2 motion-safe:animate-ping" aria-hidden="true" />
                    <Status :tone="i < scanned ? c.tone : 'neutral'" />
                  </span>
                </li>
              </ul>
            </div>
            <div class="flex flex-col justify-between gap-4 rounded-2xl border border-outline-gray-1 bg-surface-base p-4 sm:p-5" data-step>
              <TransitionGroup tag="div" class="flex flex-wrap gap-2" enter-from-class="opacity-0 translate-y-2" enter-active-class="transition duration-300 ease-out">
                <template v-if="kateDone">
                  <Badge v-for="(a, i) in data.kateb.actions" :key="a" theme="blue" size="lg" :style="{ transitionDelay: `${i * 70}ms` }">{{ a }}</Badge>
                </template>
              </TransitionGroup>
              <Transition enter-from-class="opacity-0" enter-active-class="transition duration-500 delay-300">
                <Status v-if="kateDone" tone="success" :label="data.kateb.done" />
              </Transition>
            </div>
          </div>

          <div v-else class="py-6" data-step>
            <Steps :steps="signSteps" :label="data.sign.status" />
          </div>
        </div>
      </Transition>
    </div>

    <Transition mode="out-in" enter-from-class="opacity-0 translate-y-2" enter-active-class="transition duration-300 ease-out" leave-to-class="opacity-0" leave-active-class="transition duration-150">
      <div :key="tab" class="max-w-2xl text-center">
        <h3 class="m-0 text-[clamp(1.4rem,2.4vw,1.9rem)] font-bold leading-snug text-ink-gray-9">{{ current.title }}</h3>
        <p class="m-0 mt-3 text-[clamp(1.05rem,1.3vw,1.2rem)] leading-relaxed text-ink-gray-5">{{ current.body }}</p>
        <a v-if="current.link" :href="current.link.href" target="_blank" rel="noopener noreferrer" class="group mt-4 inline-flex items-center gap-1 text-base font-semibold text-ink-blue-6">
          {{ current.link.label }}
          <span class="transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1">{{ data.more }}</span>
        </a>
      </div>
    </Transition>
  </div>
</template>
