import axios from "axios";
import { config } from "../../config.js";
import { CLAUDE_NOTES_SOURCE } from "../../crawler/claude-notes.js";
import { FEED_BODY_MAX } from "../../crawler/feed-items.js";
import { MCP_REGISTRY_SOURCE } from "../../crawler/mcp-registry.js";
import {
  type CatalogModel,
  fetchModelCatalog,
  type ModelCard,
  modelCard,
  recentMajorModels,
} from "../../crawler/model-launches.js";
import {
  installCommand,
  type RepoVelocity,
  rankVelocity,
} from "../../crawler/repo-velocity.js";
import { VENDOR_CHANGELOGS } from "../../crawler/vendor-changelogs.js";
import {
  feedbackStore,
  sourceWeights,
} from "../../knowledge/feedback-store.js";
import { repoStars } from "../../knowledge/repo-stars.js";
import type { Article } from "../../knowledge/store.js";
import { db } from "../../knowledge/store.js";
import { ask } from "../../utils/ai.js";
import { addDays, localDayIso } from "../../utils/date.js";
import { HTTP_LIMITS } from "../../utils/http-limits.js";
import { log } from "../../utils/logger.js";
import { plain } from "../skill-week/render.js";
import type { GeneratedArticle } from "../types.js";
import { polish } from "./clean.js";
import { localizeItems, localizeSections } from "./localize.js";
import { briefedUrls, REMINDER_DAYS } from "./novelty.js";
import {
  type BriefItem,
  pickTop,
  type RankContext,
  type Section,
  sortSection,
} from "./rank.js";
import { modelLine, renderBriefMessage, renderBriefPage } from "./render.js";
import {
  breakingDate,
  changelogItems,
  communityItems,
  communityPlace,
  fromArticle,
  REMOVAL_TAGGED,
  spreadBy,
} from "./sections.js";

const CLAUDE_SOURCES = new Set([
  CLAUDE_NOTES_SOURCE,
  "Claude Code Releases",
  "Anthropic News",
  "Anthropic Engineering",
  "Anthropic Python SDK Releases",
  "Anthropic TypeScript SDK Releases",
  "Claude Agent SDK Releases",
]);
/** API changes and the CLI first; SDK builds mostly mirror them a day later. */
const CLAUDE_SDKS = new Set([
  "Anthropic Python SDK Releases",
  "Anthropic TypeScript SDK Releases",
  "Claude Agent SDK Releases",
]);
const TOOL_SOURCES = new Set([MCP_REGISTRY_SOURCE, "GitHub Agent Skills"]);
const PER_SECTION = 6;

export interface DevBriefDeps {
  recent: () => Article[];
  breaking: () => Article[];
  catalog: () => Promise<CatalogModel[]>;
  velocity: (today: string) => RepoVelocity[];
  readme: (repo: string) => Promise<string>;
  rank: () => RankContext;
  /** URLs earlier briefs already listed. */
  seen: (today: string) => Set<string>;
  /** pt-BR wording; identity when translation is off. */
  localize: (items: BriefItem[]) => Promise<BriefItem[]>;
}

const defaultDeps: DevBriefDeps = {
  recent: () => db.getArticlesSince(1, 3000),
  breaking: () =>
    [CLAUDE_NOTES_SOURCE, ...VENDOR_CHANGELOGS.map((c) => c.source)].flatMap(
      (source) => db.getArticlesSince(240, 1000, { source }),
    ),
  catalog: fetchModelCatalog,
  velocity: (today) => rankVelocity(repoStars.since(addDays(today, -8)), today),
  readme: async (repo) => {
    const { data } = await axios.get<string>(
      `https://raw.githubusercontent.com/${repo}/HEAD/README.md`,
      { ...HTTP_LIMITS, timeout: 10_000, responseType: "text" },
    );
    return typeof data === "string" ? data.slice(0, FEED_BODY_MAX) : "";
  },
  rank: () => ({
    stack: config.readerStack,
    weights: sourceWeights(feedbackStore.tallies()),
  }),
  seen: briefedUrls,
  localize: async (items) =>
    config.devBriefTranslate ? localizeItems(ask, items) : items,
};

/** A removal shows the day it is announced, then daily in its last 14 days. */
export function breakingItems(
  articles: Article[],
  today: string,
  seen: ReadonlySet<string> = new Set(),
): BriefItem[] {
  const reminder = addDays(today, REMINDER_DAYS);
  return articles
    .map((article) => ({ article, date: breakingDate(article.tags, today) }))
    .filter((row): row is { article: Article; date: string } => !!row.date)
    .filter(({ article, date }) => !seen.has(article.url) || date <= reminder)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ article, date }) => {
      const [y, m, d] = date.split("-");
      const item = fromArticle("breaking", article, -Date.parse(date));
      return { ...item, title: `Até ${d}/${m}/${y}: ${item.title}` };
    });
}

