/** Markdown/HTML escaping for third-party titles and URLs that land in the generated post. */
export function markdownText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/[\\`*_{}[\]()#+!|]/g, (char) => `\\${char}`)
    .replace(/\r?\n/g, " ")
    .trim();
}

/** Only http(s) URLs become links; `)` is encoded so the title cannot close the target. */
export function safeMarkdownUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString().replaceAll(")", "%29");
  } catch {
    return null;
  }
}

export function markdownLink(title: string, url: string): string {
  const text = markdownText(title);
  const target = safeMarkdownUrl(url);
  return target ? `[${text}](${target})` : text;
}
