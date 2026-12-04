/* The islands never pass Feather icon names (they use lucide via unplugin-icons), so Yalla UI's FeatherIcon gets an
   empty set instead of all 280 icons (86 KB). An unknown name falls back to "circle", kept here as a plain dot. */
export default {
  icons: {
    circle: { attrs: { xmlns: "http://www.w3.org/2000/svg", viewBox: "0 0 24 24" }, contents: '<circle cx="12" cy="12" r="10"></circle>' },
  },
}
