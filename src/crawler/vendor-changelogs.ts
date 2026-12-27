import axios from "axios";
import { HTTP_LIMITS } from "../utils/http-limits.js";
import {
  type ChangelogTarget,
  isoFromText,
  MONTHS,
  type ReleaseNote,
  saveReleaseNotes,
} from "./claude-notes.js";

export const OPENAI_CHANGELOG_SOURCE = "OpenAI API Changelog";
export const GEMINI_CHANGELOG_SOURCE = "Gemini API Release Notes";

/** "Dec" or "December" -> "december"; null when it is no month. */
function monthName(text: string): string | null {
  const prefix = text.slice(0, 3).toLowerCase();
  return MONTHS.find((month) => month.startsWith(prefix)) ?? null;
}

function pushNote(notes: ReleaseNote[], day: string | null, lines: string[]) {
  const text = lines.join(" ").replace(/\s+/g, " ").trim();
  if (!day || !text) return;
  const index = notes.filter((note) => note.day === day).length;
  notes.push({ day, index, text });
}

/**
 * `## December, 2026` sets the month, `### Dec 6` opens one entry; its first
 * line ("Feature · Model: x") is a label, the paragraphs below are the note.
 * Since Dec 2026 both sit one level deeper, below a "What's new" showcase.
 */
export function parseOpenAiChangelog(markdown: string): ReleaseNote[] {
  const notes: ReleaseNote[] = [];
  let month: { name: string; year: string } | null = null;
  let day: string | null = null;
  let lines: string[] = [];
  let labelSeen = false;
  const flush = () => {
    pushNote(notes, day, lines);
    day = null;
    lines = [];
    labelSeen = false;
  };
  for (const line of markdown.split("\n")) {
    const monthHeading = line.match(/^#{2,3}\s+([A-Za-z]+),?\s+(\d{4})\s*$/);
    if (monthHeading) {
      flush();
      const name = monthName(monthHeading[1]);
      month = name ? { name, year: monthHeading[2] } : null;
      continue;
    }
    const dayHeading = line.match(/^#{3,4}\s+([A-Za-z]+)\s+(\d{1,2})\s*$/);
    if (dayHeading) {
      flush();
      const name = monthName(dayHeading[1]);
      day =
        month && name === month.name
          ? isoFromText(name, dayHeading[2], month.year)
          : null;
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      flush();
      continue;
    }
    if (!day || !line.trim()) continue;
    if (!labelSeen) {
      labelSeen = true;
      continue;
    }
    lines.push(line.trim());
  }
  flush();
  return notes;
}

/**
 * `## December 8, 2026  {% id=… %}` opens a day; each top-level `*` bullet is
 * one note, nested bullets and blank lines inside it included.
 */
export function parseGeminiChangelog(markdown: string): ReleaseNote[] {
  const notes: ReleaseNote[] = [];
  let day: string | null = null;
  let lines: string[] | null = null;
  const flush = () => {
    if (lines) pushNote(notes, day, lines);
    lines = null;
  };
  for (const line of markdown.split("\n")) {
    const heading = line.match(/^##\s+([A-Za-z]+) (\d{1,2}), (\d{4})\b/);
    if (heading) {
      flush();
      day = isoFromText(heading[1], heading[2], heading[3]);
      continue;
    }
    if (/^#{1,6}\s/.test(line)) {
      flush();
      day = null;
      continue;
    }
    const bullet = line.match(/^\*\s+(.*)$/);
    if (bullet) {
      flush();
      lines = [bullet[1]];
    } else if (lines && /^\s+\S/.test(line)) {
      lines.push(line.trim().replace(/^\*\s+/, ""));
    } else if (line.trim()) {
      // An unindented paragraph ends the bullet list of that day.
      flush();
    }
  }
  flush();
  return notes;
}

export interface VendorChangelog extends ChangelogTarget {
  /** Markdown twin of pageUrl: no HTML scraping. */
  markdownUrl: string;
  parse: (markdown: string) => ReleaseNote[];
}

export const VENDOR_CHANGELOGS: VendorChangelog[] = [
  {
    source: OPENAI_CHANGELOG_SOURCE,
    pageUrl: "https://developers.openai.com/api/docs/changelog",
    markdownUrl: "https://developers.openai.com/api/docs/changelog.md",
    label: "OpenAI API",
    tags: ["openai", "changelog"],
    parse: parseOpenAiChangelog,
  },
  {
    source: GEMINI_CHANGELOG_SOURCE,
    pageUrl: "https://aistudio.google.com/docs/changelog",
    markdownUrl: "https://aistudio.google.com/docs/changelog.md",
    label: "Gemini API",
    tags: ["gemini", "google", "changelog"],
    parse: parseGeminiChangelog,
  },
];

async function fetchMarkdown(url: string): Promise<string> {
  const { data } = await axios.get<string>(url, {
    ...HTTP_LIMITS,
    timeout: 20_000,
    responseType: "text",
  });
  return typeof data === "string" ? data : "";
}

export async function crawlVendorChangelog(
  changelog: VendorChangelog,
  now = new Date(),
  fetch: (url: string) => Promise<string> = fetchMarkdown,
): Promise<number> {
  const notes = changelog.parse(await fetch(changelog.markdownUrl));
  return saveReleaseNotes(notes, changelog, now);
}
