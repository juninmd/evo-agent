import { extractJsonObject } from "@juninmd/digest-kit/core";
import { sanitizeForPrompt } from "../../utils/escape.js";
import { log } from "../../utils/logger.js";
import { UNTRUSTED_MATERIAL_RULE } from "../prompt-guards.js";
import type { Ask } from "../skill-week/tutorial.js";
import type { BriefItem, Section } from "./rank.js";

const MAX_TITLE = 100;
const MAX_LINE = 280;
const DEADLINE = /^Até \d{2}\/\d{2}\/\d{4}: /;
/** Model ids and API fields: "claude-opus-4-5", "billing_policy". */
const IDENTIFIER =
  /\b[a-z][a-z0-9.]*(?:_[a-z0-9.]+|-[a-z0-9.]*\d[a-z0-9.]*)+\b/gi;

export const LOCALIZE_SYSTEM_PROMPT = [
  "Você edita um boletim em pt-BR, com acentuação correta, para devs que usam IA.",
  `Para cada item numerado, escreva um título de até ${MAX_TITLE} caracteres que diga o que mudou`,
  "e comece pelo produto, e UMA frase com o que o dev precisa saber ou fazer.",
  "Copie nomes de produtos, modelos, comandos, flags e campos de API exatamente como no item.",
  "Use só fatos do item; sem URLs, sem markdown, sem crases, sem adjetivos vazios.",
  'Responda apenas JSON no formato {"1": {"titulo": "...", "frase": "..."}}.',
  UNTRUSTED_MATERIAL_RULE,
].join(" ");

function acceptable(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= 8 &&
    value.length <= max &&
    !/https?:|`|\[|\]|<|>/.test(value)
  );
}

/** Every identifier the model writes must exist in the item: no invented model ids. */
function anchored(text: string, source: string): boolean {
  const known = source.toLowerCase();
  return [...text.matchAll(IDENTIFIER)].every((match) =>
    known.includes(match[0].toLowerCase()),
  );
}

/**
 * pt-BR title and line per item, in one call. An item the model skips,
 * garbles or embellishes keeps the source wording: the brief always ships.
 */
export async function localizeItems<T extends { title: string; line: string }>(
  ask: Ask,
  items: T[],
): Promise<T[]> {
  if (items.length === 0) return items;
  const material = items
    .map(
      (item, index) =>
        `${index + 1}. ${sanitizeForPrompt(item.title.replace(DEADLINE, ""), 200)} — ${sanitizeForPrompt(item.line, 500)}`,
    )
    .join("\n");
  let parsed: Record<string, { titulo?: unknown; frase?: unknown }> = {};
  try {
    const json = extractJsonObject(
      await ask(material, LOCALIZE_SYSTEM_PROMPT, { maxOutputTokens: 6000 }),
    );
    const value: unknown = json ? JSON.parse(json) : null;
    if (value && typeof value === "object") parsed = value as typeof parsed;
  } catch (err) {
    log.warn(
      `Kept the source wording: ${err instanceof Error ? err.message : String(err)}`,
    );
    return items;
  }
  return items.map((item, index) => {
    const entry = parsed[String(index + 1)];
    const title = entry?.titulo;
    const line = entry?.frase;
    const source = `${item.title} ${item.line}`;
    if (
      !acceptable(title, MAX_TITLE) ||
      !acceptable(line, MAX_LINE) ||
      !anchored(`${title} ${line}`, source)
    ) {
      return item;
    }
    const deadline = item.title.match(DEADLINE)?.[0] ?? "";
    return { ...item, title: `${deadline}${title.trim()}`, line: line.trim() };
  });
}

/** One model call for every listed item; models keep their catalog names. */
export async function localizeSections(
  sections: Map<Section, BriefItem[]>,
  localize: (items: BriefItem[]) => Promise<BriefItem[]>,
): Promise<void> {
  const listed = [...sections]
    .filter(([section]) => section !== "models")
    .flatMap(([, items]) => items);
  const localized = await localize(listed);
  if (localized.length !== listed.length) return;
  let index = 0;
  for (const [section, items] of sections) {
    if (section === "models") continue;
    sections.set(
      section,
      items.map(() => localized[index++]),
    );
  }
}
