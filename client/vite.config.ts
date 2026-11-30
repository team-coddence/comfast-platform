import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // L'API tourne sur 4000 en local (le port 8000 est souvent déjà pris).
  const apiTarget = env.VITE_API_PROXY_TARGET || "http://localhost:4000";
  // Les déploiements de preview Vercel tournent sur l'API simulée (src/mocks) :
  // le CORS de l'API n'autorise que l'origine de production.
  const previewOnVercel = process.env.VERCEL_ENV === "preview";

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    define: previewOnVercel ? { "import.meta.env.VITE_MOCK_API": JSON.stringify("true") } : undefined,
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    server: {
      port: 3000,
      host: "0.0.0.0",
      allowedHosts: ["kickable-mitzie-unexecutorial.ngrok-free.dev"],
      // Le front appelle /api/v1/… sur sa propre origine : pas de CORS en dev.
      proxy: {
        "/api": { target: apiTarget, changeOrigin: false },
      },
    },
  };
});
