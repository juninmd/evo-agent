import { summarizeSourceContent } from "../../crawler/feed-items.js";
import type { KitCategory } from "../../knowledge/kit-stars.js";
import type { Article } from "../../knowledge/store.js";
import { pushGrouped } from "../../utils/group.js";
import { stackScore } from "../dev-brief/rank.js";
import { spreadBy } from "../dev-brief/sections.js";
import { topicOverlap } from "../skill-week/scoring.js";

/** Coding agents whose release notes feed the weekly harness section. */
export const HARNESS_SOURCES = new Map<string, string>([
  ["Claude Code Releases", "Claude Code"],
  ["Codex CLI Releases", "Codex CLI"],
  ["Gemini CLI Releases", "Gemini CLI"],
  ["Copilot CLI Releases", "Copilot CLI"],
  ["OpenCode Releases", "OpenCode"],
  ["Cline Releases", "Cline"],
  ["Cursor Changelog", "Cursor"],
  ["Windsurf Changelog", "Windsurf"],
  ["Claude Agent SDK Releases", "Claude Agent SDK"],
  ["OpenAI Agents SDK Releases", "OpenAI Agents SDK"],
]);

export interface ReleaseChange {
  product: string;
  source: string;
  url: string;
  text: string;
  score: number;
  topic: KitCategory | null;
}

export interface HarnessWeek {
  product: string;
  /** "v2.1.349 → v2.1.358", or the count when tags are not comparable. */
  versions: string;
  url: string;
  changes: ReleaseChange[];
}

const HEADING = /^(?:#{1,6}\s+|\*\*)([^*#\n]{2,60}?):?(?:\*\*)?\s*$/;
const BULLET = /^\s{0,3}[-*]\s+(.+)$/;
const PR_LINK = String.raw`\[?#\d+\]?(?:\([^)\s]*\))?`;
const PR_REFS = new RegExp(
  String.raw`\(\s*${PR_LINK}(?:,\s*${PR_LINK})*\s*\)`,
  "g",
);
const COMMIT_REF = /\s*\(\[?[0-9a-f]{7,40}\]?(?:\([^)\s]*\))?\)/g;
const CREDIT = /\s+by \[?@.*$/;
/** Work a reader cannot act on. */
const NOISE =
  /^(?:fix|chore|refactor|docs|test|ci|build|style|perf|revert)(?:\([^)]*\))?!?:|^(?:fixed|fixes|bug fixes)\b|\bcherry-pick\b/i;
const FIX_HEADING =
  /\b(?:fix(?:ed|es)?|bug ?fix(?:es)?|chores?|contributors?|documentation|dependencies)\b/i;
const TOP_HEADING = /\b(?:highlights?|breaking)\b/i;
const NEW_HEADING = /\b(?:added|new|features?)\b/i;
const NEW_TEXT = /^(?:added|adds?|new|introduc\w+|feat(?:\([^)]*\))?!?:)/i;
const BREAKING_TEXT =
  /\b(?:breaking|deprecat\w+|removed|no longer|now the default|generally available)\b/i;
const MIN_TEXT = 25;
/** Word overlap above which two lines tell the same change. */
const SAME_NOTE = 0.5;
/** A topic named past this point is a detail of another change. */
const TOPIC_LEAD = 140;

// Not after a slash: "/api/skill" is an endpoint, not a skill.
const TOPICS: Array<[KitCategory, RegExp]> = [
  ["hooks", /(?<![/\w])hooks?\b/i],
  ["plugins", /(?<![/\w])(?:plugins?|marketplaces?)\b/i],
  ["skills", /(?<![/\w])skills?\b/i],
  [
    "prompts",
    /\bsystem prompts?\b|\bprompt cach\w+|\bCLAUDE\.md\b|\bAGENTS\.md\b/i,
  ],
];

function cleanChange(raw: string): string {
  const text = raw
    .replace(PR_REFS, "")
    .replace(COMMIT_REF, "")
    .replace(CREDIT, "")
    .replace(/^feat(?:\([^)]*\))?!?:\s*/i, "")
    .replace(/\\([_*[\]<>])/g, "$1");
  // Dropping code ticks leaves "( x )" and "x ," behind.
  return summarizeSourceContent(text, 300)
    .replace(/\(\s+/g, "(")
    .replace(/\s+([),:;.])(?=[\s),]|$)/g, "$1")
    .trim();
}

function topicOf(text: string): KitCategory | null {
  const lead = text.slice(0, TOPIC_LEAD);
  return TOPICS.find(([, pattern]) => pattern.test(lead))?.[0] ?? null;
}

