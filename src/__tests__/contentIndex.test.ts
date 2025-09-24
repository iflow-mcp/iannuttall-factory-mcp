import { describe, expect, it, vi } from "vitest";

import { contentIndex } from "../contentIndex.js";
import { fetchFactoryDocMarkdown } from "../tools/fetchDocMarkdown.js";

vi.mock("../tools/fetchDocMarkdown.js", () => ({
  fetchFactoryDocMarkdown: vi.fn(async () => "# Title\n\nSome sample content.")
}));

describe("contentIndex", () => {
  it("caches fetched markdown", async () => {
    const url = "https://docs.factory.ai/test";
    await contentIndex.ensureContent(url, true);
    await contentIndex.ensureContent(url);

    expect(fetchFactoryDocMarkdown).toHaveBeenCalledTimes(1);
  });

  it("returns search results structure", async () => {
    const url = "https://docs.factory.ai/test";
    await contentIndex.indexDocument(url, true);
    const results = contentIndex.search("sample");

    expect(Array.isArray(results)).toBe(true);
  });
});
