import axios from "axios";
import { config } from "../../config.js";
import { AGENT_KITS_SOURCE } from "../../crawler/agent-kits.js";
import { CLAUDE_NOTES_SOURCE } from "../../crawler/claude-notes.js";
import { FEED_BODY_MAX } from "../../crawler/feed-items.js";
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
import {
  GEMINI_CHANGELOG_SOURCE,
  OPENAI_CHANGELOG_SOURCE,
} from "../../crawler/vendor-changelogs.js";
import {
  type KitCategory,
  type KitSnapshot,
  kitStars,
} from "../../knowledge/kit-stars.js";
import { repoStars } from "../../knowledge/repo-stars.js";
import type { Article } from "../../knowledge/store.js";
import { db } from "../../knowledge/store.js";
import { ask } from "../../utils/ai.js";
import { addDays, localDayIso } from "../../utils/date.js";
import { HTTP_LIMITS } from "../../utils/http-limits.js";
import { log } from "../../utils/logger.js";
import { localizeItems } from "../dev-brief/localize.js";
import { briefedUrls } from "../dev-brief/novelty.js";
import { modelLine } from "../dev-brief/render.js";
import { fromArticle, spreadBy } from "../dev-brief/sections.js";
import type { GeneratedArticle } from "../types.js";
import { type RisingKit, risingKits } from "./kits.js";
import { type ReleaseChange, releaseWeek } from "./release-notes.js";
import {
  renderWeekMessage,
  renderWeekPage,
  SECTION_LABELS,
  type WeekGroup,
  type WeekItem,
  type WeekSection,
  type WeekSections,
  weekHighlights,
} from "./render.js";

export const WINDOW_DAYS = 7;
/** A repo already recommended stays out for four editions. */
const REPO_NOVELTY_DAYS = 28;
const LIMITS = { models: 8, apis: 6, harness: 3, topic: 4, kits: 4, tools: 5 };
const TRANSLATE_BATCH = 15;
const API_SOURCES = new Set([
  CLAUDE_NOTES_SOURCE,
  OPENAI_CHANGELOG_SOURCE,
  GEMINI_CHANGELOG_SOURCE,
]);
/** Trending covers all of GitHub; this edition is about AI. */
const AI_REPO =
  /\b(ai|agents?|agentic|llms?|gpt|claude|codex|copilot|gemini|mcp|models?|inference|rag|prompts?|skills?)\b/i;

export interface AiWeekDeps {
  articles: () => Article[];
  catalog: () => Promise<CatalogModel[]>;
  kits: (today: string) => KitSnapshot[];
  velocity: (today: string) => RepoVelocity[];
  readme: (repo: string) => Promise<string>;
  /** Repos recommended by recent editions. */
  seen: (today: string) => Set<string>;
  stack: string[];
  localize: (items: WeekItem[]) => Promise<WeekItem[]>;
}

const defaultDeps: AiWeekDeps = {
  articles: () => db.getArticlesSince(WINDOW_DAYS, 5000),
  catalog: fetchModelCatalog,
  kits: (today) => kitStars.since(addDays(today, -WINDOW_DAYS)),
  velocity: (today) =>
    rankVelocity(repoStars.since(addDays(today, -8)), today, 50),
  readme: async (repo) => {
    const { data } = await axios.get<string>(
      `https://raw.githubusercontent.com/${repo}/HEAD/README.md`,
      { ...HTTP_LIMITS, timeout: 10_000, responseType: "text" },
    );
    return typeof data === "string" ? data.slice(0, FEED_BODY_MAX) : "";
  },
  seen: (today) => briefedUrls(today, REPO_NOVELTY_DAYS, "aiweek"),
  stack: config.readerStack,
  localize: (items) => localizeItems(ask, items),
};

const count = (value: number) => value.toLocaleString("pt-BR");

function kitItem(kit: RisingKit): WeekItem {
  const span = kit.days === 1 ? "1 dia" : `${kit.days} dias`;
  return {
    title: kit.repo,
    url: kit.url,
    line: kit.description,
    source: AGENT_KITS_SOURCE,
    meta: `+${count(kit.gain)} estrelas em ${span}${kit.isNew ? " (novo)" : ""}`,
    keepTitle: true,
  };
}

function changeItem(change: ReleaseChange): WeekItem {
  return {
    title: change.product,
    url: change.url,
    line: change.text,
    source: change.source,
    keepTitle: true,
  };
}

