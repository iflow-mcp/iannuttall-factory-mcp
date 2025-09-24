import { parseStringPromise } from "xml2js";
import { fetch } from "undici";

import { getConfig } from "./config.js";
import { logDebug, logError, logInfo, logWarn } from "./logger.js";
import type { SitemapEntry } from "./types.js";

interface SitemapUrlEntry {
  loc: string[];
  lastmod?: string[];
}

export class SitemapCache {
  private static instance: SitemapCache;

  private entries: SitemapEntry[] | null = null;
  private lastFetched = 0;
  private inFlightFetch: Promise<SitemapEntry[]> | null = null;

  static getInstance(): SitemapCache {
    if (!SitemapCache.instance) {
      SitemapCache.instance = new SitemapCache();
    }

    return SitemapCache.instance;
  }

  async getEntries(forceRefresh = false): Promise<SitemapEntry[]> {
    const config = getConfig();
    const now = Date.now();

    if (!forceRefresh && this.entries && now - this.lastFetched < config.cacheTtlMs) {
      logDebug("Returning sitemap entries from cache");
      return this.entries;
    }

    return this.fetchEntries(forceRefresh);
  }

  private async fetchEntries(forceRefresh: boolean): Promise<SitemapEntry[]> {
    if (this.inFlightFetch) {
      logDebug("Awaiting in-flight sitemap fetch");
      return this.inFlightFetch;
    }

    this.inFlightFetch = this.retrieveEntries(forceRefresh)
      .then((entries) => {
        this.entries = entries;
        this.lastFetched = Date.now();
        return entries;
      })
      .finally(() => {
        this.inFlightFetch = null;
      });

    return this.inFlightFetch;
  }

  private async retrieveEntries(forceRefresh: boolean): Promise<SitemapEntry[]> {
    const config = getConfig();
    const attemptFetch = async (attempt: number): Promise<SitemapEntry[]> => {
      try {
        logInfo(`Fetching sitemap (attempt ${attempt + 1})`);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), config.fetchTimeoutMs);

        const response = await fetch(config.sitemapUrl, {
          signal: controller.signal
        });

        clearTimeout(timeout);

        if (!response.ok) {
          throw new Error(`Failed to fetch sitemap: ${response.status} ${response.statusText}`);
        }

        const text = await response.text();
        const parsed = (await parseStringPromise(text, { trim: true })) as {
          urlset?: { url?: SitemapUrlEntry[] };
        };
        const urlset = parsed.urlset?.url ?? [];

        const entries: SitemapEntry[] = urlset
          .map((item: SitemapUrlEntry) => {
            const url = item.loc?.[0];
            if (!url) return null;

            const entry: SitemapEntry = {
              url,
              title: this.deriveTitle(url)
            };

            const lastmodValue = item.lastmod?.[0];
            if (lastmodValue) {
              entry.lastmod = lastmodValue;
            }

            return entry;
          })
          .filter((entry): entry is SitemapEntry => entry !== null);

        logInfo(`Loaded ${entries.length} sitemap entries`);
        return entries;
      } catch (error) {
        logWarn(`Attempt ${attempt + 1} to fetch sitemap failed`);
        logDebug(String(error));

        if (attempt >= config.fetchRetries) {
          logError("All retries to fetch sitemap failed", error);
          if (!forceRefresh && this.entries) {
            logWarn("Returning stale sitemap cache after failure");
            return this.entries;
          }

          throw error;
        }

        const backoffMs = 2 ** attempt * 250;
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        return attemptFetch(attempt + 1);
      }
    };

    return attemptFetch(0);
  }

  private deriveTitle(url: string): string {
    const parts = url.split("/").filter(Boolean);
    const slug = parts[parts.length - 1] ?? url;
    return slug
          .replace(/[-_]/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase());
  }
}

export const sitemapCache = SitemapCache.getInstance();
