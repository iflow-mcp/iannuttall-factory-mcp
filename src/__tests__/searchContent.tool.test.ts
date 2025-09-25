import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { contentIndex } from "../contentIndex.js";
import { overrideConfig, resetConfig } from "../config.js";
import { fetchFactoryDocMarkdown } from "../tools/fetchDocMarkdown.js";
import { searchContent } from "../tools/searchContent.js";
import { searchFactoryDocs } from "../tools/searchDocs.js";

vi.mock("../tools/searchDocs.js", () => ({
  searchFactoryDocs: vi.fn()
}));

vi.mock("../tools/fetchDocMarkdown.js", () => ({
  fetchFactoryDocMarkdown: vi.fn()
}));

const mockSearchDocs = vi.mocked(searchFactoryDocs);
const mockFetch = vi.mocked(fetchFactoryDocMarkdown);

const clearContentIndex = (): void => {
  const internal = contentIndex as unknown as Record<string, unknown>;
  const keys = ["contentCache", "invertedIndex", "docIndexedAt", "docTerms"];

  for (const key of keys) {
    const value = internal[key];
    if (value instanceof Map) {
      value.clear();
    }
  }
};

describe("searchContent tool", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchDocs.mockReset();
    mockFetch.mockReset();
    clearContentIndex();
    resetConfig();
  });

  afterEach(() => {
    clearContentIndex();
    resetConfig();
  });

  it("caps results to configured maximum and returns scores", async () => {
    const url = "https://docs.factory.ai/test";
    overrideConfig({ searchMaxLimit: 1, searchDefaultLimit: 1 });

    mockSearchDocs.mockResolvedValueOnce([{ url, title: "Test" }]);
    mockFetch.mockResolvedValueOnce("sample content sample");

    const results = await searchContent({ query: "sample", limit: 99 });

    expect(mockSearchDocs).toHaveBeenCalledWith({ query: "sample", limit: 1, forceRefresh: undefined });
    expect(results).toHaveLength(1);
    expect(results[0]?.url).toBe(url);
    expect(results[0]?.score).toBeGreaterThan(0);
  });

  it("restricts scores to the returned document set", async () => {
    const indexedUrl = "https://docs.factory.ai/indexed";
    const searchUrl = "https://docs.factory.ai/search";

    mockFetch.mockResolvedValueOnce("irrelevant content");
    await contentIndex.indexDocument(indexedUrl, true);

    mockSearchDocs.mockResolvedValueOnce([{ url: searchUrl, title: "Search" }]);
    mockFetch.mockResolvedValueOnce("search term matches search term");

    const results = await searchContent({ query: "search" });

    expect(results.find((result) => result.url === indexedUrl)).toBeUndefined();
    expect(results[0]?.url).toBe(searchUrl);
  });
});