function apiItems(articles: Article[], since: string): WeekItem[] {
  const notes = articles
    .filter(
      (a) =>
        API_SOURCES.has(a.source) &&
        // The note's own day: a first crawl brings two weeks of them at once.
        (a.url.match(/#(\d{4}-\d{2}-\d{2})-/)?.[1] ?? since) >= since,
    )
    .map((a) => fromArticle("changelogs", a))
    .sort((a, b) => b.strength - a.strength);
  return spreadBy(notes, (item) => item.source)
    .slice(0, LIMITS.apis)
    .map(({ title, url, line, source }) => ({ title, url, line, source }));
}

function modelItems(cards: ModelCard[]): WeekItem[] {
  return cards.map((card) => ({
    title: card.name,
    url: card.url,
    line: modelLine(card),
    source: "OpenRouter: New Models",
  }));
}

async function withCommand(
  item: WeekItem,
  readme: AiWeekDeps["readme"],
): Promise<WeekItem> {
  const text = await readme(item.title).catch(() => "");
  const command = installCommand(text);
  // "-r requirements.txt" only runs inside a clone the reader does not have.
  return { ...item, command: command?.includes(" -r ") ? null : command };
}

/** Small batches: one call for sixty items would overrun the output limit. */
async function translate(
  sections: WeekSections,
  localize: AiWeekDeps["localize"],
): Promise<void> {
  const groups = [...sections]
    .filter(([section]) => section !== "models")
    .flatMap(([, list]) => list);
  const items = groups.flatMap((group) => group.items);
  const done: WeekItem[] = [];
  for (let i = 0; i < items.length; i += TRANSLATE_BATCH) {
    const batch = items.slice(i, i + TRANSLATE_BATCH);
    const result = await localize(batch);
    batch.forEach((item, index) => {
      const next = result[index] ?? item;
      done.push(item.keepTitle ? { ...next, title: item.title } : next);
    });
  }
  let index = 0;
  for (const group of groups) {
    group.items = group.items.map(() => done[index++]);
  }
}

export interface AiWeek {
  article: GeneratedArticle;
  message: string;
}

export async function generateAiWeek(
  now = new Date(),
  deps: AiWeekDeps = defaultDeps,
): Promise<AiWeek> {
  const today = localDayIso(now);
  const since = addDays(today, -(WINDOW_DAYS - 1));
  const articles = deps.articles();
  const seen = deps.seen(today);
  let cards: ModelCard[] = [];
  try {
    cards = recentMajorModels(await deps.catalog(), now, WINDOW_DAYS)
      .slice(0, LIMITS.models)
      .map(modelCard);
  } catch (err) {
    // Optional section: a catalog outage must not cost the edition.
    log.warn(`AI week models skipped: ${(err as Error).message}`);
  }
  const { harnesses, topics } = releaseWeek(articles, deps.stack, LIMITS);
  const kits = risingKits(deps.kits(today), today, seen, LIMITS.kits);
  const inKits = new Set([...kits.values()].flat().map((kit) => kit.url));
  const tools = deps
    .velocity(today)
    .filter(
      (repo) =>
        repo.perDay > 0 &&
        !seen.has(repo.url) &&
        !inKits.has(repo.url) &&
        AI_REPO.test(`${repo.repo.replace(/[-_/]/g, " ")} ${repo.description}`),
    )
    .slice(0, LIMITS.tools);

  const topicGroups = async (topic: KitCategory): Promise<WeekGroup[]> => [
    {
      label: "Em alta no GitHub",
      unvetted: true,
      items: await Promise.all(
        (kits.get(topic) ?? []).map((kit) =>
          withCommand(kitItem(kit), deps.readme),
        ),
      ),
    },
    {
      label: "O que mudou nos harnesses",
      items: (topics.get(topic) ?? []).map(changeItem),
    },
  ];
  const sections: WeekSections = new Map<WeekSection, WeekGroup[]>([
    ["models", [{ label: "", items: modelItems(cards) }]],
    ["apis", [{ label: "", items: apiItems(articles, since) }]],
    [
      "harnesses",
      harnesses.map((week) => ({
        label: `${week.product} ${week.versions}`,
        url: week.url,
        items: week.changes.map(changeItem),
      })),
    ],
    ["skills", await topicGroups("skills")],
    ["plugins", await topicGroups("plugins")],
    ["hooks", await topicGroups("hooks")],
    ["prompts", await topicGroups("prompts")],
    [
      "tools",
      [
        {
          label: "",
          unvetted: true,
          items: await Promise.all(
            tools.map((repo) =>
              withCommand(
                {
                  title: repo.repo,
                  url: repo.url,
                  line: repo.description,
                  source: "GitHub Trending",
                  meta: `${count(repo.perDay)} estrelas por dia${repo.isNew ? " (novo)" : ""}`,
                  keepTitle: true,
                },
                deps.readme,
              ),
            ),
          ),
        },
      ],
    ],
  ]);
  const listed = () =>
    [...sections.values()].flat().flatMap((group) => group.items);
  if (listed().length === 0) {
    throw new Error(`Nothing for the AI week in the last ${WINDOW_DAYS} days`);
  }
  await translate(sections, deps.localize);
  return edition(today, since, sections, cards, listed(), articles.length);
}

function edition(
  today: string,
  since: string,
  sections: WeekSections,
  cards: ModelCard[],
  items: WeekItem[],
  considered: number,
): AiWeek {
  const [y, m, d] = today.split("-");
  const [, fromMonth, fromDay] = since.split("-");
  const title = `Semana de IA: ${fromDay}/${fromMonth} a ${d}/${m}/${y}`;
  const highlights = weekHighlights(sections)
    .map(({ section, item }) => `${SECTION_LABELS[section][1]}: ${item.title}`)
    .join("; ");
  // One release backs several lines; the evidence table takes each URL once.
  const cited = [...new Map(items.map((item) => [item.url, item])).values()];
  const buckets = [...sections].map(([section, groups]) => [
    section,
    groups.reduce((sum, group) => sum + group.items.length, 0),
  ]);
  return {
    message: renderWeekMessage(title, sections),
    article: {
      title,
      slug: `aiweek-${today}`,
      content: renderWeekPage(sections, cards),
      summary: `${items.length} novidades da semana. ${highlights}.`,
      tags: [
        "semana-ia",
        "modelos",
        "harness",
        "skills",
        "plugins",
        "hooks",
        "prompts",
      ],
      date: today,
      sources: cited.map((item) => item.url),
      evidence: cited.map((item) => ({
        sourceUrl: item.url,
        sourceTitle: item.title,
        excerpt: item.line.slice(0, 400),
      })),
      editorialMetrics: {
        considered,
        selected: items.length,
        rejected: 0,
        buckets: Object.fromEntries(buckets),
        primarySources: cited.length,
      },
      reportPeriod: "aiweek",
    },
  };
}
