import { z } from "zod";
import { fetch } from "undici";

import { getConfig } from "../config.js";
import { logDebug, logError } from "../logger.js";
import { sitemapCache } from "../sitemapCache.js";

export const fetchDocMarkdownInputSchema = {
  url: z.string().url(),
  forceRefresh: z.boolean().optional()
};

export interface FetchDocMarkdownArgs {
  url: string;
  forceRefresh?: boolean | undefined;
}

export const fetchFactoryDocMarkdown = async ({ url, forceRefresh }: FetchDocMarkdownArgs): Promise<string> => {
  const config = getConfig();
  const entries = await sitemapCache.getEntries(forceRefresh);
  const entry = entries.find((item) => item.url === url);

  if (!entry) {
    throw new Error("Requested URL is not part of the Factory.ai sitemap");
  }

  const markdownUrl = `${url}${config.markdownSuffix}`;
  logDebug(`Fetching markdown from ${markdownUrl}`);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.fetchTimeoutMs);

  try {
    const response = await fetch(markdownUrl, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Failed to fetch markdown: ${response.status} ${response.statusText}`);
    }

    return await response.text();
  } catch (error) {
    logError(`Failed to fetch markdown for ${url}`, error);
    throw error;
  }
};
