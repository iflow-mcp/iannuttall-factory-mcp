import { getConfig } from "./config.js";

type LogLevel = "silent" | "error" | "warn" | "info" | "debug";

const levelWeights: Record<Exclude<LogLevel, "silent">, number> = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

const shouldLog = (level: Exclude<LogLevel, "silent">): boolean => {
  const configLevel = getConfig().logLevel;
  if (configLevel === "silent") return false;
  return levelWeights[level] <= levelWeights[configLevel];
};

export const logError = (message: string, error?: unknown): void => {
  if (!shouldLog("error")) return;
  console.error(`[factory-mcp] ${message}`, error ?? "");
};

export const logWarn = (message: string): void => {
  if (!shouldLog("warn")) return;
  console.warn(`[factory-mcp] ${message}`);
};

export const logInfo = (message: string): void => {
  if (!shouldLog("info")) return;
  console.info(`[factory-mcp] ${message}`);
};

export const logDebug = (message: string): void => {
  if (!shouldLog("debug")) return;
  console.debug(`[factory-mcp] ${message}`);
};
