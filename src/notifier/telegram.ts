import axios from "axios";
import { config } from "../config.js";
import type { ModelSignal } from "../crawler/model-launches.js";
import { escapeHtml } from "../utils/escape.js";
import { log } from "../utils/logger.js";
import type { InlineButton } from "./feedback.js";

const BASE = `https://api.telegram.org/bot${config.telegram.botToken}`;
const MAX_SOURCE_HOSTS = 6;
/** Telegram accepts 4096 visible characters; the slack covers the clip mark. */
const MAX_VISIBLE_CHARS = 4000;
const MAX_TITLE_CHARS = 300;

export interface TelegramDeliveryResult {
  delivered: boolean;
  error?: string;
  /** False when resending the same message can never work (400, 401, 403, 404). */
  retryable?: boolean;
  /** Wait asked by Telegram in a 429. */
  retryAfterSec?: number;
}

/** The button target, plus the page previewed as the card's header. */
export interface TelegramCardLink {
  url: string;
  label: string;
  previewUrl?: string;
}

export interface ArticleCardInput {
  kind: "article" | "report";
  title: string;
  summary: string;
  sources: string[];
}

interface TelegramErrorBody {
  description?: unknown;
  parameters?: { retry_after?: unknown };
}

const PERMANENT_STATUS = new Set([400, 401, 403, 404]);

function telegramFailure(
  err: unknown,
): Omit<TelegramDeliveryResult, "delivered"> & { error: string } {
  if (!axios.isAxiosError(err)) {
    return { error: err instanceof Error ? err.message : String(err) };
  }

  const status = err.response?.status;
  if (!status) return { error: `Telegram network error: ${err.message}` };

  const body = (err.response?.data ?? {}) as TelegramErrorBody;
  const description =
    typeof body.description === "string" ? body.description : err.message;
  const retryAfterSec = Number(body.parameters?.retry_after);
  return {
    error: `Telegram API ${status}: ${description}`,
    ...(PERMANENT_STATUS.has(status) && { retryable: false }),
    ...(retryAfterSec > 0 && { retryAfterSec }),
  };
}

/** The same message without markup, for when Telegram rejects our HTML. */
function plainText(html: string): string {
  return html
    .replace(/<a href="([^"]*)">([^<]*)<\/a>/g, "$2 ($1)")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

