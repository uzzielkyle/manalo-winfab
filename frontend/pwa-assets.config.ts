import { defineConfig, minimal2023Preset } from "@vite-pwa/assets-generator/config";

// Source image is copied from the repo root ./logo.png by `pnpm icons`.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, resizeOptions: { background: "#1f5fae" } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: "#1f5fae" } },
  },
  images: ["public/logo.png"],
});
