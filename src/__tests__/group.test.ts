import { describe, expect, it } from "vitest";
import { pushGrouped } from "../utils/group.js";

describe("pushGrouped", () => {
  it("groups values by key preserving insertion order", () => {
    const groups = new Map<string, number[]>();
    pushGrouped(groups, "a", 1);
    pushGrouped(groups, "b", 2);
    pushGrouped(groups, "a", 3);
    expect([...groups.entries()]).toEqual([
      ["a", [1, 3]],
      ["b", [2]],
    ]);
  });
});
