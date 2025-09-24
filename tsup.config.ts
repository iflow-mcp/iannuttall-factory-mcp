import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: {
      index: "src/index.ts"
    },
    format: ["esm", "cjs"],
    sourcemap: true,
    dts: true,
    clean: true,
    target: "es2020",
    splitting: false,
    shims: false,
    external: ["@modelcontextprotocol/sdk", "undici", "xml2js", "zod", "commander"]
  },
  {
    entry: {
      server: "src/server.ts",
      config: "src/config.ts",
      sitemapCache: "src/sitemapCache.ts",
      "tools/searchDocs": "src/tools/searchDocs.ts",
      "tools/fetchDocMarkdown": "src/tools/fetchDocMarkdown.ts",
      "tools/searchContent": "src/tools/searchContent.ts",
      cli: "bin/cli.ts"
    },
    format: ["esm", "cjs"],
    sourcemap: true,
    clean: false,
    target: "es2020",
    splitting: false,
    shims: false,
    external: ["@modelcontextprotocol/sdk", "undici", "xml2js", "zod", "commander"]
  }
]);
