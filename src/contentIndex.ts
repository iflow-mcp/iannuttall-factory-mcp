import { getConfig } from "./config.js";
import { fetchFactoryDocMarkdown } from "./tools/fetchDocMarkdown.js";

interface CachedContent {
  content: string;
  lastFetched: number;
}

export class ContentIndex {
  private static instance: ContentIndex;

  private contentCache = new Map<string, CachedContent>();
  private invertedIndex = new Map<string, Map<string, number>>();
  private docIndexedAt = new Map<string, number>();
  private docTerms = new Map<string, Set<string>>();

  static getInstance(): ContentIndex {
    if (!ContentIndex.instance) {
      ContentIndex.instance = new ContentIndex();
    }
    return ContentIndex.instance;
  }

  async ensureContent(url: string, forceRefresh = false): Promise<string> {
    const cached = this.contentCache.get(url);
    const ttl = getConfig().cacheTtlMs;
    if (!forceRefresh && cached && Date.now() - cached.lastFetched < ttl) {
      return cached.content;
    }

    const content = await fetchFactoryDocMarkdown({ url, forceRefresh });
    this.contentCache.set(url, { content, lastFetched: Date.now() });
    return content;
  }

  private removeDoc(url: string): void {
    const terms = this.docTerms.get(url);
    if (!terms) return;

    for (const term of terms) {
      const postings = this.invertedIndex.get(term);
      if (!postings) continue;
      postings.delete(url);
      if (postings.size === 0) {
        this.invertedIndex.delete(term);
      }
    }

    this.docTerms.delete(url);
    this.docIndexedAt.delete(url);
  }

  async indexDocument(url: string, forceRefresh = false): Promise<void> {
    const content = await this.ensureContent(url, forceRefresh);
    const words = content.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

    const counts = new Map<string, number>();
    for (const word of words) {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }

    this.removeDoc(url);

    for (const [term, count] of counts) {
      const postings = this.invertedIndex.get(term) ?? new Map<string, number>();
      postings.set(url, count);
      this.invertedIndex.set(term, postings);
    }

    this.docTerms.set(url, new Set(counts.keys()));
    this.docIndexedAt.set(url, Date.now());
  }

  search(
    query: string,
    limit = 10,
    restrictToUrls?: Set<string>
  ): Array<{ url: string; score: number }> {
    const terms = query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    const scores = new Map<string, number>();

    for (const term of terms) {
      const docs = this.invertedIndex.get(term);
      if (!docs) continue;

      for (const [url, count] of docs) {
        if (restrictToUrls && !restrictToUrls.has(url)) continue;
        scores.set(url, (scores.get(url) ?? 0) + count);
      }
    }

    return Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([url, score]) => ({ url, score }));
  }

  getIndexedAt(url: string): number | undefined {
    return this.docIndexedAt.get(url);
  }
}

export const contentIndex = ContentIndex.getInstance();