export async function sendMessage(
  text: string,
  link?: TelegramCardLink,
  extraRows: InlineButton[][] = [],
): Promise<TelegramDeliveryResult> {
  const post = (body: { text: string; parse_mode?: "HTML" }) =>
    axios.post(
      `${BASE}/sendMessage`,
      {
        chat_id: config.telegram.chatId,
        ...body,
        // Pinning the url matters: by default Telegram previews the first link
        // in the text, which is a source, not our own site.
        ...(link && {
          link_preview_options: {
            url: link.previewUrl ?? link.url,
            prefer_large_media: true,
            show_above_text: true,
          },
          reply_markup: {
            inline_keyboard: [
              [{ text: link.label, url: link.url }],
              ...extraRows,
            ],
          },
        }),
      },
      { timeout: 10000 },
    );
  try {
    try {
      await post({ text, parse_mode: "HTML" });
    } catch (err) {
      const { error } = telegramFailure(err);
      if (!/can't parse entities/i.test(error)) throw err;
      log.warn(`${error}; resending as plain text`);
      // Link targets become visible text here, so the limit applies again.
      await post({ text: plainText(text).slice(0, 4096) });
    }
    log.info("Telegram message sent");
    return { delivered: true };
  } catch (err) {
    const failure = telegramFailure(err);
    log.error(`Telegram failed: ${failure.error}`);
    return { delivered: false, ...failure };
  }
}

function hostOf(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.hostname.replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

/**
 * Pages serves a new article only after its build finishes, and Telegram caches
 * whatever it fetched first; the site root always answers with the brand card.
 */
export function siteRootOf(articleUrl: string): string {
  try {
    const { origin, pathname } = new URL(articleUrl);
    const repo = pathname.split("/").find(Boolean);
    return repo ? `${origin}/${repo}/` : `${origin}/`;
  } catch {
    return articleUrl;
  }
}

/** One link per host, so ten Reddit threads read as one signal, not a wall. */
function sourcesLine(sources: string[]): string {
  if (sources.length === 0) return "";
  const byHost = new Map<string, string>();
  for (const source of sources) {
    const host = hostOf(source);
    const key = host ?? source;
    if (!byHost.has(key)) {
      byHost.set(
        key,
        host
          ? `<a href="${escapeHtml(source)}">${escapeHtml(host)}</a>`
          : escapeHtml(source.slice(0, 60)),
      );
    }
  }
  const shown = [...byHost.values()].slice(0, MAX_SOURCE_HOSTS);
  const hidden = byHost.size - shown.length;
  const more = hidden > 0 ? ` · +${hidden}` : "";
  return `\n\n🔗 <b>Fontes</b> · ${sources.length}\n${shown.join(" · ")}${more}`;
}

/** Cuts raw text, before escaping, so no tag, entity or emoji is split. */
function clip(value: string, max: number): string {
  const text = value.trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, Math.max(0, max - 1));
  return `${cut.replace(/[\ud800-\udbff]$/, "").trimEnd()}…`;
}

export function buildArticleCard(input: ArticleCardInput): string {
  const badge =
    input.kind === "report" ? "📊 <b>Relatório</b>" : "🗞️ <b>Nova edição</b>";
  const head = `${badge} · Evo Agent\n\n<b>${escapeHtml(clip(input.title, MAX_TITLE_CHARS))}</b>`;
  const sources = sourcesLine(input.sources);
  // Links do not count toward the limit, only what the reader sees.
  const used = (head + sources).replace(/<[^>]+>/g, "").length;
  const summary = clip(input.summary, MAX_VISIBLE_CHARS - used);
  return summary
    ? `${head}\n\n<blockquote expandable>${escapeHtml(summary)}</blockquote>${sources}`
    : head + sources;
}

export async function notifyNewArticle(
  title: string,
  url: string,
  summary: string,
  sources: string[] = [],
): Promise<TelegramDeliveryResult> {
  const card = buildArticleCard({ kind: "article", title, summary, sources });
  return sendMessage(card, {
    url,
    label: "📖 Ler edição completa",
    previewUrl: siteRootOf(url),
  });
}

export async function notifyWeeklyReport(
  title: string,
  url: string,
  summary: string,
): Promise<TelegramDeliveryResult> {
  const card = buildArticleCard({
    kind: "report",
    title,
    summary,
    sources: [],
  });
  return sendMessage(card, {
    url,
    label: "📖 Ler relatório completo",
    previewUrl: siteRootOf(url),
  });
}

export async function notifyModelLaunch(
  launch: ModelSignal,
): Promise<TelegramDeliveryResult> {
  const launchedAt = launch.launchedAt
    ? `\n\n📅 Lançado em ${new Date(launch.launchedAt * 1000).toLocaleDateString("pt-BR", { timeZone: config.timezone })}`
    : "";
  const msg = `🚀 <b>Novo modelo</b> · Evo Agent\n\n<b>${escapeHtml(launch.title)}</b>\n\n<blockquote>${escapeHtml(launch.summary)}</blockquote>${launchedAt}`;
  return sendMessage(msg, { url: launch.url, label: "🔎 Ver modelo" });
}

/** Short daily brief: numbered items, one vote row per item. */
export async function notifyDevBrief(
  message: string,
  url: string,
  voteRows: InlineButton[][],
): Promise<TelegramDeliveryResult> {
  return sendMessage(
    message,
    { url, label: "📖 Ver radar completo", previewUrl: siteRootOf(url) },
    voteRows,
  );
}

/** Weekly AI digest: one line per section, the page has the rest. */
export async function notifyAiWeek(
  message: string,
  url: string,
): Promise<TelegramDeliveryResult> {
  return sendMessage(message, {
    url,
    label: "📖 Ler a semana completa",
    previewUrl: siteRootOf(url),
  });
}

export async function notifyDevAlert(
  kind: "claude" | "breaking",
  title: string,
  summary: string,
  url: string,
): Promise<TelegramDeliveryResult> {
  const badge =
    kind === "breaking"
      ? "⚠️ <b>Vai quebrar</b>"
      : "🟠 <b>Novidade do Claude</b>";
  const msg = `${badge} · Evo Agent\n\n<b>${escapeHtml(title)}</b>\n\n<blockquote>${escapeHtml(summary)}</blockquote>`;
  return sendMessage(msg, { url, label: "🔎 Ler nota oficial" });
}
