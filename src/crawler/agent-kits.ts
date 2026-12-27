import axios from "axios";
import { type KitCategory, kitStars } from "../knowledge/kit-stars.js";
import { addDays, localDayIso } from "../utils/date.js";
import { HTTP_LIMITS } from "../utils/http-limits.js";
import { log } from "../utils/logger.js";
import { summarizeSourceContent } from "./feed-items.js";

export const AGENT_KITS_SOURCE = "GitHub Agent Kits";
const SEARCH_URL = "https://api.github.com/search/repositories";
const PER_PAGE = 50;
const ACTIVE_DAYS = 7;
export const NEW_KIT_DAYS = 30;
// No leading dot: "../x" would walk out of the github.com path.
const FULL_NAME = /^[\w-][\w.-]*\/[\w-][\w.-]*$/;
/** Topics are self-assigned; an app that never mentions agents is a lure. */
const RELEVANT =
  /\b(claude|codex|cursor|copilot|gemini|opencode|agents?|agentic|llms?|gpt|ai|mcp|skills?|hooks?|prompts?|prompting)\b/i;

/** Jailbreak packs share these topics and are not something to recommend. */
const UNWANTED =
  /jail ?break|pojia|破甲|refusal|uncensor|nsfw|bypass|\bcrack(?:ed)?\b/i;
/** Han, kana or hangul past a fifth of the text: most readers cannot use it. */
const CJK =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu;
const MIN_NEW_STARS = 20;
/**
 * Star farms push lookalike repos ("claude-code-hooks" for Windows) to 400
 * stars in two days with no fork at all; projects people use get forked.
 */
const MIN_FORK_RATIO = 0.02;

/** One GitHub topic per section of the weekly edition. */
export const KIT_TOPICS: Record<KitCategory, string> = {
  skills: "agent-skills",
  plugins: "claude-code-plugin",
  hooks: "claude-code-hooks",
  prompts: "prompt-engineering",
};

export interface KitRepo {
  full_name?: string;
  description?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  created_at?: string;
  archived?: boolean;
  fork?: boolean;
  license?: { spdx_id?: string } | null;
}

/** Established repos still active, plus the ones born this month. */
export function kitQueries(topic: string, today: string): string[] {
  return [
    `topic:${topic} pushed:>=${addDays(today, -ACTIVE_DAYS)}`,
    `topic:${topic} created:>=${addDays(today, -NEW_KIT_DAYS)}`,
  ];
}

/** New repos carry the abuse, so they also need a real license and traction. */
function isCredibleNewcomer(repo: KitRepo): boolean {
  const license = repo.license?.spdx_id;
  return (
    !!license &&
    license !== "NOASSERTION" &&
    (repo.stargazers_count ?? 0) >= MIN_NEW_STARS
  );
}

/** Active, about agents and with signs of real use beyond the star count. */
export function isUsableKit(repo: KitRepo, today: string): boolean {
  const stars = repo.stargazers_count ?? 0;
  const created = (repo.created_at ?? "").slice(0, 10);
  const text = `${(repo.full_name ?? "").replace(/[-_/]/g, " ")} ${repo.description ?? ""}`;
  return (
    FULL_NAME.test(repo.full_name ?? "") &&
    /^\d{4}-\d{2}-\d{2}$/.test(created) &&
    !repo.archived &&
    !repo.fork &&
    (repo.forks_count ?? 0) >= Math.max(1, Math.ceil(stars * MIN_FORK_RATIO)) &&
    (created < addDays(today, -NEW_KIT_DAYS) || isCredibleNewcomer(repo)) &&
    RELEVANT.test(text) &&
    !UNWANTED.test(text) &&
    (text.match(CJK)?.length ?? 0) <= text.length / 5
  );
}

export interface AgentKitsDeps {
  search: (query: string) => Promise<KitRepo[]>;
}

const defaultDeps: AgentKitsDeps = {
  // Unauthenticated like the skills crawler: the publishing token stays scoped
  // to Pages, and 8 searches once a day fit the public 10/min limit.
  search: async (query) => {
    const { data } = await axios.get<{ items?: KitRepo[] }>(SEARCH_URL, {
      ...HTTP_LIMITS,
      timeout: 15_000,
      params: { q: query, sort: "stars", order: "desc", per_page: PER_PAGE },
      headers: { Accept: "application/vnd.github+json" },
    });
    return Array.isArray(data?.items) ? data.items : [];
  },
};

/**
 * One star snapshot per repo per day; the weekly edition ranks by the gain
 * between snapshots. A category that fails is retried by the next hourly crawl.
 */
export async function crawlAgentKits(
  now = new Date(),
  deps: AgentKitsDeps = defaultDeps,
): Promise<number> {
  const today = localDayIso(now);
  let saved = 0;
  const failures: string[] = [];
  for (const [category, topic] of Object.entries(KIT_TOPICS) as Array<
    [KitCategory, string]
  >) {
    if (kitStars.hasDay(category, today)) continue;
    try {
      const repos = new Map<string, KitRepo>();
      // Both queries before any write: half a category must not count as done.
      for (const query of kitQueries(topic, today)) {
        for (const repo of (await deps.search(query)).filter((found) =>
          isUsableKit(found, today),
        )) {
          repos.set(repo.full_name as string, repo);
        }
      }
      for (const [name, repo] of repos) {
        kitStars.record({
          category,
          repo: name,
          day: today,
          stars: repo.stargazers_count as number,
          description: summarizeSourceContent(repo.description ?? "", 400),
          createdAt: repo.created_at as string,
        });
        saved++;
      }
    } catch (err) {
      failures.push(`${category}: ${(err as Error).message}`);
    }
  }
  if (failures.length > 0) {
    log.warn(`${AGENT_KITS_SOURCE} incomplete: ${failures.join("; ")}`);
    if (failures.length === Object.keys(KIT_TOPICS).length) {
      throw new Error("every topic search failed");
    }
  }
  if (saved > 0) log.info(`Crawled ${AGENT_KITS_SOURCE}, ${saved} snapshots`);
  return saved;
}
