import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "evo-dev-watch-"));
process.env.DB_PATH = join(dir, "dev-watch.db");

const mocks = vi.hoisted(() => {
  const notifyDevBrief = vi.fn(async () => ({ delivered: true }));
  return {
    publishedUrl: "https://pages.test/reports/devbrief-2026-11-22",
    notifyDevBrief,
    brief: {
      article: {
        title: "Radar dev 22/11/2026",
        slug: "devbrief-2026-11-22",
        summary: "resumo do radar",
        tags: ["devbrief"],
        sources: [],
        evidence: [],
        editorialMetrics: {
          considered: 0,
          selected: 0,
          rejected: 0,
          buckets: {},
          primarySources: 0,
        },
        content: "# Radar dev 22/11/2026",
        date: "2026-11-22",
      },
      top: [
        {
          section: "claude",
          title: "Claude API",
          url: "https://example.test/claude",
          line: "linha",
          source: "claude",
          strength: 1,
        },
      ],
      message: "mensagem do brief",
    },
  };
});

vi.mock("../agent/dev-brief/index.js", () => ({
  generateDevBrief: async () => mocks.brief,
}));
vi.mock("../publisher/github.js", () => ({
  publishWeeklyReport: async () => mocks.publishedUrl,
}));
vi.mock("../notifier/telegram.js", () => ({
  notifyDevAlert: vi.fn(),
  notifyDevBrief: mocks.notifyDevBrief,
  notifyModelLaunch: vi.fn(),
}));

const { db, getDb } = await import("../knowledge/store.js");
const { devBriefCycle } = await import("../dev-watch.js");

afterAll(() => {
  getDb().close();
  rmSync(dir, { recursive: true, force: true });
});

describe("dev brief notification", () => {
  it("marks the published row delivered so the outbox does not resend it", async () => {
    db.savePublished({
      slug: "devbrief-2026-11-22",
      title: mocks.brief.article.title,
      url: mocks.publishedUrl,
      date: mocks.brief.article.date,
      summary: mocks.brief.article.summary,
      tags: mocks.brief.article.tags,
      kind: "report",
      period: "devbrief",
      content: mocks.brief.article.content,
    });

    const result = await devBriefCycle();

    expect(result.notified).toBe(true);
    expect(mocks.notifyDevBrief).toHaveBeenCalledTimes(1);
    const row = db.getPublishedBySlug("devbrief-2026-11-22");
    expect(row?.notification_status).toBe("delivered");
    expect(row?.notification_attempts).toBe(1);
  });
});
