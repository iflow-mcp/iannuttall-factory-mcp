import { z } from "zod";

import { getConfig } from "../config.js";
import { searchFactoryDocs } from "./searchDocs.js";
import { contentIndex } from "../contentIndex.js";

export const searchContentInputSchema = {
  query: z.string().min(1),
  limit: z.number().int().positive().optional(),
  forceRefresh: z.boolean().optional()
};

export interface SearchContentArgs {
  query: string;
  limit?: number | undefined;
  forceRefresh?: boolean | undefined;
}

export const searchContent = async ({
  query,
  limit,
  forceRefresh
}: SearchContentArgs): Promise<Array<{ url: string; score: number }>> => {
  const config = getConfig();
  const desiredLimit = limit ?? config.searchDefaultLimit;
  const maxResults = Math.min(desiredLimit, config.searchMaxLimit);

  const docs = await searchFactoryDocs({ query, limit: maxResults, forceRefresh });
  for (const doc of docs) {
    await contentIndex.indexDocument(doc.url, forceRefresh);
  }

  const restrictToUrls = new Set(docs.map((doc) => doc.url));

  return contentIndex.search(query, maxResults, restrictToUrls);
};
