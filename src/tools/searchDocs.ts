import { z } from "zod";

import { getConfig } from "../config.js";
import { logDebug } from "../logger.js";
import { sitemapCache } from "../sitemapCache.js";
import type { SearchResult } from "../types.js";

export const searchDocsInputSchema = {
  query: z.string().min(1),
  limit: z.number().int().positive().optional(),
  forceRefresh: z.boolean().optional()
};

export interface SearchDocsArgs {
  query: string;
  limit?: number | undefined;
  forceRefresh?: boolean | undefined;
}

export const searchFactoryDocs = async ({
  query,
  limit,
  forceRefresh
}: SearchDocsArgs): Promise<SearchResult[]> => {
  const config = getConfig();
  const cacheLimit = limit ?? config.searchDefaultLimit;
  const cappedLimit = Math.min(cacheLimit, config.searchMaxLimit);

  const entries = await sitemapCache.getEntries(forceRefresh);

  const normalizedQuery = query.trim().toLowerCase();

  const results = entries
    .map((entry: SearchResult) => {
      const haystack = `${entry.title} ${entry.url}`.toLowerCase();
      const score = haystack.includes(normalizedQuery) ? calculateScore(entry, normalizedQuery) : 0;
      return { entry, score } as const;
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, cappedLimit)
    .map(({ entry }) => entry);

  logDebug(`Search for "${query}" returned ${results.length} results`);

  return results;
};

const calculateScore = (entry: SearchResult, normalizedQuery: string): number => {
  let score = 1;
  const title = entry.title.toLowerCase();
  const url = entry.url.toLowerCase();

  if (title === normalizedQuery || url === normalizedQuery) {
    score += 5;
  }

  if (title.includes(normalizedQuery)) {
    score += 2;
  }

  if (entry.lastmod) {
    const lastModifiedTime = new Date(entry.lastmod).getTime();
    if (!Number.isNaN(lastModifiedTime)) {
      const ageDays = (Date.now() - lastModifiedTime) / (1000 * 60 * 60 * 24);
      const recencyBoost = Math.max(0, 1 - ageDays / 365);
      score += recencyBoost;
    }
  }

  return score;
};
