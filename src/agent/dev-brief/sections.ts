import {
  GEMINI_CHANGELOG_SOURCE,
  OPENAI_CHANGELOG_SOURCE,
} from "../../crawler/vendor-changelogs.js";
import type { Article } from "../../knowledge/store.js";
import { addDays } from "../../utils/date.js";
import type { BriefItem, Section } from "./rank.js";
import { clip } from "./render.js";

const NOTE_DAY = /#(\d{4}-\d{2}-\d{2})-[0-9a-f]{10}$/;
/** Notes that announce a removal belong to "O que vai quebrar" instead. */
export const REMOVAL_TAGGED = /"removal:/;
const REMOVAL_TAG = /"removal:(\d{4}-\d{2}-\d{2})"/;
const BREAKING_HORIZON_DAYS = 60;

/** The removal day when it falls inside the "O que vai quebrar" window. */
export function breakingDate(tags: string, today: string): string | null {
  const date = tags.match(REMOVAL_TAG)?.[1];
  const horizon = addDays(today, BREAKING_HORIZON_DAYS);
  return date && date >= today && date <= horizon ? date : null;
}

/** Newer first: the note's own day, else when it was crawled. */
function noteTime(article: Article): number {
  const match = article.url.match(NOTE_DAY);
  if (match) return Date.parse(match[1]);
  const crawled = Date.parse(`${article.crawled_at.replace(" ", "T")}Z`);
  return Number.isNaN(crawled) ? 0 : crawled;
}

/** "Claude API 2026-11-21: X" -> "X"; "OpenAI API 2026-12-06: X" -> "OpenAI: X". */
function briefTitle(title: string): string {
  return title
    .replace(/^Claude API \d{4}-\d{2}-\d{2}: /, "")
    .replace(/^(\S+) API \d{4}-\d{2}-\d{2}: /, "$1: ");
}

export function fromArticle(
  section: Section,
  article: Article,
  strength = noteTime(article),
): BriefItem {
  const command = article.body?.match(/```(?:bash|sh)?\n([^\n]{1,140})\n```/);
  return {
    section,
    title: briefTitle(article.title),
    url: article.url,
    line: clip(article.summary, 300),
    source: article.source,
    command: command?.[1] ?? null,
    strength,
  };
}

/**
 * Vendor changelogs other than Claude's, which has its own section. A label
 * names the vendor when the entry title is only a version ("rust-v0.50.0").
 */
const CHANGELOG_LABELS = new Map<string, string | null>([
  [OPENAI_CHANGELOG_SOURCE, null],
  [GEMINI_CHANGELOG_SOURCE, null],
  ["Cursor Changelog", "Cursor"],
  ["GitHub Changelog", "GitHub"],
  ["Codex CLI Releases", "Codex CLI"],
  ["Gemini CLI Releases", "Gemini CLI"],
  ["Copilot CLI Releases", "Copilot CLI"],
  ["Windsurf Changelog", "Windsurf"],
]);

/** A removal months away stays a changelog item until breaking picks it up. */
export function changelogItems(recent: Article[], today: string): BriefItem[] {
  return recent
    .filter(
      (a) => CHANGELOG_LABELS.has(a.source) && !breakingDate(a.tags, today),
    )
    .map((a) => {
      const item = fromArticle("changelogs", a);
      const label = CHANGELOG_LABELS.get(a.source);
      return label && !item.title.startsWith(label)
        ? { ...item, title: `${label}: ${item.title}` }
        : item;
    });
}

/** The forum a post came from, or null when the source is no community. */
export function communityPlace(source: string): string | null {
  if (source === "Hacker News") return "HN";
  if (source === "TabNews") return "TabNews";
  if (source.startsWith("Lobsters")) return "Lobsters";
  // Search feeds and SearXNG hits carry a query, not a community.
  if (/^Reddit (Search|\()/.test(source)) return null;
  const community =
    source.match(/^Reddit (?:Community|Post) Signals \(([^)]+)\)$/)?.[1] ??
    source.match(/^Reddit: (\S+)$/)?.[1];
  return community ? `r/${community}` : null;
}

/** Votes, comments and tabcoins rank a post; the forum prefixes its title. */
export function communityItems(recent: Article[]): BriefItem[] {
  return recent.flatMap((a) => {
    const place = communityPlace(a.source);
    if (!place) return [];
    const item = fromArticle("community", a, a.engagement_score);
    const title = item.title.replace(/^(Reddit|Discussao): /, "");
    return [{ ...item, title: `${place}: ${title}` }];
  });
}

/**
 * First item of each key, then the rest in order: one busy forum or vendor
 * cannot fill a whole section.
 */
export function spreadBy(
  items: BriefItem[],
  key: (item: BriefItem) => string,
): BriefItem[] {
  const seen = new Set<string>();
  const first: BriefItem[] = [];
  const rest: BriefItem[] = [];
  for (const item of items) {
    const k = key(item);
    (seen.has(k) ? rest : first).push(item);
    seen.add(k);
  }
  return [...first, ...rest];
}