async function repoItems(
  repos: RepoVelocity[],
  readme: DevBriefDeps["readme"],
): Promise<BriefItem[]> {
  const items: BriefItem[] = [];
  for (const repo of repos) {
    const text = await readme(repo.repo).catch(() => "");
    items.push({
      section: "repos",
      title: `${repo.repo}${repo.isNew ? " (novo)" : ""}`,
      url: repo.url,
      line: `${repo.perDay} estrelas/dia · ${repo.stars} no total. ${repo.description}`,
      source: "GitHub Trending",
      command: installCommand(text),
      strength: repo.perDay,
    });
  }
  return items;
}

/** One vendor or forum per slot before any repeats. */
function spread(section: Section, items: BriefItem[]): BriefItem[] {
  // One product per slot first: five SDK builds once buried the API notes.
  if (section === "changelogs" || section === "claude") {
    return spreadBy(items, (item) => item.source);
  }
  if (section === "community") {
    return spreadBy(items, (item) => {
      const place = communityPlace(item.source) ?? "";
      return place.startsWith("r/") ? "Reddit" : place;
    });
  }
  return items;
}

export interface DevBrief {
  article: GeneratedArticle;
  top: BriefItem[];
  message: string;
}

export async function generateDevBrief(
  now = new Date(),
  deps: DevBriefDeps = defaultDeps,
): Promise<DevBrief> {
  const today = localDayIso(now);
  const ctx = deps.rank();
  const recent = deps.recent();
  const seen = deps.seen(today);
  let cards: ModelCard[] = [];
  try {
    cards = recentMajorModels(await deps.catalog(), now, 2).map(modelCard);
  } catch (err) {
    // Optional section: a catalog outage must not cost the brief.
    log.warn(`Dev brief models skipped: ${(err as Error).message}`);
  }
  const raw = new Map<Section, BriefItem[]>([
    ["breaking", breakingItems(deps.breaking(), today, seen)],
    [
      "claude",
      recent
        .filter(
          (a) => CLAUDE_SOURCES.has(a.source) && !REMOVAL_TAGGED.test(a.tags),
        )
        .map((a) => fromArticle("claude", a)),
    ],
    ["changelogs", changelogItems(recent, today)],
    [
      "models",
      cards.map((card) => ({
        section: "models" as const,
        title: card.name,
        url: card.url,
        line: modelLine(card),
        source: "OpenRouter: New Models",
        strength: card.launchedAt ?? 0,
      })),
    ],
    ["community", communityItems(recent)],
    ["repos", await repoItems(deps.velocity(today).slice(0, 5), deps.readme)],
    [
      "tools",
      recent
        .filter((a) => TOOL_SOURCES.has(a.source))
        .map((a) => fromArticle("tools", a, a.engagement_score)),
    ],
  ]);
  const sections = new Map<Section, BriefItem[]>();
  for (const [section, items] of raw) {
    if (section === "models") {
      sections.set(section, items.slice(0, PER_SECTION));
      continue;
    }
    // Breaking did its own repeat check; the rest show once a week at most.
    const fresh = polish(
      section === "breaking" ? items : items.filter((i) => !seen.has(i.url)),
    );
    // Breaking stays in date order: the nearest removal is the most urgent.
    let sorted = section === "breaking" ? fresh : sortSection(fresh, ctx);
    if (section === "claude") {
      const sdk = (item: BriefItem) => (CLAUDE_SDKS.has(item.source) ? 1 : 0);
      sorted = [...sorted].sort((a, b) => sdk(a) - sdk(b));
    }
    sections.set(section, spread(section, sorted).slice(0, PER_SECTION));
  }
  await localizeSections(sections, deps.localize);
  const top = pickTop(sections);
  if (top.length === 0) throw new Error("Nothing new for the dev brief");

  const [y, m, d] = today.split("-");
  const title = `Radar dev ${d}/${m}/${y}`;
  const listed = [...sections.values()].flat();
  return {
    top,
    message: renderBriefMessage(title, top),
    article: {
      title,
      slug: `devbrief-${today}`,
      content: renderBriefPage(sections, cards),
      summary: `${top.length} destaques: ${top.map((item) => plain(item.title, 40)).join("; ")}.`,
      tags: [
        "claude",
        "changelogs",
        "modelos",
        "comunidade",
        "repos",
        "ferramentas",
        "radar-dev",
      ],
      date: today,
      sources: listed.map((item) => item.url),
      evidence: listed.map((item) => ({
        sourceUrl: item.url,
        sourceTitle: item.title,
        excerpt: item.line.slice(0, 400),
      })),
      editorialMetrics: {
        considered: recent.length,
        selected: listed.length,
        rejected: 0,
        buckets: Object.fromEntries(
          [...sections].map(([section, items]) => [section, items.length]),
        ),
        primarySources: listed.length,
      },
      reportPeriod: "devbrief",
    },
  };
}
