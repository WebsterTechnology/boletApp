/// <reference types="vitest/config" />
import { randomUUID } from "node:crypto";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => {
  const buildId = command === "build" ? randomUUID() : "";

  return {
    define: { __HTN_BUILD_ID__: JSON.stringify(buildId) },
    plugins: [
      react(),
      {
        name: "htnovatech-build-version",
        apply: "build",
        generateBundle() {
          this.emitFile({
            type: "asset",
            fileName: "htn-version.json",
            source: JSON.stringify({ buildId }),
          });
        },
      },
    ],
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: ["./tests/setup.ts"],
      include: ["tests/**/*.test.{ts,tsx}"],
      css: { modules: { classNameStrategy: "non-scoped" } },
    },
  };
});
