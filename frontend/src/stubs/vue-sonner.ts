/* The islands show no toasts. YallaProvider mounts Yalla UI's ToastProvider, which needs vue-sonner (24 KB + CSS),
   so this build swaps it for a Toaster that renders nothing and a toast() that does nothing. */
import { defineComponent } from "vue"

export const Toaster = defineComponent({ name: "Toaster", inheritAttrs: false, render: () => null })
type ToastFn = ((...args: unknown[]) => string | number) & Record<string, (...args: unknown[]) => string | number>
const noop = () => 0
export const toast = new Proxy(noop, { get: () => noop }) as unknown as ToastFn
