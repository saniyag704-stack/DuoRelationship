// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { devSpeechToTextPlugin } from "./vite-dev-stt";

const isStaticSpa = process.env.STATIC_SPA === "true" || process.env.GITHUB_PAGES === "true";
const basePath = process.env.GITHUB_PAGES === "true" ? "/DuoRelationship/" : "/";

export default defineConfig({
  plugins: [devSpeechToTextPlugin()],
  vite: {
    base: basePath,
    server: {
      allowedHosts: [".trycloudflare.com"],
    },
  },
  ...(isStaticSpa ? { nitro: false } : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    ...(isStaticSpa
      ? {
          spa: {
            enabled: true,
            prerender: {
              enabled: true,
              outputPath: "/index.html",
            },
          },
        }
      : {}),
  },
});
