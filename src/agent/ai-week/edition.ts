import type { ModelCard } from "../../crawler/model-launches.js";
import type { GeneratedArticle } from "../types.js";
import {
  renderWeekMessage,
  renderWeekPage,
  SECTION_LABELS,
  type WeekItem,
  type WeekSections,
  weekHighlights,
} from "./render.js";

export interface AiWeek {
  article: GeneratedArticle;
  message: string;
}

/** Page, card and evidence from the chosen items. */
export function edition(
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
