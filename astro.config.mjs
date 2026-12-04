// @ts-check
import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel";

// https://astro.build/config
// Pages are static. Only routes with `export const prerender = false` (the Lumi API) run on Vercel.
export default defineConfig({
  adapter: vercel({ maxDuration: 30 }),
  vite: {
    // The Vercel build output contains linked folders that crash the dev file watcher.
    server: { watch: { ignored: ["**/.vercel/**"] } },
  },
});
