/* Yalla UI islands for the homepage. The page stays server-rendered (content, SEO); these mount Yalla UI components
   where it helps. Each island reads its props from a data-props JSON attribute on its mount element. */
import { createApp, h, ref, watch } from "vue"
import { SiteHeader, YallaProvider } from "@yalla/ui-vue"
import "./islands.css"

type Mode = "light" | "dark"
type Locale = "ar" | "en"
const root = document.documentElement

/* The page's own scripts keep the mode in data-sm-mode and the sm_mode cookie; Yalla UI reads data-theme. */
function applyMode(mode: Mode) {
  root.setAttribute("data-sm-mode", mode)
  root.dataset.theme = mode
  root.style.colorScheme = mode
  document.body?.setAttribute("data-sm-mode", mode)
  document.cookie = `sm_mode=${mode}; path=/; max-age=31536000; SameSite=Lax`
}
/* The page is rendered per language: save the choice and reload with ?lang=. */
function applyLocale(locale: Locale) {
  document.cookie = `sm_lang=${locale}; path=/; max-age=31536000; SameSite=Lax`
  const url = new URL(window.location.href)
  url.searchParams.set("lang", locale)
  window.location.href = url.toString()
}
const currentMode = (): Mode => (root.getAttribute("data-sm-mode") === "dark" ? "dark" : "light")
root.dataset.theme = currentMode()
new MutationObserver(() => { root.dataset.theme = currentMode() }).observe(root, { attributes: true, attributeFilter: ["data-sm-mode"] })

function mountHeader(el: HTMLElement) {
  const props = JSON.parse(el.dataset.props || "{}")
  const locale = (root.lang === "en" ? "en" : "ar") as Locale
  createApp({
    setup() {
      const mode = ref<Mode>(currentMode())
      const loc = ref<Locale>(locale)
      watch(mode, applyMode)
      watch(loc, applyLocale)
      return () =>
        h(YallaProvider, { theme: "dusk", mode: mode.value, locale }, () =>
          h(SiteHeader, {
            ...props,
            mode: mode.value,
            "onUpdate:mode": (v: Mode) => { mode.value = v },
            locale: loc.value,
            "onUpdate:locale": (v: Locale) => { loc.value = v },
          }),
        )
    },
  }).mount(el)
  el.classList.add("yb-island")
}

document.querySelectorAll<HTMLElement>("[data-island='site-header']").forEach(mountHeader)
