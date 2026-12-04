import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "freshy-app",
    emptyOutDir: false,
    lib: {
      entry: "components/liquid-glass-element.tsx",
      name: "FreshyLiquidTabs",
      formats: ["iife"],
      fileName: () => "liquid-tabs.js",
    },
  },
});
