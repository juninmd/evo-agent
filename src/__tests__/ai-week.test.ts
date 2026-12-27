import { describe, expect, it, vi } from "vitest";
import { type AiWeekDeps, generateAiWeek } from "../agent/ai-week/index.js";
import { risingKits } from "../agent/ai-week/kits.js";
import { releaseWeek } from "../agent/ai-week/release-notes.js";
import type { KitSnapshot } from "../knowledge/kit-stars.js";
import type { Article } from "../knowledge/store.js";

const TODAY = "2026-12-27";
const NOW = new Date(`${TODAY}T15:00:00Z`);
const LIMITS = { harness: 3, topic: 4 };

let id = 0;
const release = (
  title: string,
  body: string,
  source = "Claude Code Releases",
): Article =>
  ({
    id: ++id,
    title,
    source,
    url: `https://github.com/x/y/releases/tag/${encodeURIComponent(title)}`,
    summary: body.slice(0, 100),
    body,
    tags: "[]",
    engagement_score: 0,
    crawled_at: "2026-12-26 10:00:00",
  }) as Article;

const snapshot = (overrides: Partial<KitSnapshot> = {}): KitSnapshot => ({
  category: "skills",
  repo: "acme/skill",
  day: TODAY,
  stars: 100,
  description: "A skill for agents",
  createdAt: "2026-01-01T00:00:00Z",
  ...overrides,
});

const deps = (overrides: Partial<AiWeekDeps> = {}): AiWeekDeps => ({
  articles: () => [],
  catalog: async () => [],
  kits: () => [],
  velocity: () => [],
  readme: async () => "",
  seen: () => new Set(),
  stack: [],
  localize: async (items) => items,
  ...overrides,
});

describe("releaseWeek", () => {
  it("folds a week of versions into one entry and drops the fixes", () => {
    const { harnesses } = releaseWeek(
      [
        release("v2.1.9", "- Added a stack flag to the review command"),
        release("v2.1.10", "- Bug fixes and reliability improvements"),
        release(
          "v2.1.8",
          "**Fixed**\n\n- The window no longer freezes on resize",
        ),
      ],
      [],
      LIMITS,
    );
    expect(harnesses).toHaveLength(1);
    // 2.1.10 is newer than 2.1.9: versions compare as numbers, not text.
    expect(harnesses[0].versions).toBe("v2.1.8 → v2.1.10");
    expect(harnesses[0].changes.map((c) => c.text)).toEqual([
      "Added a stack flag to the review command",
    ]);
  });

  it("moves hook, plugin and skill lines to their sections, once each", () => {
    const { harnesses, topics } = releaseWeek(
      [
        release(
          "v3.0.0",
          [
            "- Changed PostToolUse hooks to skip background commands",
            "- Added tabs for every plugin you installed",
            "- Skills from MCP servers are now generally available",
            "- Added caching to the /api/skill and /api/model endpoints",
          ].join("\n"),
        ),
      ],
      [],
      LIMITS,
    );
    expect(topics.get("hooks")).toHaveLength(1);
    expect(topics.get("plugins")).toHaveLength(1);
    expect(topics.get("skills")).toHaveLength(1);
    expect(harnesses[0].changes.map((c) => c.text)).toEqual([
      "Added caching to the /api/skill and /api/model endpoints",
    ]);
  });

  it("strips PR links, hashes and escapes but keeps identifiers", () => {
    const { harnesses } = releaseWeek(
      [
        release(
          "v1.0.0",
          "**Added**\n\n- Set COPILOT\\_MCP\\_TOKEN to sign in apart ([#12](https://github.com/a/b/pull/12)) (80deee4)",
        ),
      ],
      [],
      LIMITS,
    );
    expect(harnesses[0].changes[0].text).toBe(
      "Set COPILOT_MCP_TOKEN to sign in apart",
    );
  });

  it("does not compare versions of different apps of one product", () => {
    const { harnesses } = releaseWeek(
      [
        release(
          "Desktop v0.0.52",
          "- New local models page for this machine",
          "Cline Releases",
        ),
        release(
          "CLI v3.0.77",
          "- New command that prints hardware details",
          "Cline Releases",
        ),
      ],
      [],
      LIMITS,
    );
    expect(harnesses[0].versions).toBe("2 versões");
  });
});

