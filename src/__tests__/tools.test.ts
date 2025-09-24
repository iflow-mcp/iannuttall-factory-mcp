import { afterEach, describe, expect, it, vi } from "vitest";

import { sitemapCache } from "../sitemapCache.js";
import { fetchFactoryDocMarkdown } from "../tools/fetchDocMarkdown.js";
import { searchFactoryDocs } from "../tools/searchDocs.js";

const mockEntries = [
  { url: "https://docs.factory.ai/page-one", title: "Page One", lastmod: "2024-01-01" },
  { url: "https://docs.factory.ai/page-two", title: "Page Two" }
];

vi.mock("../sitemapCache.js", () => ({
  sitemapCache: {
    getEntries: vi.fn(async () => mockEntries)
  }
}));

const fetchMock = vi.fn();

vi.mock("undici", () => ({
  fetch: (...args: Parameters<typeof fetch>) => fetchMock(...args)
}));

vi.stubGlobal("AbortController", class {
  signal = Symbol("signal");
  abort = vi.fn();
});

afterEach(() => {
  fetchMock.mockReset();
  (sitemapCache.getEntries as ReturnType<typeof vi.fn>).mockClear();
});

describe("searchFactoryDocs", () => {
  it("returns matching entries", async () => {
    const results = await searchFactoryDocs({ query: "page" });
    expect(results).toHaveLength(2);
  });
});

describe("fetchFactoryDocMarkdown", () => {
  it("fetches markdown when url exists", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, statusText: "OK", text: async () => "# markdown" });
    const text = await fetchFactoryDocMarkdown({ url: mockEntries[0]?.url ?? "" });
    expect(text).toBe("# markdown");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("throws when url missing", async () => {
    await expect(fetchFactoryDocMarkdown({ url: "https://unknown" })).rejects.toThrow();
  });
});
