import { z } from "zod";

const configSchema = z.object({
  sitemapUrl: z.string().url().default("https://docs.factory.ai/sitemap.xml"),
  markdownSuffix: z.string().default(".md"),
  cacheTtlMs: z.number().int().positive().default(1000 * 60 * 60 * 6),
  cachePruneIntervalMs: z.number().int().positive().optional(),
  searchDefaultLimit: z.number().int().positive().default(10),
  searchMaxLimit: z.number().int().positive().default(25),
  fetchTimeoutMs: z.number().int().positive().default(10_000),
  fetchRetries: z.number().int().nonnegative().default(2),
  logLevel: z.enum(["silent", "error", "warn", "info", "debug"]).default("info")
});

type ConfigSchema = typeof configSchema;

export type Config = z.infer<ConfigSchema>;

const defaults = configSchema.parse({});

const envSchema = z.object({
  FACTORY_DOCS_SITEMAP_URL: z.string().url().optional(),
  FACTORY_DOCS_MARKDOWN_SUFFIX: z.string().optional(),
  FACTORY_DOCS_CACHE_TTL_MS: z.coerce.number().int().positive().optional(),
  FACTORY_DOCS_CACHE_PRUNE_INTERVAL_MS: z.coerce.number().int().positive().optional(),
  FACTORY_DOCS_SEARCH_DEFAULT_LIMIT: z.coerce.number().int().positive().optional(),
  FACTORY_DOCS_SEARCH_MAX_LIMIT: z.coerce.number().int().positive().optional(),
  FACTORY_DOCS_FETCH_TIMEOUT_MS: z.coerce.number().int().positive().optional(),
  FACTORY_DOCS_FETCH_RETRIES: z.coerce.number().int().nonnegative().optional(),
  FACTORY_DOCS_LOG_LEVEL: z.enum(["silent", "error", "warn", "info", "debug"]).optional()
});

const envValues = envSchema.parse(process.env);

const pickDefined = <T>(values: Partial<T>): Partial<T> => {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
};

const envConfig = pickDefined({
  sitemapUrl: envValues.FACTORY_DOCS_SITEMAP_URL,
  markdownSuffix: envValues.FACTORY_DOCS_MARKDOWN_SUFFIX,
  cacheTtlMs: envValues.FACTORY_DOCS_CACHE_TTL_MS,
  cachePruneIntervalMs: envValues.FACTORY_DOCS_CACHE_PRUNE_INTERVAL_MS,
  searchDefaultLimit: envValues.FACTORY_DOCS_SEARCH_DEFAULT_LIMIT,
  searchMaxLimit: envValues.FACTORY_DOCS_SEARCH_MAX_LIMIT,
  fetchTimeoutMs: envValues.FACTORY_DOCS_FETCH_TIMEOUT_MS,
  fetchRetries: envValues.FACTORY_DOCS_FETCH_RETRIES,
  logLevel: envValues.FACTORY_DOCS_LOG_LEVEL
});

let runtimeConfig = configSchema.parse({ ...defaults, ...envConfig });

export const getConfig = (): Config => runtimeConfig;

export const overrideConfig = (overrides: Partial<Config>): void => {
  runtimeConfig = configSchema.parse({ ...runtimeConfig, ...pickDefined(overrides) });
};

export const resetConfig = (): void => {
  runtimeConfig = configSchema.parse({ ...defaults, ...envConfig });
};
