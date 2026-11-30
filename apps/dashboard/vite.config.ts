import tailwindcss from "@tailwindcss/vite"
import viteReact from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// `vite build` writes dist/, which `tloop dashboard` serves from the package.
// In dev, /api goes to a `tloop dashboard --port 4897 --allow-origin http://127.0.0.1:4898`.
export default defineConfig({
  base: "/",
  resolve: { tsconfigPaths: true, dedupe: ["react", "react-dom"] },
  server: {
    host: "127.0.0.1",
    port: 4898,
    strictPort: true,
    proxy: { "/api": { target: "http://127.0.0.1:4897", changeOrigin: true } },
  },
  // Served from 127.0.0.1, so one bundle beats splitting it.
  build: { outDir: "dist", assetsDir: "assets", emptyOutDir: true, chunkSizeWarningLimit: 800 },
  plugins: [viteReact(), tailwindcss()],
})
