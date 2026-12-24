import { describe, expect, it, vi } from "vitest";
import {
  nextRetryAt,
  type PendingNotification,
  processNotificationOutbox,
} from "../notifier/outbox.js";

function item(attempts = 0): PendingNotification {
  return {
    url: "https://example.com/article",
    title: "Artigo",
    summary: "Resumo",
    kind: "article",
    notification_attempts: attempts,
  };
}

describe("notification outbox", () => {
  it("marks a successfully delivered notification", async () => {
    const store = {
      getPendingNotifications: vi.fn().mockReturnValue([item()]),
      markNotificationDelivered: vi.fn(),
      markNotificationFailed: vi.fn(),
    };
    const sender = vi.fn().mockResolvedValue(true);

    const result = await processNotificationOutbox(store, sender);

    expect(result).toEqual({ delivered: 1, retried: 0, deadLetter: 0 });
    expect(store.markNotificationDelivered).toHaveBeenCalledWith(
      "https://example.com/article",
    );
    expect(store.markNotificationFailed).not.toHaveBeenCalled();
  });

  it("schedules exponential retry when delivery fails", async () => {
    const store = {
      getPendingNotifications: vi.fn().mockReturnValue([item(1)]),
      markNotificationDelivered: vi.fn(),
      markNotificationFailed: vi.fn(),
    };
    const now = new Date("2026-06-12T12:00:00Z");

    const result = await processNotificationOutbox(
      store,
      vi.fn().mockResolvedValue(false),
      { now, maxAttempts: 5 },
    );

    expect(result.retried).toBe(1);
    expect(store.markNotificationFailed).toHaveBeenCalledWith(
      "https://example.com/article",
      "delivery returned false",
      nextRetryAt(now, 2),
      false,
    );
  });

  it("stores delivery error returned by sender", async () => {
    const store = {
      getPendingNotifications: vi.fn().mockReturnValue([item(0)]),
      markNotificationDelivered: vi.fn(),
      markNotificationFailed: vi.fn(),
    };
    const now = new Date("2026-06-12T12:00:00Z");

    await processNotificationOutbox(
      store,
      vi.fn().mockResolvedValue({
        delivered: false,
        error: "Telegram API 401: Unauthorized",
      }),
      { now, maxAttempts: 5 },
    );

    expect(store.markNotificationFailed).toHaveBeenCalledWith(
      "https://example.com/article",
      "Telegram API 401: Unauthorized",
      nextRetryAt(now, 1),
      false,
    );
  });

  it("moves exhausted notifications to dead-letter", async () => {
    const store = {
      getPendingNotifications: vi.fn().mockReturnValue([item(4)]),
      markNotificationDelivered: vi.fn(),
      markNotificationFailed: vi.fn(),
    };

    const result = await processNotificationOutbox(
      store,
      vi.fn().mockRejectedValue(new Error("Telegram timeout")),
      { maxAttempts: 5 },
    );

    expect(result.deadLetter).toBe(1);
    expect(store.markNotificationFailed).toHaveBeenCalledWith(
      "https://example.com/article",
      "Telegram timeout",
      expect.any(String),
      true,
    );
  });

  it("sends a permanent failure to dead-letter on the first attempt", async () => {
    const store = {
      getPendingNotifications: vi.fn().mockReturnValue([item(0)]),
      markNotificationDelivered: vi.fn(),
      markNotificationFailed: vi.fn(),
    };

    const result = await processNotificationOutbox(
      store,
      vi.fn().mockResolvedValue({
        delivered: false,
        error: "Telegram API 403: Forbidden: bot was blocked by the user",
        retryable: false,
      }),
    );

    expect(result).toEqual({ delivered: 0, retried: 0, deadLetter: 1 });
    expect(store.markNotificationFailed).toHaveBeenCalledWith(
      "https://example.com/article",
      "Telegram API 403: Forbidden: bot was blocked by the user",
      expect.any(String),
      true,
    );
  });

  it("waits as long as the channel asked, never less than the backoff", async () => {
    const now = new Date("2026-06-12T12:00:00Z");
    expect(nextRetryAt(now, 1, 3600)).toBe("2026-06-12T13:00:00.000Z");
    expect(nextRetryAt(now, 1, 30)).toBe(nextRetryAt(now, 1));

    const store = {
      getPendingNotifications: vi.fn().mockReturnValue([item(0)]),
      markNotificationDelivered: vi.fn(),
      markNotificationFailed: vi.fn(),
    };
    await processNotificationOutbox(
      store,
      vi.fn().mockResolvedValue({ delivered: false, retryAfterSec: 3600 }),
      { now },
    );
    expect(store.markNotificationFailed).toHaveBeenCalledWith(
      "https://example.com/article",
      "delivery returned false",
      "2026-06-12T13:00:00.000Z",
      false,
    );
  });

  it("caps retry delay at six hours", () => {
    const now = new Date("2026-06-12T12:00:00Z");
    expect(nextRetryAt(now, 20)).toBe("2026-06-12T18:00:00.000Z");
  });
});
