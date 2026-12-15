import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    coverage: {
      provider: "v8",
      // Logic lives in src/lib and is unit-tested here. Routes, the proxy and the
      // Auth.js wiring in src/app, src/auth*.ts and src/proxy.ts are covered by E2E.
      include: ["src/lib/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
      exclude: [
        // Need a live database or Auth.js runtime; covered by E2E.
        "src/lib/db.ts",
        "src/lib/auth/session.ts",
      ],
      reporter: ["text", "html", "json-summary"],
      thresholds: { lines: 70, functions: 70, branches: 70, statements: 70 },
    },
  },
});
