import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "freshy-app",
    emptyOutDir: false,
    lib: {
      entry: "components/liquid-glass-breadcrumb-element.tsx",
      name: "FreshyLiquidBreadcrumb",
      formats: ["iife"],
      fileName: () => "liquid-breadcrumb.js",
    },
  },
});
