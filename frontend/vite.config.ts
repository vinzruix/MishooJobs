import { defineConfig, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import type { ServerResponse } from "node:http";

const BACKEND_TARGET = "http://localhost:8000";

function configureBackendProxy(proxy: Parameters<NonNullable<ProxyOptions["configure"]>>[0]) {
  proxy.on("error", (_err, _req, res) => {
    const serverRes = res as ServerResponse | undefined;
    if (!serverRes || typeof serverRes.writeHead !== "function" || serverRes.headersSent) {
      return;
    }
    serverRes.writeHead(503, { "Content-Type": "application/json" });
    serverRes.end(
      JSON.stringify({
        error: "BackendUnavailable",
        message:
          "El servidor backend no está disponible en http://localhost:8000. Inicia Uvicorn e intenta de nuevo.",
      })
    );
  });
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: BACKEND_TARGET,
        changeOrigin: true,
        configure: configureBackendProxy,
      },
      "/cv": {
        target: BACKEND_TARGET,
        changeOrigin: true,
        configure: configureBackendProxy,
      },
    },
  },
});
