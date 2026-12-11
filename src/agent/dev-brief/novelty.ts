import { getDb } from "../../knowledge/store.js";
import { addDays } from "../../utils/date.js";

/** A reader sees an item once a week, not every morning it stays in the feeds. */
export const NOVELTY_DAYS = 6;
/** A removal already announced comes back when it is this close. */
export const REMINDER_DAYS = 14;

/** Source URLs listed by the briefs of the previous days; today's re-run is exempt. */
export function briefedUrls(today: string, days = NOVELTY_DAYS): Set<string> {
  const rows = getDb()
    .prepare(
      `SELECT DISTINCT e.source_url AS url
       FROM published_evidence e
       JOIN published_articles p ON p.url = e.article_url
       WHERE p.period = 'devbrief' AND p.date >= ? AND p.date < ?`,
    )
    .all(addDays(today, -days), today) as Array<{ url: string }>;
  return new Set(rows.map((row) => row.url));
}
