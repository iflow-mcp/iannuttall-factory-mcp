import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { getConfig } from "./config.js";
import { logInfo } from "./logger.js";
import { fetchDocMarkdownInputSchema, fetchFactoryDocMarkdown } from "./tools/fetchDocMarkdown.js";
import { searchDocsInputSchema, searchFactoryDocs } from "./tools/searchDocs.js";
import { searchContentInputSchema, searchContent } from "./tools/searchContent.js";

export const createServer = (): McpServer => {
  const config = getConfig();
  const server = new McpServer({
    name: "factory-cli-docs",
    version: "0.1.0",
    description: "Factory.ai CLI documentation tools"
  });

  server.registerTool(
    "searchFactoryDocs",
    {
      title: "Search Factory.ai CLI Docs",
      description: "Search the Factory.ai CLI documentation sitemap",
      inputSchema: searchDocsInputSchema
    },
    async (args) => {
      const validated = z.object(searchDocsInputSchema).parse(args);
      const results = await searchFactoryDocs({ ...validated });
      return {
        content: [
          {
            type: "text",
            text: `Factory.ai search results:\n${JSON.stringify(results, null, 2)}`
          }
        ]
      };
    }
  );

  server.registerTool(
    "fetchFactoryDocMarkdown",
    {
      title: "Fetch Factory.ai Markdown",
      description: "Fetch the markdown content for a Factory.ai documentation page",
      inputSchema: fetchDocMarkdownInputSchema
    },
    async (args) => {
      const validated = z.object(fetchDocMarkdownInputSchema).parse(args);
      const markdown = await fetchFactoryDocMarkdown({ ...validated });
      return {
        content: [
          {
            type: "text",
            text: markdown
          }
        ]
      };
    }
  );

  server.registerTool(
    "searchContent",
    {
      title: "Search Factory.ai Markdown Content",
      description: "Search cached Factory.ai documentation markdown content",
      inputSchema: searchContentInputSchema
    },
    async (args) => {
      const validated = z.object(searchContentInputSchema).parse(args);
      const results = await searchContent({ ...validated });
      return {
        content: [
          {
            type: "text",
            text: `Factory.ai content search:\n${JSON.stringify(results, null, 2)}`
          }
        ]
      };
    }
  );

  logInfo(`Factory CLI docs MCP server configured (cache TTL ${config.cacheTtlMs}ms)`);

  return server;
};

export const runServer = async (): Promise<void> => {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
};

export default createServer;
