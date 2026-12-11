import { PRERELEASE } from "../skill-week/scoring.js";
import type { BriefItem } from "./rank.js";

/** Release feeds title an entry with the bare version; the brief names the product. */
const PRODUCT_LABELS = new Map<string, string>([
  ["Claude Code Releases", "Claude Code"],
  ["Anthropic Python SDK Releases", "SDK Python"],
  ["Anthropic TypeScript SDK Releases", "SDK TypeScript"],
  ["Claude Agent SDK Releases", "Claude Agent SDK"],
  ["Cursor Changelog", "Cursor"],
  ["GitHub Changelog", "GitHub"],
  ["Codex CLI Releases", "Codex CLI"],
  ["Gemini CLI Releases", "Gemini CLI"],
  ["Copilot CLI Releases", "Copilot CLI"],
  ["Windsurf Changelog", "Windsurf"],
]);
const HEADER = /^(?:What['’]s [Cc]hanged|New Features|Features)\s*/;
const FEED_FOOTER = /\s*The post .{1,240}? appeared first on [^.]{1,80}\.?\s*$/;
const HN_STATS =
  /\s*⬆\s*(\d+)\s*points?\s*💬\s*(\d+)\s*comments?(?:\s+by\s+\S+)?\s*$/;
/** Lines that say nothing a dev can act on: a package link, a cherry-pick, a bare "Comments". */
const EMPTY_RELEASE = [
  /^PyPI: \S+ pip install \S+$/,
  /\bcherry-pick\b/i,
  /^Full Changelog: \S+$/,
  /^Chores\b/,
];

/** "Cursor: Cursor 2.0" stays; "rust-v0.50.0" becomes "Codex CLI: rust-v0.50.0". */
export function withProduct(item: BriefItem): BriefItem {
  const label = PRODUCT_LABELS.get(item.source);
  if (!label || item.title.toLowerCase().includes(label.toLowerCase())) {
    return item;
  }
  return { ...item, title: `${label}: ${item.title}` };
}

/** Feed boilerplate out, vote counts in pt-BR, and no line that repeats the title. */
export function cleanLine(item: BriefItem): string {
  let line = item.line.replace(HEADER, "").replace(FEED_FOOTER, "").trim();
  const stats = line.match(HN_STATS);
  if (stats) {
    line = line.replace(HN_STATS, "").trim();
    const counts = `${stats[1]} pontos · ${stats[2]} comentários`;
    const title = item.title.replace(/^[^:]+: /, "");
    line = !line || line === title ? counts : `${line} · ${counts}`;
  }
  return line === "Comments" ? "" : line;
}

/** Pre-releases and patch-only releases cost a slot without teaching anything. */
export function isLowSignal(item: BriefItem): boolean {
  if (PRERELEASE.test(item.title)) return true;
  return EMPTY_RELEASE.some((pattern) => pattern.test(item.line));
}

export function polish(items: BriefItem[]): BriefItem[] {
  return items
    .filter((item) => !isLowSignal(item))
    .map((item) => withProduct({ ...item, line: cleanLine(item) }));
}
