import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "evo-vendor-changelogs-"));
process.env.DB_PATH = join(dir, "vendor.db");

const { db, getDb } = await import("../knowledge/store.js");
const { removalDate } = await import("../crawler/claude-notes.js");
const {
  crawlVendorChangelog,
  OPENAI_CHANGELOG_SOURCE,
  parseGeminiChangelog,
  parseOpenAiChangelog,
  VENDOR_CHANGELOGS,
} = await import("../crawler/vendor-changelogs.js");

afterAll(() => {
  getDb().close();
  rmSync(dir, { recursive: true, force: true });
});

// Shapes copied from developers.openai.com/api/docs/changelog.md on 2026-12-09.
const OPENAI = `# Changelog

> The latest features and updates to the OpenAI API.

## December, 2026

### Dec 4

Feature · API: v1/organization

Use an Admin API key to read and update your organization’s profile.

Manage these settings through the [Admin API](https://x/admin).

### Dec 2

Update

Released [OpenAI Go SDK 4.0](https://x/go).

## August, 2026

### Aug 26

Update · Model: whisper-1

Announced the deprecation of \`whisper-1\`. These models will shut down on February 26, 2027.

The Assistants API shut down on August 26, 2026.
`;

// Same page on 2026-12-26: a showcase on top, months and days one level deeper.
const OPENAI_NESTED = `# Updates

## What's new

### Test an organization webhook

Use an Admin API key to create an endpoint.

## Changelog

### December, 2026

#### Dec 21

Feature · Model: gpt-6.2-cyber

Approved organizations can use GPT-6.2 Cyber.

### November, 2026

#### Nov 24

Update

Usage reports load faster.
`;

// Shapes copied from aistudio.google.com/docs/changelog.md.txt on 2026-12-09.
const GEMINI = `> ## AI Agent Context
> - Full documentation index: https://aistudio.google.com/llms.txt

# Release notes

This page documents updates to the Gemini API.

## December 8, 2026  {% id="12-08-2026" %}

*   **Managed Agents Dashboard**: Launched the
    [dashboard](https://x/dash) to observe agents.

*   **Nano Banana 3 GA**: Released image generation. Key additions include:

    *   **Native alpha transparency**: transparent PNGs.

    See the [guide](https://x/img).

## December 4, 2026  {% id="12-04-2026" %}

*   **Lyria RealTime deprecation**: \`lyria-realtime-exp\` is deprecated and will shut down on December 15, 2026.
`;

describe("parseOpenAiChangelog", () => {
  it("dates each entry by its month heading and drops the label line", () => {
    const notes = parseOpenAiChangelog(OPENAI);
    expect(notes.map((n) => n.day)).toEqual([
      "2026-12-04",
      "2026-12-02",
      "2026-08-26",
    ]);
    // Both paragraphs belong to one entry; "Feature · API" is metadata.
    expect(notes[0].text).toMatch(/^Use an Admin API key.*Manage these/);
    expect(notes.some((n) => /Feature ·|latest features/.test(n.text))).toBe(
      false,
    );
  });

  it("keeps the latest removal when an entry names two", () => {
    const [, , whisper] = parseOpenAiChangelog(OPENAI);
    expect(removalDate(whisper.text)).toBe("2027-02-26");
  });
});

describe("parseGeminiChangelog", () => {
  it("makes one note per top-level bullet, nested lines included", () => {
    const notes = parseGeminiChangelog(GEMINI);
    expect(notes.map((n) => `${n.day}#${n.index}`)).toEqual([
      "2026-12-08#0",
      "2026-12-08#1",
      "2026-12-04#0",
    ]);
    expect(notes[1].text).toContain("Native alpha transparency");
    expect(notes[1].text).toContain("See the [guide]");
    expect(
      notes.some((n) => /Agent Context|documents updates/.test(n.text)),
    ).toBe(false);
  });

  it("reads 'will shut down on' as the removal date", () => {
    expect(removalDate(parseGeminiChangelog(GEMINI)[2].text)).toBe(
      "2026-12-15",
    );
  });
});

describe("crawlVendorChangelog", () => {
  const openai = VENDOR_CHANGELOGS.find(
    (c) => c.source === OPENAI_CHANGELOG_SOURCE,
  );

  it("saves recent entries and future removals under the vendor label, once", async () => {
    if (!openai) throw new Error("OpenAI changelog not registered");
    const now = new Date("2026-12-09T12:00:00Z");
    const fetch = async (url: string) => {
      expect(url).toBe(openai.markdownUrl);
      return OPENAI;
    };
    expect(await crawlVendorChangelog(openai, now, fetch)).toBe(3);
    expect(await crawlVendorChangelog(openai, now, fetch)).toBe(0);
    const saved = db.getArticlesSince(1, 50, { source: openai.source });
    expect(saved.map((a) => a.title)).toContain(
      "OpenAI API 2026-12-02: Released OpenAI Go SDK 4.0.",
    );
    const whisper = saved.find((a) => a.title.includes("whisper"));
    expect(JSON.parse(whisper?.tags ?? "[]")).toContain("removal:2027-02-26");
    expect(whisper?.url).toMatch(
      /^https:\/\/developers\.openai\.com\/api\/docs\/changelog#2026-08-26-/,
    );
  });

  it("fails loudly when the page format changes", async () => {
    if (!openai) throw new Error("OpenAI changelog not registered");
    await expect(
      crawlVendorChangelog(openai, new Date(), async () => "<html></html>"),
    ).rejects.toThrow(/No release note/);
  });
});

describe("OpenAI changelog below a showcase", () => {
  it("reads the dated entries and ignores the undated showcase", () => {
    expect(
      parseOpenAiChangelog(OPENAI_NESTED).map(({ day, text }) => [day, text]),
    ).toEqual([
      ["2026-12-21", "Approved organizations can use GPT-6.2 Cyber."],
      ["2026-11-24", "Usage reports load faster."],
    ]);
  });
});
