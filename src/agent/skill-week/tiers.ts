import type { Article } from "../../knowledge/store.js";
import { pushGrouped } from "../../utils/group.js";
import { isCommunitySignal } from "../curation.js";
import { executableUnits } from "./artifacts.js";
import type { ScoredItem } from "./scoring.js";
import { MIN_EXECUTABLE } from "./tutorial.js";

/**
 * No topic quota: the score decides depth and order. The reading budget is a
 * hard ceiling: cards past MAX_TRY become one-liners, and the lowest one-liners
 * are cut (and counted) until the edition fits.
 */
export const LEARN_MIN_SCORE = 7;
export const TRY_MIN_SCORE = 5;
export const KNOW_MIN_SCORE = 3;
export const READING_BUDGET_MINUTES = 12;
const MINUTES = { learn: 6, try: 0.75, know: 0.2 } as const;
export const MAX_TRY = 5;
const MAX_THERMOMETER_TOPICS = 5;
const MIN_TOPIC_POSTS = 2;

export interface ThermometerTopic {
  topic: string;
  count: number;
  example: Article;
}

export interface Tiers {
  learn: ScoredItem | null;
  try: ScoredItem[];
  know: ScoredItem[];
  thermometer: ThermometerTopic[];
  /** Items above the floor left out to keep the reading budget. */
  cut: number;
}

const TOPICS: Array<[string, RegExp]> = [
  [
    "Limites de uso e custo",
    /\b(limits?|quota|usage|rate.?limit|pricing|price|cost|billing|plan|tokens?)\b/i,
  ],
  [
    "Qualidade e regressões",
    /\b(regress\w*|worse|nerf\w*|dumb\w*|degrad\w*|lazy|quality)\b/i,
  ],
  ["Bugs e incidentes", /\b(outage|down|bug|broken|crash\w*|errors?)\b/i],
  [
    "Modelos locais e hardware",
    /\b(local|gguf|quant\w*|vram|gpu|llama\.cpp|ollama)\b/i,
  ],
  [
    "Segurança e privacidade",
    /\b(security|leak\w*|secrets?|privacy|inject\w*|malware)\b/i,
  ],
];

export function readingMinutes(
  tiers: Pick<Tiers, "learn" | "try" | "know">,
): number {
  return (
    (tiers.learn ? MINUTES.learn : 0) +
    tiers.try.length * MINUTES.try +
    tiers.know.length * MINUTES.know
  );
}

/** Debates enter only aggregated: a single complaint is never a topic. */
export function thermometerTopics(articles: Article[]): ThermometerTopic[] {
  const buckets = new Map<string, Article[]>();
  for (const article of articles.filter(isCommunitySignal)) {
    const topic = TOPICS.find(([, pattern]) => pattern.test(article.title));
    if (!topic) continue;
    pushGrouped(buckets, topic[0], article);
  }
  return [...buckets.entries()]
    .filter(([, posts]) => posts.length >= MIN_TOPIC_POSTS)
    .map(([topic, posts]) => ({
      topic,
      count: posts.length,
      example: posts.reduce((best, post) =>
        post.engagement_score > best.engagement_score ? post : best,
      ),
    }))
    .sort((left, right) => right.count - left.count)
    .slice(0, MAX_THERMOMETER_TOPICS);
}

function canTry(item: ScoredItem): boolean {
  return (
    item.score >= TRY_MIN_SCORE &&
    (item.executable || item.artifacts.length > 0)
  );
}

/**
 * Only first-party material may become the lesson: its code is what gets
 * anchored, so it needs as many runnable pieces as the gate demands.
 */
function canLearn(item: ScoredItem): boolean {
  return (
    item.layer === "teach" &&
    item.score >= LEARN_MIN_SCORE &&
    executableUnits(item.article.body || "") >= MIN_EXECUTABLE
  );
}

export function assignTiers(
  items: ScoredItem[],
  allArticles: Article[],
  budget = READING_BUDGET_MINUTES,
  /** Lesson candidates the gate already turned down this run. */
  rejected: ReadonlySet<string> = new Set(),
  withLesson = true,
): Tiers {
  const sorted = [...items].sort((left, right) => right.score - left.score);
  const learn = withLesson
    ? (sorted.find(
        (item) => canLearn(item) && !rejected.has(item.article.url),
      ) ?? null)
    : null;
  const rest = sorted.filter((item) => item !== learn);
  const tryItems = rest.filter(canTry);
  const know = rest
    .filter((item) => !tryItems.includes(item) && item.score >= KNOW_MIN_SCORE)
    .concat(tryItems.splice(MAX_TRY))
    .sort((left, right) => right.score - left.score);
  let cut = 0;
  // Lowest one-liners go first; with none left, the lowest card is demoted.
  while (readingMinutes({ learn, try: tryItems, know }) > budget) {
    if (know.length > 0) {
      know.pop();
      cut++;
    } else if (tryItems.length > 0) {
      know.push(tryItems.pop() as ScoredItem);
    } else break;
  }
  return {
    learn,
    try: tryItems,
    know,
    thermometer: thermometerTopics(allArticles),
    cut,
  };
}
