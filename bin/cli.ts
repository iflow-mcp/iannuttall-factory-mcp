#!/usr/bin/env node
import { Command } from "commander";

import { overrideConfig } from "../src/config.js";
import { runServer } from "../src/server.js";

const program = new Command();

program
  .name("factory-mcp")
  .description("Factory.ai CLI documentation MCP server")
  .option("--cache-ttl <ms>", "Cache TTL in milliseconds", parseNumber)
  .option("--search-limit <n>", "Default search limit", parseNumber)
  .option("--search-max <n>", "Maximum search results", parseNumber)
  .option("--fetch-timeout <ms>", "Fetch timeout in milliseconds", parseNumber)
  .option("--fetch-retries <n>", "Number of fetch retries", parseNumber)
  .option(
    "--log-level <level>",
    "Log level (silent|error|warn|info|debug)",
    (value) => value as Parameters<typeof overrideConfig>[0]["logLevel"]
  )
  .action(async (options) => {
    overrideConfig({
      cacheTtlMs: options.cacheTtl,
      searchDefaultLimit: options.searchLimit,
      searchMaxLimit: options.searchMax,
      fetchTimeoutMs: options.fetchTimeout,
      fetchRetries: options.fetchRetries,
      logLevel: options.logLevel
    });

    await runServer();
  });

program.parse();

function parseNumber(value: string): number {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    throw new Error(`Invalid number: ${value}`);
  }
  return parsed;
}
