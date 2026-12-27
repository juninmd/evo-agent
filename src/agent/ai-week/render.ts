import type { ModelCard } from "../../crawler/model-launches.js";
import { escapeHtml } from "../../utils/escape.js";
import { clip, renderModelTable, restAfterTitle } from "../dev-brief/render.js";
import { link } from "../skill-week/render.js";

export type WeekSection =
  | "models"
  | "apis"
  | "harnesses"
  | "skills"
  | "plugins"
  | "hooks"
  | "prompts"
  | "tools";

export interface WeekItem {
  title: string;
  url: string;
  line: string;
  source: string;
  /** Measured facts printed as they are, never sent to the translator. */
  meta?: string;
  command?: string | null;
  /** Product or repo names stay as written; only the line is translated. */
  keepTitle?: boolean;
}

/** Items under one product or label; an empty label prints a plain list. */
export interface WeekGroup {
  label: string;
  url?: string;
  /** Third-party repos, which run code on the reader's machine. */
  unvetted?: boolean;
  items: WeekItem[];
}

export type WeekSections = Map<WeekSection, WeekGroup[]>;

export const SECTION_LABELS: Record<WeekSection, [string, string]> = {
  models: ["🧠", "Modelos novos"],
  apis: ["🔌", "Novidades nas APIs"],
  harnesses: ["🤖", "Agent harnesses"],
  skills: ["🎓", "Skills"],
  plugins: ["🧩", "Plugins"],
  hooks: ["🪝", "Hooks"],
  prompts: ["✍️", "Prompts e contexto"],
  tools: ["🛠️", "Ferramentas em alta"],
};
export const UNVETTED_KITS =
  "_Repositórios da comunidade, escolhidos por estrelas ganhas e não auditados: leia o código antes de instalar._";

function renderItem(item: WeekItem): string {
  const rest = clip(
    restAfterTitle({ title: item.title, line: item.line }),
    280,
  );
  const text = [item.meta, rest].filter(Boolean).join(" · ");
  return [
    `- **${link(clip(item.title, 110), item.url)}**${text ? `: ${text}` : ""}`,
    item.command ? `\n\`\`\`bash\n${item.command}\n\`\`\`` : "",
  ].join("");
}

/** A harness line needs no title: the group heading already names the product. */
function renderChange(item: WeekItem): string {
  return `- ${clip(item.line, 280)} (${link("nota", item.url)})`;
}

function renderGroup(section: WeekSection, group: WeekGroup): string {
  const heading = group.label
    ? `### ${group.url ? link(clip(group.label, 90), group.url) : group.label}`
    : "";
  const render = section === "harnesses" ? renderChange : renderItem;
  return [
    heading,
    group.unvetted ? UNVETTED_KITS : "",
    group.items.map(render).join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Launch order says nothing about importance, so the summary names them all. */
function modelsHighlight(items: WeekItem[]): WeekItem {
  if (items.length === 1) return items[0];
  return {
    ...items[0],
    title: `${items.length} lançamentos`,
    line: items.map((item) => item.title).join(", "),
  };
}

/** First item of each section: the week for who reads only the top. */
export function weekHighlights(
  sections: WeekSections,
): Array<{ section: WeekSection; item: WeekItem }> {
  return [...sections].flatMap(([section, groups]) => {
    const items = groups.find((group) => group.items.length > 0)?.items;
    if (!items) return [];
    const item = section === "models" ? modelsHighlight(items) : items[0];
    return [{ section, item }];
  });
}

function highlightText(item: WeekItem, max: number): string {
  const rest = restAfterTitle({ title: item.title, line: item.line });
  return clip([item.meta, rest].filter(Boolean).join(" · "), max);
}

export function renderWeekPage(
  sections: WeekSections,
  cards: ModelCard[],
): string {
  const top = weekHighlights(sections).map(({ section, item }) => {
    const [icon, label] = SECTION_LABELS[section];
    return `- ${icon} **${label}**: ${link(clip(item.title, 90), item.url)}. ${highlightText(item, 160)}`;
  });
  const parts = ["## A semana em um minuto", top.join("\n")];
  for (const [section, groups] of sections) {
    const filled = groups.filter((group) => group.items.length > 0);
    if (filled.length === 0) continue;
    parts.push(`## ${SECTION_LABELS[section][1]}`);
    if (section === "models") parts.push(renderModelTable(cards));
    else parts.push(...filled.map((group) => renderGroup(section, group)));
  }
  return parts.join("\n\n");
}

/** Telegram HTML: one line per section, well under the 4096-character limit. */
export function renderWeekMessage(
  title: string,
  sections: WeekSections,
): string {
  const lines = weekHighlights(sections).map(({ section, item }) => {
    const [icon, label] = SECTION_LABELS[section];
    const text = highlightText(item, 150);
    return `${icon} <b>${escapeHtml(label)}</b>\n<a href="${escapeHtml(item.url)}">${escapeHtml(clip(item.title, 80))}</a>${text ? `: ${escapeHtml(text)}` : ""}`;
  });
  return `🗓️ <b>${escapeHtml(title)}</b> · Evo Agent\n\n${lines.join("\n\n")}`;
}
