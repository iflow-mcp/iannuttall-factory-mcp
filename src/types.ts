export interface SitemapEntry {
  url: string;
  lastmod?: string | undefined;
  title: string;
}

export interface SearchResult extends SitemapEntry {}