/** Changes worth reading in one release body; fixes and chores are dropped. */
export function releaseChanges(
  article: Article,
  product: string,
  stack: string[],
): ReleaseChange[] {
  const changes: ReleaseChange[] = [];
  let heading = "";
  let inFence = false;
  for (const line of (article.body ?? "").split("\n")) {
    if (/^\s*```/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const title = line.trim().match(HEADING);
    if (title) {
      heading = title[1];
      continue;
    }
    const raw = line.match(BULLET)?.[1];
    if (!raw || FIX_HEADING.test(heading) || NOISE.test(raw)) continue;
    const text = cleanChange(raw);
    if (text.length < MIN_TEXT) continue;
    let score = 1;
    if (TOP_HEADING.test(heading)) score += 3;
    else if (NEW_HEADING.test(heading) || NEW_TEXT.test(raw)) score += 2;
    if (BREAKING_TEXT.test(text)) score += 2;
    changes.push({
      product,
      source: article.source,
      url: article.url,
      text,
      score: score + stackScore(text, stack),
      topic: topicOf(text),
    });
  }
  return changes;
}

interface Version {
  prefix: string;
  text: string;
  parts: number[];
}

/** "Windsurf 3.18.2", "v2.1.358" and "1.0.130-12"; null for any other title. */
function parseVersion(title: string): Version | null {
  const match = title.match(/^(.*?\s)?(v?(\d+(?:\.\d+)+)(?:-(\d+))?)$/i);
  if (!match) return null;
  return {
    prefix: (match[1] ?? "").trim().toLowerCase(),
    text: match[2],
    parts: [...match[3].split("."), match[4] ?? "0"].map(Number),
  };
}

function compareVersions(a: number[], b: number[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Newest first, with the span; a CLI and an app of one product do not compare. */
function orderReleases(releases: Article[]): {
  sorted: Article[];
  versions: string;
} {
  const rows = releases.flatMap((release) => {
    const version = parseVersion(release.title);
    return version ? [{ release, version }] : [];
  });
  const comparable =
    rows.length === releases.length &&
    new Set(rows.map((row) => row.version.prefix)).size === 1;
  if (!comparable) {
    return {
      sorted: releases,
      versions:
        releases.length === 1
          ? releases[0].title
          : `${releases.length} versões`,
    };
  }
  rows.sort((a, b) => compareVersions(b.version.parts, a.version.parts));
  const newest = rows[0].version.text;
  const oldest = rows[rows.length - 1].version.text;
  return {
    sorted: rows.map((row) => row.release),
    versions: newest === oldest ? newest : `${oldest} → ${newest}`,
  };
}

/** The same note ships in the CLI, the app and the SDK of one product. */
function dedupe(changes: ReleaseChange[]): ReleaseChange[] {
  const kept: ReleaseChange[] = [];
  for (const change of changes) {
    if (!kept.some((k) => topicOverlap(k.text, change.text) >= SAME_NOTE)) {
      kept.push(change);
    }
  }
  return kept;
}

export interface ReleaseWeek {
  harnesses: HarnessWeek[];
  topics: Map<KitCategory, ReleaseChange[]>;
}

/**
 * One entry per product instead of one per version: ten patch releases read as
 * a week of changes. Lines about skills, plugins, hooks or prompts move to
 * those sections, so nothing prints twice.
 */
export function releaseWeek(
  articles: Article[],
  stack: string[],
  limits: { harness: number; topic: number },
): ReleaseWeek {
  const byProduct = new Map<string, Article[]>();
  for (const article of articles) {
    const product = HARNESS_SOURCES.get(article.source);
    if (product) pushGrouped(byProduct, product, article);
  }
  const harnesses: HarnessWeek[] = [];
  const topical: ReleaseChange[] = [];
  for (const [product, releases] of byProduct) {
    const { sorted, versions } = orderReleases(releases);
    const changes = dedupe(
      sorted
        .flatMap((release) => releaseChanges(release, product, stack))
        .sort((a, b) => b.score - a.score),
    );
    topical.push(...changes.filter((change) => change.topic));
    const own = changes.filter((change) => !change.topic);
    if (own.length === 0) continue;
    harnesses.push({
      product,
      versions,
      url: sorted[0].url,
      changes: own.slice(0, limits.harness),
    });
  }
  const order = [...HARNESS_SOURCES.values()];
  harnesses.sort((a, b) => order.indexOf(a.product) - order.indexOf(b.product));
  const topics = new Map<KitCategory, ReleaseChange[]>();
  for (const [topic] of TOPICS) {
    const lines = topical
      .filter((change) => change.topic === topic)
      .sort((a, b) => b.score - a.score);
    topics.set(
      topic,
      spreadBy(lines, (change) => change.product).slice(0, limits.topic),
    );
  }
  return { harnesses, topics };
}
