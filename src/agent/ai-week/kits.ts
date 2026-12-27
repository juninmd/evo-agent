import { NEW_KIT_DAYS } from "../../crawler/agent-kits.js";
import type { KitCategory, KitSnapshot } from "../../knowledge/kit-stars.js";
import { pushGrouped } from "../../utils/group.js";

export interface RisingKit {
  category: KitCategory;
  repo: string;
  url: string;
  description: string;
  stars: number;
  gain: number;
  /** Days the gain was measured over. */
  days: number;
  isNew: boolean;
}

/** A repo tagged with several topics shows once, in its most specific section. */
const SPECIFICITY: KitCategory[] = ["hooks", "plugins", "prompts", "skills"];

function dayDiff(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

function measure(rows: KitSnapshot[], today: string): RisingKit | null {
  const sorted = [...rows].sort((a, b) => a.day.localeCompare(b.day));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  // Out of today's and yesterday's search: no longer active or renamed.
  if (dayDiff(last.day, today) > 1) return null;
  const age = Math.max(1, dayDiff(last.createdAt.slice(0, 10), last.day));
  const isNew = age <= NEW_KIT_DAYS;
  let days = dayDiff(first.day, last.day);
  let gain = last.stars - first.stars;
  if (days === 0) {
    // One reading only: a new repo earned every star since birth; for a
    // veteran the weekly gain is unknown, and total stars are not news.
    if (!isNew) return null;
    days = age;
    gain = last.stars;
  }
  if (gain <= 0) return null;
  return {
    category: last.category,
    repo: last.repo,
    url: `https://github.com/${last.repo}`,
    description: last.description,
    stars: last.stars,
    gain,
    days,
    isNew,
  };
}

/** Ranks by stars gained per day, so a veteran's total never decides. */
export function risingKits(
  snapshots: KitSnapshot[],
  today: string,
  seen: ReadonlySet<string>,
  perCategory: number,
): Map<KitCategory, RisingKit[]> {
  const byKit = new Map<string, KitSnapshot[]>();
  for (const row of snapshots) {
    pushGrouped(byKit, `${row.category} ${row.repo}`, row);
  }
  const ranked = [...byKit.values()]
    .map((rows) => measure(rows, today))
    .filter((kit): kit is RisingKit => kit !== null && !seen.has(kit.url))
    .sort((a, b) => b.gain / b.days - a.gain / a.days || b.stars - a.stars);
  const used = new Set<string>();
  const result = new Map<KitCategory, RisingKit[]>();
  for (const category of SPECIFICITY) {
    const picked = ranked
      .filter((kit) => kit.category === category && !used.has(kit.repo))
      .slice(0, perCategory);
    for (const kit of picked) used.add(kit.repo);
    result.set(category, picked);
  }
  return result;
}
