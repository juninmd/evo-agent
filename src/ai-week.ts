import { generateAiWeek } from "./agent/ai-week/index.js";
import { db } from "./knowledge/store.js";
import { processNotification } from "./notifier/outbox.js";
import { notifyAiWeek } from "./notifier/telegram.js";
import { publishWeeklyReport } from "./publisher/github.js";
import { log } from "./utils/logger.js";

/** AI_WEEK: publish the weekly digest, then one Telegram card with its highlights. */
export async function aiWeekCycle() {
  log.info("=== AI week cycle start ===");
  const { article, message } = await generateAiWeek();
  const url = await publishWeeklyReport(article, "aiweek");
  const delivery = await processNotification(
    db,
    () => notifyAiWeek(message, url),
    {
      url,
      title: article.title,
      summary: article.summary,
      kind: "report",
      notification_attempts: 0,
    },
  );
  db.recordMetric("aiweek.selected_sources", article.sources.length);
  db.setState("last_aiweek_at", new Date().toISOString());
  log.info(`=== AI week published: ${url} ===`);
  return {
    url,
    notified: delivery === "delivered",
    selectedSources: article.sources.length,
  };
}
