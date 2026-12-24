export interface PendingNotification {
  url: string;
  title: string;
  summary: string;
  kind: "article" | "report";
  notification_attempts: number;
}

export interface NotificationOutboxStore {
  getPendingNotifications(now?: string, limit?: number): PendingNotification[];
  markNotificationDelivered(url: string): void;
  markNotificationFailed(
    url: string,
    error: string,
    nextAttemptAt: string,
    deadLetter: boolean,
  ): void;
}

export interface DeliveryOutcome {
  delivered: boolean;
  error?: string;
  /** False: the same message can never be accepted, so do not try again. */
  retryable?: boolean;
  /** Minimum wait the channel asked for. */
  retryAfterSec?: number;
}

export type NotificationSender = (
  notification: PendingNotification,
) => Promise<boolean | DeliveryOutcome>;

export function nextRetryAt(
  now: Date,
  attempt: number,
  retryAfterSec = 0,
): string {
  const backoffMs = Math.min(
    6 * 60 * 60 * 1000,
    5 * 60 * 1000 * 2 ** Math.max(0, attempt - 1),
  );
  const delayMs = Math.max(backoffMs, retryAfterSec * 1000);
  return new Date(now.getTime() + delayMs).toISOString();
}

export async function processNotification(
  store: NotificationOutboxStore,
  sender: NotificationSender,
  notification: PendingNotification,
  options: { now?: Date; maxAttempts?: number } = {},
): Promise<"delivered" | "retry" | "dead_letter"> {
  const now = options.now ?? new Date();
  const maxAttempts = options.maxAttempts ?? 5;
  let outcome: DeliveryOutcome;
  try {
    const result = await sender(notification);
    outcome = typeof result === "boolean" ? { delivered: result } : result;
  } catch (cause) {
    outcome = {
      delivered: false,
      error: cause instanceof Error ? cause.message : String(cause),
    };
  }

  if (outcome.delivered) {
    store.markNotificationDelivered(notification.url);
    return "delivered";
  }

  const attempt = notification.notification_attempts + 1;
  const deadLetter = outcome.retryable === false || attempt >= maxAttempts;
  store.markNotificationFailed(
    notification.url,
    outcome.error || "delivery returned false",
    nextRetryAt(now, attempt, outcome.retryAfterSec),
    deadLetter,
  );
  return deadLetter ? "dead_letter" : "retry";
}

export async function processNotificationOutbox(
  store: NotificationOutboxStore,
  sender: NotificationSender,
  options: { now?: Date; maxAttempts?: number; limit?: number } = {},
): Promise<{ delivered: number; retried: number; deadLetter: number }> {
  const now = options.now ?? new Date();
  const pending = store.getPendingNotifications(
    now.toISOString(),
    options.limit ?? 20,
  );
  const result = { delivered: 0, retried: 0, deadLetter: 0 };

  for (const notification of pending) {
    const status = await processNotification(store, sender, notification, {
      now,
      maxAttempts: options.maxAttempts,
    });
    if (status === "delivered") result.delivered++;
    else if (status === "dead_letter") result.deadLetter++;
    else result.retried++;
  }

  return result;
}
