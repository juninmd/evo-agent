import { afterEach, describe, expect, it, vi } from "vitest";
import { redactLogValue, resolveLogSettings } from "../utils/logger.js";

describe("structured logger redaction", () => {
  it("redacts bearer tokens and credential-like assignments", () => {
    expect(redactLogValue("Authorization: Bearer secret-token")).not.toContain(
      "secret-token",
    );
    expect(redactLogValue("GITHUB_TOKEN=abc123")).toBe(
      "GITHUB_TOKEN=[REDACTED]",
    );
    expect(
      redactLogValue("https://api.telegram.org/bot123456:abc_DEF/sendMessage"),
    ).toBe("https://api.telegram.org/bot[REDACTED]/sendMessage");
  });
});

describe("resolveLogSettings", () => {
  it.each([
    [undefined, "info"],
    ["", "info"],
    ["INFO", "info"],
    [" Warn ", "warn"],
    ["debug", "debug"],
    ["ERROR", "error"],
  ])("accepts LOG_LEVEL=%s", (value, level) => {
    expect(resolveLogSettings({ LOG_LEVEL: value })).toEqual({
      level,
      format: "json",
      invalid: [],
    });
  });

  it("falls back to the default and reports a value it does not know", () => {
    const settings = resolveLogSettings({
      LOG_LEVEL: "warning",
      LOG_FORMAT: "yaml",
    });
    expect(settings.level).toBe("info");
    expect(settings.format).toBe("json");
    expect(settings.invalid).toHaveLength(2);
    expect(settings.invalid[0]).toContain("warning");
    // Inherited object keys are not levels.
    expect(resolveLogSettings({ LOG_LEVEL: "constructor" }).level).toBe("info");
  });

  it("accepts LOG_FORMAT in any case", () => {
    expect(resolveLogSettings({ LOG_FORMAT: "JSON" }).format).toBe("json");
    expect(resolveLogSettings({ LOG_FORMAT: "Text" }).format).toBe("text");
  });
});

describe("log output", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  const loadWith = async (level: string) => {
    vi.resetModules();
    vi.stubEnv("LOG_LEVEL", level);
    vi.stubEnv("LOG_FORMAT", "text");
    const out = vi.spyOn(console, "log").mockImplementation(() => {});
    const { log } = await import("../utils/logger.js");
    return { log, lines: () => out.mock.calls.map((call) => String(call[0])) };
  };

  it("still logs errors when LOG_LEVEL is upper case", async () => {
    const { log, lines } = await loadWith("ERROR");
    log.info("hidden");
    log.error("boom");
    expect(lines()).toHaveLength(1);
    expect(lines()[0]).toContain("[ERROR] boom");
  });

  it("warns once about an invalid level and keeps logging", async () => {
    const { log, lines } = await loadWith("verbose");
    log.error("boom");
    expect(lines()).toHaveLength(2);
    expect(lines()[0]).toContain("LOG_LEVEL invalid (verbose)");
    expect(lines()[1]).toContain("boom");
  });
});