describe("risingKits", () => {
  const rank = (rows: KitSnapshot[], seen = new Set<string>()) =>
    risingKits(rows, TODAY, seen, 4);

  it("ranks by weekly gain, so total stars never decide", () => {
    const picked = rank([
      snapshot({ repo: "big/veteran", day: "2026-12-20", stars: 200_000 }),
      snapshot({ repo: "big/veteran", stars: 200_070 }),
      snapshot({ repo: "small/rising", day: "2026-12-20", stars: 100 }),
      snapshot({ repo: "small/rising", stars: 800 }),
    ]).get("skills");
    expect(picked?.map((kit) => [kit.repo, kit.gain, kit.days])).toEqual([
      ["small/rising", 700, 7],
      ["big/veteran", 70, 7],
    ]);
  });

  it("leaves out a veteran seen once: its weekly gain is unknown", () => {
    const picked = rank([
      snapshot({ repo: "big/veteran", stars: 200_000 }),
      snapshot({
        repo: "new/one",
        stars: 90,
        createdAt: "2026-12-17T00:00:00Z",
      }),
    ]).get("skills");
    expect(picked).toMatchObject([{ repo: "new/one", gain: 90, days: 10 }]);
  });

  it("shows a repo with several topics once and skips recent picks", () => {
    const fresh = { createdAt: "2026-12-17T00:00:00Z" };
    const result = rank(
      [
        snapshot({ ...fresh, repo: "a/both" }),
        snapshot({ ...fresh, repo: "a/both", category: "hooks" }),
        snapshot({ ...fresh, repo: "a/seen" }),
      ],
      new Set(["https://github.com/a/seen"]),
    );
    expect(result.get("hooks")?.map((kit) => kit.repo)).toEqual(["a/both"]);
    expect(result.get("skills")).toEqual([]);
  });

  it("drops a repo that lost stars or left the search days ago", () => {
    const result = rank([
      snapshot({ repo: "a/down", day: "2026-12-20", stars: 120 }),
      snapshot({ repo: "a/down", stars: 100 }),
      snapshot({ repo: "a/gone", day: "2026-12-20", stars: 10 }),
      snapshot({ repo: "a/gone", day: "2026-12-22", stars: 90 }),
    ]);
    expect(result.get("skills")).toEqual([]);
  });
});

describe("generateAiWeek", () => {
  const model = {
    id: "anthropic/claude-x",
    name: "Claude X",
    created: Date.parse("2026-12-22T00:00:00Z") / 1000,
    pricing: { prompt: "0.000004", completion: "0.00002" },
  };

  it("publishes sections in order, with repos marked as unaudited", async () => {
    const { article, message } = await generateAiWeek(
      NOW,
      deps({
        articles: () => [
          release(
            "v3.0.0",
            "- Added a first flag to the review command\n- Changed hooks to run in the background",
          ),
        ],
        catalog: async () => [model],
        kits: () => [
          snapshot({ stars: 90, createdAt: "2026-12-17T00:00:00Z" }),
        ],
        readme: async () => "```bash\nnpx skills add acme/skill\n```",
      }),
    );
    expect(article.title).toBe("Semana de IA: 21/12 a 27/12/2026");
    expect(article.slug).toBe("aiweek-2026-12-27");
    expect(article.content.match(/^## .+$/gm)).toEqual([
      "## A semana em um minuto",
      "## Modelos novos",
      "## Agent harnesses",
      "## Skills",
      "## Hooks",
    ]);
    expect(article.content).toContain("não auditados");
    expect(article.content).toContain("npx skills add acme/skill");
    expect(message.length).toBeLessThan(4096);
    expect(message).toContain("Claude X");
  });

  it("cites a release once, though several of its lines are listed", async () => {
    // published_evidence is UNIQUE(article, source): a repeat fails the publish.
    const { article } = await generateAiWeek(
      NOW,
      deps({
        articles: () => [
          release(
            "v3.0.0",
            "- Added a first flag to the review command\n- Introduced another panel for sessions",
          ),
        ],
      }),
    );
    const urls = article.evidence.map((row) => row.sourceUrl);
    expect(urls).toHaveLength(1);
    expect(article.sources).toEqual(urls);
  });

  it("translates the line but never the repo or product name", async () => {
    const localize = vi.fn(async (items) =>
      items.map((item: { title: string }) => ({
        ...item,
        title: "Título inventado",
        line: "Frase em português",
      })),
    );
    const { article } = await generateAiWeek(
      NOW,
      deps({
        kits: () => [
          snapshot({ stars: 90, createdAt: "2026-12-17T00:00:00Z" }),
        ],
        localize,
      }),
    );
    expect(article.content).toContain("acme/skill");
    expect(article.content).toContain("Frase em português");
    expect(article.content).not.toContain("Título inventado");
  });

  it("ships without models when the catalog is down", async () => {
    const { article } = await generateAiWeek(
      NOW,
      deps({
        catalog: async () => {
          throw new Error("HTTP 503");
        },
        articles: () => [
          release("v3.0.0", "- Added a first flag to the review command"),
        ],
      }),
    );
    expect(article.content).not.toContain("## Modelos novos");
  });

  it("fails instead of publishing an empty edition", async () => {
    await expect(generateAiWeek(NOW, deps())).rejects.toThrow(/Nothing/);
  });
});
