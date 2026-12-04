/* Yalla UI islands for the homepage. The page stays server-rendered (content, SEO); these mount Yalla UI components
   where it helps. Each island reads its props from a data-props JSON attribute on its mount element. */
import { createApp, h, ref, type Component } from "vue"
import { SiteHeader, StepList, YallaProvider, revealOnScroll } from "@yalla/ui-vue"
import InquiryForm from "./InquiryForm.vue"
import PlansSection from "./PlansSection.vue"
import ProductTour from "./ProductTour.vue"
import "./islands.css"

type Mode = "light" | "dark"
type Locale = "ar" | "en"
const root = document.documentElement
const locale = (root.lang === "en" ? "en" : "ar") as Locale

/* The page's own scripts keep the mode in data-sm-mode and the sm_mode cookie; Yalla UI reads data-theme.
   One shared ref, so every island follows a switch made anywhere. */
const currentMode = (): Mode => (root.getAttribute("data-sm-mode") === "dark" ? "dark" : "light")
const mode = ref<Mode>(currentMode())
root.dataset.theme = mode.value
new MutationObserver(() => {
  mode.value = currentMode()
  root.dataset.theme = mode.value
}).observe(root, { attributes: true, attributeFilter: ["data-sm-mode"] })

function applyMode(next: Mode) {
  root.setAttribute("data-sm-mode", next)
  root.style.colorScheme = next
  document.body?.setAttribute("data-sm-mode", next)
  document.cookie = `sm_mode=${next}; path=/; max-age=31536000; SameSite=Lax`
}
/* The page is rendered per language: save the choice and reload with ?lang=. */
function applyLocale(next: Locale) {
  document.cookie = `sm_lang=${next}; path=/; max-age=31536000; SameSite=Lax`
  const url = new URL(window.location.href)
  url.searchParams.set("lang", next)
  window.location.href = url.toString()
}

/** Mount one island inside the Yalla UI provider (theme, light/dark, direction). */
function island(el: HTMLElement, render: (props: Record<string, unknown>) => ReturnType<typeof h>) {
  const props = JSON.parse(el.dataset.props || "{}")
  createApp({
    setup: () => () => h(YallaProvider, { theme: "dusk", mode: mode.value, locale }, () => render(props)),
  }).mount(el)
  el.classList.add("yb-island")
}

const ISLANDS: Record<string, (props: Record<string, unknown>) => ReturnType<typeof h>> = {
  "site-header": (props) =>
    h(SiteHeader as Component, {
      ...props,
      mode: mode.value,
      "onUpdate:mode": (v: Mode) => applyMode(v),
      locale,
      "onUpdate:locale": (v: Locale) => { if (v !== locale) applyLocale(v) },
    }),
  "product-tour": (props) => h(ProductTour, { data: props as never }),
  "step-list": (props) => h(StepList as Component, props),
  plans: (props) => h(PlansSection, { data: props as never }),
  "inquiry-form": (props) => h(InquiryForm, { data: props as never }),
}

document.querySelectorAll<HTMLElement>("[data-island]").forEach((el) => {
  const render = ISLANDS[el.dataset.island || ""]
  if (render) island(el, render)
})

/* Server-rendered blocks the page's own script leaves static rise into view (Yalla UI scroll reveal):
   grids and step lists bring their items in one after another. */
revealOnScroll("#yb-v3 .ybs-svc-grid", { stagger: true })
revealOnScroll("#yb-v3 .ybs-consult, #yb-v3 [data-island='product-tour'], #yb-v3 [data-island='plans'], #yb-v3 [data-island='inquiry-form'], #yb-v3 .ybs-partners-viewport")
