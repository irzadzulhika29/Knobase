import { defineConfig } from "vite";

/** Dua hasil: modul ES untuk npm, dan satu file mandiri untuk tag <script>. */
export default defineConfig(({ mode }) => {
  const script = mode === "script";
  return {
    define: { "process.env.NODE_ENV": '"production"' },
    build: {
      target: "es2022",
      emptyOutDir: false,
      lib: script
        ? { entry: "src/script.ts", formats: ["iife"], name: "KnobaseWidget", fileName: () => "widget.js" }
        : { entry: { index: "src/index.ts", react: "src/react.ts" }, formats: ["es"] },
      rollupOptions: script ? {} : { external: ["react"], output: { banner: (chunk) => (chunk.name === "react" ? '"use client";' : "") } },
    },
  };
});
