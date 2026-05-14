import Parser from "rss-parser";
import type { Article } from "./types.js";

const parser = new Parser();

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&[^;]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stripHnrssMeta(text: string): string {
  // Hacker News RSS wraps metadata like "Article URL: ... Comments URL: ... Points: ..."
  return text
    .replace(/^Article URL:\s*\S+/i, "")
    .replace(/Comments URL:\s*\S+/gi, "")
    .replace(/Points:\s*\d+/gi, "")
    .replace(/# Comments:\s*\d+/gi, "")
    .replace(/^\s*[-–—|]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(text: string, maxLen = 100): string {
  const cleaned = stripHtml(text);
  const meaningful = stripHnrssMeta(cleaned);
  if (!meaningful) return "";
  if (meaningful.length <= maxLen) return meaningful;
  return meaningful.slice(0, maxLen).replace(/\s+\S*$/, "") + "…";
}

export async function parseFeed(
  xml: string,
  source: string
): Promise<Article[]> {
  const feed = await parser.parseString(xml);

  return (feed.items || []).map((item) => {
    const raw =
      item.contentSnippet || item.content || item.summary || "";
    return {
      title: stripHtml(item.title || "无标题"),
      link: item.link || "",
      pubDate: new Date(item.pubDate || Date.now()),
      source,
      description: truncate(raw, 100),
    };
  });
}
