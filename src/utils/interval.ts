// setInterval stores the delay in a signed 32-bit integer; past it Node warns
// and fires every millisecond.
export const MAX_INTERVAL_MINUTES = Math.floor((2 ** 31 - 1) / 60_000);

/**
 * Runs `task` every `minutes`, counted from the call. A cron step such as "every 40"
 * restarts at the top of each hour, so 40 meant gaps of 40 and 20 minutes and
 * anything above 59 meant once an hour.
 */
export function scheduleEvery(
  minutes: number,
  task: () => void,
): NodeJS.Timeout {
  return setInterval(task, minutes * 60_000);
}
