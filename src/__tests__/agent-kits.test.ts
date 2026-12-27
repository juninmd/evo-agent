import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  crawlAgentKits,
  isUsableKit,
  KIT_TOPICS,
  type KitRepo,
  kitQueries,
} from "../crawler/agent-kits.js";
import { kitStars } from "../knowledge/kit-stars.js";
import { getDb } from "../knowledge/store.js";

const TODAY = "2026-12-27";
const NOW = new Date(`${TODAY}T15:00:00Z`);

const kit = (overrides: Partial<KitRepo> = {}): KitRepo => ({
  full_name: "acme/review-hooks",
  description: "Hooks for Claude Code that block weak tests",
  stargazers_count: 200,
  forks_count: 20,
  created_at: "2026-12-10T00:00:00Z",
  archived: false,
  fork: false,
  license: { spdx_id: "MIT" },
  ...overrides,
});

describe("isUsableKit", () => {
  it("rejects the star-farm pattern: hundreds of stars, no fork, no real license", () => {
    // Real case, 2026-12-22: a dozen "claude-code-*" lookalikes at ~420 stars.
    expect(
      isUsableKit(kit({ stargazers_count: 420, forks_count: 0 }), TODAY),
    ).toBe(false);
    expect(
      isUsableKit(kit({ license: { spdx_id: "NOASSERTION" } }), TODAY),
    ).toBe(false);
    expect(
      isUsableKit(kit({ stargazers_count: 1020, forks_count: 2 }), TODAY),
    ).toBe(false);
    expect(isUsableKit(kit(), TODAY)).toBe(true);
  });

  it("does not ask an established repo for a detected license", () => {
    const veteran = kit({ created_at: "2025-09-22T00:00:00Z", license: null });
    expect(isUsableKit(veteran, TODAY)).toBe(true);
    expect(isUsableKit(kit({ license: null }), TODAY)).toBe(false);
  });

  it.each([
    ["jailbreak pack", { full_name: "x/claude-jailbreak" }],
    ["off-topic app", { full_name: "x/carbide", description: "2D CAD tool" }],
    ["mostly Chinese", { description: "提示词合集 prompt 直接在浏览器体验" }],
    ["archived", { archived: true }],
    ["path escape", { full_name: "../etc" }],
    ["missing date", { created_at: undefined }],
  ])("rejects %s", (_name, overrides) => {
    expect(isUsableKit(kit(overrides), TODAY)).toBe(false);
  });
});

describe("crawlAgentKits", () => {
  beforeEach(() => {
    kitStars.since(TODAY);
    getDb().exec("DELETE FROM kit_stars");
  });

  it("searches each topic once a day, however often the crawl runs", async () => {
    const search = vi.fn(async () => [kit()]);
    const topics = Object.keys(KIT_TOPICS).length;
    expect(await crawlAgentKits(NOW, { search })).toBe(topics);
    expect(await crawlAgentKits(NOW, { search })).toBe(0);
    expect(search).toHaveBeenCalledTimes(topics * 2);
  });

  it("retries only the category that failed", async () => {
    const [firstHooks] = kitQueries(KIT_TOPICS.hooks, TODAY);
    const search = vi.fn(async (query: string) => {
      if (query === firstHooks) throw new Error("HTTP 403");
      return [kit()];
    });
    expect(await crawlAgentKits(NOW, { search })).toBe(3);
    expect(kitStars.hasDay("hooks", TODAY)).toBe(false);
    expect(await crawlAgentKits(NOW, { search: async () => [kit()] })).toBe(1);
  });

  it("fails when every search fails, so the source shows as failed", async () => {
    const search = async () => {
      throw new Error("HTTP 403");
    };
    await expect(crawlAgentKits(NOW, { search })).rejects.toThrow(/every/);
  });
});
