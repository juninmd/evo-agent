import { describe, expect, it } from "vitest";
import type {
  WeekGroup,
  WeekItem,
  WeekSection,
  WeekSections,
} from "../agent/ai-week/render.js";
import { type Localize, translate } from "../agent/ai-week/translate.js";

const item = (line: string): WeekItem => ({
  title: "acme/skill",
  url: `https://github.com/acme/${line}`,
  line,
  source: "GitHub",
  keepTitle: true,
});
const sectionsOf = (total: number): WeekSections =>
  new Map<WeekSection, WeekGroup[]>([
    ["models", [{ label: "", items: [item("table")] }]],
    [
      "skills",
      [
        {
          label: "",
          items: Array.from({ length: total }, (_, i) => item(`line ${i}`)),
        },
      ],
    ],
  ]);
const lines = (sections: WeekSections) =>
  sections.get("skills")?.[0].items.map((entry) => entry.line);
const toPortuguese = (items: WeekItem[]) =>
  items.map((entry) => ({ ...entry, title: "x", line: `pt ${entry.line}` }));

describe("translate", () => {
  it("retries a lost answer in smaller batches and keeps the order", async () => {
    // First edition: one bad answer left 15 items in a row in English.
    const sizes: number[] = [];
    const localize: Localize = async (items) => {
      sizes.push(items.length);
      return sizes.length === 1 ? items : toPortuguese(items);
    };
    const sections = sectionsOf(20);
    await translate(sections, localize);
    expect(sizes).toEqual([15, 5, 5, 5, 5]);
    expect(lines(sections)).toEqual(
      Array.from({ length: 20 }, (_, i) => `pt line ${i}`),
    );
    expect(sections.get("skills")?.[0].items[0].title).toBe("acme/skill");
    expect(sections.get("models")?.[0].items[0].line).toBe("table");
  });

  it("asks once more at most, then ships the source wording", async () => {
    let calls = 0;
    const sections = sectionsOf(3);
    await translate(sections, async (items) => {
      calls++;
      return items;
    });
    expect(calls).toBe(2);
    expect(lines(sections)).toEqual(["line 0", "line 1", "line 2"]);
  });

  it("skips the retry when the model was too slow for the job's deadline", async () => {
    let now = 0;
    let calls = 0;
    await translate(
      sectionsOf(3),
      async (items) => {
        calls++;
        now += 26 * 60_000;
        return items;
      },
      () => now,
    );
    expect(calls).toBe(1);
  });
});
