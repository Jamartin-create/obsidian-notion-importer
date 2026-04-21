type LogLevel = "debug" | "info" | "warn" | "error";

let isLoggingEnabled = (): boolean => false;

export function configureLogger(getter: () => boolean): void {
  isLoggingEnabled = getter;
}

function writeLog(
  level: LogLevel,
  scope: string,
  message: string,
  meta?: unknown,
): void {
  if (!isLoggingEnabled()) return;
  const prefix = `[NotionImporter:${scope}] ${message}`;
  const writer =
    level === "error"
      ? console.error
      : level === "warn"
        ? console.warn
        : level === "info"
          ? console.info
          : console.log;

  if (meta === undefined) writer(prefix);
  else writer(prefix, meta);
}

export function createLogger(scope: string) {
  return {
    debug(message: string, meta?: unknown) {
      writeLog("debug", scope, message, meta);
    },
    info(message: string, meta?: unknown) {
      writeLog("info", scope, message, meta);
    },
    warn(message: string, meta?: unknown) {
      writeLog("warn", scope, message, meta);
    },
    error(message: string, meta?: unknown) {
      writeLog("error", scope, message, meta);
    },
  };
}
