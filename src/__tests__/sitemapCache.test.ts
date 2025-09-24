import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import { resetConfig, overrideConfig } from "../config.js";
import { sitemapCache } from "../sitemapCache.js";

const mockFetch = vi.fn();

vi.mock("undici", () => ({
  fetch: (...args: Parameters<typeof fetch>) => mockFetch(...args)
}));

vi.mock("xml2js", async () => {
  const actualModule = (await vi.importActual("xml2js")) as Record<string, unknown>;
  return {
    ...actualModule,
    parseStringPromise: vi.fn(async () => ({
      urlset: {
        url: [
          { loc: ["https://docs.factory.ai/example"], lastmod: ["2024-01-01"] }
        ]
      }
    }))
  };
});

const createResponse = (ok: boolean, body: string, status = 200) => ({
  ok,
  status,
  statusText: ok ? "OK" : "Error",
  text: async () => body
});

describe("sitemapCache", () => {
  beforeEach(() => {
    resetConfig();
    vi.useFakeTimers();
    mockFetch.mockReset();
  (sitemapCache as unknown as { entries: null }).entries = null;
  (sitemapCache as unknown as { lastFetched: number }).lastFetched = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fetches and caches entries", async () => {
    mockFetch.mockResolvedValue(createResponse(true, "<xml></xml>"));

    const entries = await sitemapCache.getEntries();
    expect(entries[0]?.url).toBe("https://docs.factory.ai/example");

    // second call uses cache
    await sitemapCache.getEntries();
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("refetches after TTL", async () => {
    overrideConfig({ cacheTtlMs: 1000 });
    mockFetch.mockResolvedValue(createResponse(true, "<xml></xml>"));

    await sitemapCache.getEntries();
    vi.advanceTimersByTime(2000);
    await sitemapCache.getEntries();

    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("returns stale cache on failure when allowed", async () => {
    mockFetch
      .mockResolvedValueOnce(createResponse(true, "<xml></xml>"))
      .mockRejectedValueOnce(new Error("network"));

    await sitemapCache.getEntries();
    const entries = await sitemapCache.getEntries();

    expect(entries).toHaveLength(1);
  });
});
