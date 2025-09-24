import { describe, expect, it, vi } from "vitest";

import { searchContent } from "../tools/searchContent.js";
import { searchFactoryDocs } from "../tools/searchDocs.js";
import { fetchFactoryDocMarkdown } from "../tools/fetchDocMarkdown.js";

vi.mock("../tools/searchDocs.js", () => ({
  searchFactoryDocs: vi.fn(async () => [
    { url: "https://docs.factory.ai/test", title: "Test" }
  ])
}));

vi.mock("../tools/fetchDocMarkdown.js", () => ({
  fetchFactoryDocMarkdown: vi.fn(async () => "# Title\n\nSome sample content.")
}));

describe("searchContent tool", () => {
  it("returns results array", async () => {
    const results = await searchContent({ query: "sample" });
    expect(Array.isArray(results)).toBe(true);
    expect(searchFactoryDocs).toHaveBeenCalled();
    expect(fetchFactoryDocMarkdown).toHaveBeenCalled();
  });
});
