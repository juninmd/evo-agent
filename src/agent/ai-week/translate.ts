import { log } from "../../utils/logger.js";
import type { WeekItem, WeekSections } from "./render.js";

export type Localize = (items: WeekItem[]) => Promise<WeekItem[]>;

/** Small batches: one call for sixty items would overrun the output limit. */
const BATCH = 15;
/** One bad answer drops its whole batch, so the second try risks fewer items. */
const RETRY_BATCH = 5;
/** Model calls may take minutes each; past this, publish what there is. */
const RETRY_UNTIL_MS = 25 * 60_000;

/** Translates in place. An item the model fails twice keeps the source wording. */
export async function translate(
  sections: WeekSections,
  localize: Localize,
  clock: () => number = Date.now,
): Promise<void> {
  const started = clock();
  const groups = [...sections]
    .filter(([section]) => section !== "models")
    .flatMap(([, list]) => list);
  const items = groups.flatMap((group) => group.items);
  const done = new Map<number, WeekItem>();

  const run = async (pending: number[], size: number, until: number) => {
    for (let i = 0; i < pending.length; i += size) {
      if (clock() - started > until) return;
      const batch = pending.slice(i, i + size);
      const result = await localize(batch.map((index) => items[index]));
      batch.forEach((index, at) => {
        const item = items[index];
        const next = result[at];
        // localizeItems hands back the same object when it kept the source.
        if (!next || next === item) return;
        done.set(index, item.keepTitle ? { ...next, title: item.title } : next);
      });
    }
  };
  const missing = () => [...items.keys()].filter((index) => !done.has(index));

  await run(missing(), BATCH, Number.POSITIVE_INFINITY);
  await run(missing(), RETRY_BATCH, RETRY_UNTIL_MS);
  const kept = missing().length;
  if (kept > 0) {
    log.warn(`AI week: ${kept} of ${items.length} items kept the source text`);
  }
  let index = 0;
  for (const group of groups) {
    group.items = group.items.map((item) => done.get(index++) ?? item);
  }
}
