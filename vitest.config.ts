import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // desktop/ tem pacote e runner proprios; knowledge/ tem runner do VitePress.
    exclude: ["dist/**", "node_modules/**", "desktop/**", "knowledge/**"],
    setupFiles: ["src/__tests__/setup/isolate-db.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "lcov"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/__tests__/**",
        "src/fixtures/**",
        "src/agent/benchmark-cli.ts",
        "src/observability/health-cli.ts",
        "src/index.ts",
      ],
      thresholds: {
        lines: 40,
        functions: 35,
        statements: 40,
        branches: 35,
      },
    },
  },
});
