import { afterEach, describe, expect, it } from "vitest";

import { getConfig, overrideConfig, resetConfig } from "../config.js";

afterEach(() => {
  resetConfig();
});

describe("config", () => {
  it("returns defaults", () => {
    const config = getConfig();
    expect(config.sitemapUrl).toBe("https://docs.factory.ai/sitemap.xml");
    expect(config.markdownSuffix).toBe(".md");
  });

  it("can override values", () => {
    overrideConfig({ cacheTtlMs: 1234 });
    expect(getConfig().cacheTtlMs).toBe(1234);
  });

  it("ignores undefined overrides", () => {
    const original = getConfig().cacheTtlMs;
    overrideConfig({});
    expect(getConfig().cacheTtlMs).toBe(original);
  });
});
