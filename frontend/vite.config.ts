import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.API_PROXY_TARGET || "http://localhost:4000";

  return {
    // The browser calls the API on its own origin, so no CORS and the sign-in cookie just works.
    server: {
      port: Number(env.PORT) || 5173,
      strictPort: true,
      proxy: { "/api": { target, xfwd: true } },
    },
    plugins: [
      tsConfigPaths(),
      tanstackStart({
        // Use src/server.ts (SSR error wrapper) as the server entry.
        server: { entry: "server" },
      }),
      viteReact(),
      tailwindcss(),
      // In a production build the same /api path is forwarded to the API server.
      nitro({ routeRules: { "/api/**": { proxy: `${target}/api/**` } } }),
    ],
  };
});
