import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("Dockerfile", () => {
  // The base image ships one Chromium build; a newer playwright looks for
  // another and every browser crawler (GitHub Trending) fails to launch.
  it("pins the Playwright image to the locked playwright version", () => {
    const lock = JSON.parse(readFileSync("package-lock.json", "utf8")) as {
      packages: Record<string, { version: string }>;
    };
    const locked = lock.packages["node_modules/playwright-core"].version;
    const tags = [
      ...readFileSync("Dockerfile", "utf8").matchAll(
        /mcr\.microsoft\.com\/playwright:v([\d.]+)-/g,
      ),
    ].map((match) => match[1]);
    expect(tags.length).toBeGreaterThan(0);
    expect(new Set(tags)).toEqual(new Set([locked]));
  });
});

// The runtime stage runs as `app`, but SQLite writes knowledge.db under
// /app/data (config.dbPath default). A named volume inherits the image
// directory's owner, so a root-owned /app/data makes getDb() fail with
// SQLITE_CANTOPEN on the first start (issue #97).
describe("Dockerfile runtime stage", () => {
  const stages = readFileSync("Dockerfile", "utf8").split(/^FROM /m);
  const runtime = stages[stages.length - 1];
  const lines = runtime.split("\n");
  const index = (pattern: RegExp) =>
    lines.findIndex((line) => pattern.test(line));

  it("runs as the unprivileged app user", () => {
    expect(index(/^USER app\b/)).toBeGreaterThan(-1);
  });

  it("creates /app/data owned by app before switching user", () => {
    const owned = index(
      /(install\s+-d\s+-o\s+app\s+-g\s+app\s+\/app\/data|chown\s+(-R\s+)?app:app\s+\/app\/data)/,
    );
    expect(owned).toBeGreaterThan(-1);
    expect(owned).toBeLessThan(index(/^USER app\b/));
    expect(owned).toBeLessThan(index(/^VOLUME \["\/app\/data"\]/));
  });
});
