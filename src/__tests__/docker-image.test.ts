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
