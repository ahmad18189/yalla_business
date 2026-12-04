import { resolve } from "node:path"
import vue from "@vitejs/plugin-vue"
import Icons from "unplugin-icons/vite"
import { defineConfig } from "vite"

/* Yalla UI islands for the server-rendered homepage: one script and one stylesheet with fixed names, so the
   template can load them with a ?v= from the file time. */
export default defineConfig({
  base: "/assets/yalla_business/islands/",
  plugins: [vue(), Icons({ compiler: "vue3" })],
  resolve: {
    // @yalla/ui-vue is linked from ../../yalla_ui/vue with its own node_modules: one copy of each runtime.
    dedupe: ["vue", "vue-router"],
    // Libraries Yalla UI imports that the islands never use: swapped for stubs in this build only (see src/stubs).
    alias: [
      { find: /^vue-sonner\/style\.css$/, replacement: resolve(import.meta.dirname, "src/stubs/empty.css") },
      { find: /^vue-sonner$/, replacement: resolve(import.meta.dirname, "src/stubs/vue-sonner.ts") },
      { find: /^feather-icons$/, replacement: resolve(import.meta.dirname, "src/stubs/feather-icons.ts") },
    ],
  },
  build: {
    outDir: resolve(import.meta.dirname, "../yalla_business/public/islands"),
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, "src/islands.ts"),
      // Yalla UI is imported through its barrel; treat its modules as side-effect free (styles excepted) so the
      // components the islands do not use are dropped. Local to this build: other apps keep their settings.
      treeshake: {
        moduleSideEffects: (id) => !id.includes("/yalla_ui/vue/src/") || id.includes(".css") || id.includes("type=style"),
      },
      output: {
        entryFileNames: "islands.js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: (a) => (a.names?.[0]?.endsWith(".css") ? "islands.css" : "assets/[name]-[hash][extname]"),
      },
    },
  },
})
