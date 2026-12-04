import autoprefixer from "autoprefixer"
import tailwindcss from "tailwindcss"

/* From yui-base.css keep only CSS custom properties on :root, the dark theme and Tailwind's own defaults.
   Everything else Tailwind's base layer emits (form, font and paragraph rules) would restyle the whole page. */
const KEEP = new Set([":root", '[data-theme="dark"]', "*, ::before, ::after", "::backdrop"])
const varsOnly = () => ({
  postcssPlugin: "yb-base-vars-only",
  OnceExit(root) {
    const fromBase = (node) => node.source?.input?.file?.endsWith("yui-base.css")
    root.walkAtRules((at) => { if (fromBase(at)) at.remove() })
    root.walkRules((rule) => {
      if (!fromBase(rule)) return
      if (!KEEP.has(rule.selector.trim())) return rule.remove()
      rule.walkDecls((d) => { if (!d.prop.startsWith("--")) d.remove() })
    })
  },
})
varsOnly.postcss = true

export default { plugins: [tailwindcss(), varsOnly(), autoprefixer()] }
