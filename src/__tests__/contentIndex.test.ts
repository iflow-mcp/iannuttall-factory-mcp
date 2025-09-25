import { beforeEach, describe, expect, it, vi } from "vitest";

import { ContentIndex } from "../contentIndex.js";
import { fetchFactoryDocMarkdown } from "../tools/fetchDocMarkdown.js";

vi.mock("../tools/fetchDocMarkdown.js", () => ({
  fetchFactoryDocMarkdown: vi.fn()
}));

const mockFetch = vi.mocked(fetchFactoryDocMarkdown);

describe("ContentIndex", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockReset();
  });

  it("caches fetched markdown", async () => {
    const idx = new ContentIndex();
    const url = "https://docs.factory.ai/test";
    mockFetch.mockResolvedValueOnce("# Title\nsample content");

    await idx.ensureContent(url);
    await idx.ensureContent(url);

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("indexes documents and returns positive scores", async () => {
    const idx = new ContentIndex();
    const url = "https://docs.factory.ai/a";
    mockFetch.mockResolvedValueOnce("# Title\nsample sample content");

    await idx.indexDocument(url, true);
    const results = idx.search("sample");
    const top = results[0];

    expect(top?.url).toBe(url);
    expect(top?.score).toBeGreaterThan(0);
  });

  it("reindexes documents without double counting", async () => {
    const idx = new ContentIndex();
    const url = "https://docs.factory.ai/a";

    mockFetch.mockResolvedValueOnce("foo foo");
    await idx.indexDocument(url, true);
    const firstScore = idx.search("foo")[0]?.score ?? 0;

    mockFetch.mockResolvedValueOnce("foo");
    await idx.indexDocument(url, true);
    const secondScore = idx.search("foo")[0]?.score ?? 0;

    expect(secondScore).toBeLessThan(firstScore);
  });

  it("tracks indexing timestamps", async () => {
    const idx = new ContentIndex();
    const url = "https://docs.factory.ai/a";
    mockFetch.mockResolvedValueOnce("bar content");

    await idx.indexDocument(url, true);

    expect(idx.getIndexedAt(url)).toBeGreaterThan(0);
  });
});
