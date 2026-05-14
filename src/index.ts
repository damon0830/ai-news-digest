import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SOURCES } from "./sources.js";
import { fetchAll } from "./fetcher.js";
import { parseFeed } from "./parser.js";
import { summarizeArticles } from "./summarizer.js";
import { filterRecent, sortByDate } from "./filter.js";
import { renderMarkdown } from "./renderer.js";
import type { Article } from "./types.js";

function parseArgs(): { hours: number } {
  const args = process.argv.slice(2);
  const hoursFlag = args.findIndex((a) => a === "--hours" || a === "-h");
  let hours = 24;
  if (hoursFlag !== -1 && args[hoursFlag + 1]) {
    hours = parseInt(args[hoursFlag + 1], 10) || 24;
  }
  return { hours };
}

async function main() {
  const { hours } = parseArgs();
  console.log(`AI 新闻日报 — 抓取最近 ${hours} 小时的文章\n`);

  const rawFeeds = await fetchAll(SOURCES);

  const articles: Article[] = [];
  for (const { source, xml } of rawFeeds) {
    const parsed = await parseFeed(xml, source);
    console.log(`  ${source}: 解析 ${parsed.length} 篇`);
    articles.push(...parsed);
  }

  console.log(`\n共解析 ${articles.length} 篇，开始 AI 摘要...\n`);
  const summarized = await summarizeArticles(articles);

  const recent = filterRecent(summarized, hours);
  const sorted = sortByDate(recent);

  console.log(`\n过滤后(${hours}h): ${sorted.length} 篇`);

  const outDir = join(process.cwd(), "output");
  if (!existsSync(outDir)) {
    mkdirSync(outDir, { recursive: true });
  }

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .slice(0, 19);
  const filename = `ai-news-${timestamp}.md`;
  const filepath = join(outDir, filename);

  const markdown = renderMarkdown(sorted, hours);
  writeFileSync(filepath, markdown, "utf-8");

  console.log(`\n日报已生成: ${filepath}`);
}

main().catch((err) => {
  console.error("运行失败:", err);
  process.exit(1);
});
