import preset from "@yalla/ui-vue/tailwind"

/* Utilities come from Yalla UI's preset. No preflight: the homepage keeps its own base styles, and islands get a
   scoped reset in islands.css instead. */
/** @type {import('tailwindcss').Config} */
export default {
  presets: [preset],
  corePlugins: { preflight: false },
  // Utilities are scoped to the page body (#yb-v3) so they outrank the page's older stylesheet on this page only.
  important: "#yb-v3",
  content: [
    "./src/**/*.{vue,ts}",
    "../yalla_business/www/showcase3.html",
    // Only the Yalla UI parts the islands use; add a component here when an island starts using it.
    "../../yalla_ui/vue/src/components/yalla/{SiteHeader,SectionHeading,LanguageSwitcher,YallaProvider}.vue",
    "../../yalla_ui/vue/src/components/yalla/{StatCard,StatCardLabel,StatCardValue,LedgerTable,MoneyAmount,Status,StatusDot,Steps,ListPager,ListSort,StepList,PricingCard}.vue",
    "../../yalla_ui/vue/src/components/yalla/trip/AnimatedNumber.vue",
    "../../yalla_ui/vue/src/components/{FormControl,TextInput,Textarea,Select,Checkbox,InputLabeling,ErrorMessage}/**/*.{vue,ts}",
    "../../yalla_ui/vue/src/components/{FormLabel,Input}.vue",
    "../../yalla_ui/vue/src/components/{Button,Icon,Spinner,Tooltip,TabButtons,Badge}/**/*.{vue,ts}",
    "../../yalla_ui/vue/src/components/Toast/**/*.{vue,ts}",
    // Shared pieces those components build on (Select's trigger and list rows, popover panel, input labels).
    "../../yalla_ui/vue/src/components/{shared,ItemListRow}/**/*.{vue,ts}",
    "../../yalla_ui/vue/src/composables/**/*.ts",
  ],
}
