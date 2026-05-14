import type { Article } from "./types.js";

export function filterRecent(articles: Article[], hours: number): Article[] {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return articles.filter((a) => a.pubDate.getTime() >= cutoff);
}

export function sortByDate(articles: Article[]): Article[] {
  return articles.toSorted((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}
