const levels = { debug: 0, info: 1, warn: 2, error: 3 };
type Level = keyof typeof levels;
type LogEnv = Record<string, string | undefined>;

/**
 * Unknown values fall back to the default and come back in `invalid`: comparing against a level
 * that does not exist is always false, so `LOG_LEVEL=INFO` used to drop every line, errors included.
 */
export function resolveLogSettings(env: LogEnv): {
  level: Level;
  format: "json" | "text";
  invalid: string[];
} {
  const level = env.LOG_LEVEL?.trim().toLowerCase() || "info";
  const format = env.LOG_FORMAT?.trim().toLowerCase() || "json";
  const knownLevel = Object.hasOwn(levels, level);
  const knownFormat = format === "json" || format === "text";
  return {
    level: knownLevel ? (level as Level) : "info",
    format: knownFormat ? format : "json",
    invalid: [
      ...(knownLevel
        ? []
        : [
            `LOG_LEVEL invalid (${env.LOG_LEVEL}): use debug, info, warn or error. Using info`,
          ]),
      ...(knownFormat
        ? []
        : [
            `LOG_FORMAT invalid (${env.LOG_FORMAT}): use json or text. Using json`,
          ]),
    ],
  };
}

const { level, format, invalid } = resolveLogSettings(process.env);

export function redactLogValue(value: string): string {
  return value
    .replace(/(Bearer\s+)[^\s]+/gi, "$1[REDACTED]")
    .replace(/((?:TOKEN|API_KEY|PASSWORD|SECRET)=)[^\s]+/gi, "$1[REDACTED]")
    .replace(/(bot)[0-9]+:[A-Za-z0-9_-]+/g, "$1[REDACTED]");
}

function redactContext(
  context: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => [
      key,
      typeof value === "string" ? redactLogValue(value) : value,
    ]),
  );
}

function write(l: Level, msg: string, context?: Record<string, unknown>) {
  if (levels[l] >= levels[level]) {
    const ts = new Date().toISOString();
    const message = redactLogValue(msg);
    if (format === "json") {
      console.log(
        JSON.stringify({
          timestamp: ts,
          level: l,
          message,
          ...(context ? { context: redactContext(context) } : {}),
        }),
      );
      return;
    }
    console.log(`[${ts}] [${l.toUpperCase()}] ${message}`);
  }
}

export const log = {
  debug: (m: string, context?: Record<string, unknown>) =>
    write("debug", m, context),
  info: (m: string, context?: Record<string, unknown>) =>
    write("info", m, context),
  warn: (m: string, context?: Record<string, unknown>) =>
    write("warn", m, context),
  error: (m: string, context?: Record<string, unknown>) =>
    write("error", m, context),
};

for (const message of invalid) log.warn(message);
