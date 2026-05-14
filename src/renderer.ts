import type { Article } from "./types.js";

function formatTime(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDate(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function renderMarkdown(articles: Article[], hours: number): string {
  const today = new Date();
  const sourceNames = [...new Set(articles.map((a) => a.source))];

  let md = `# AI 新闻日报 — ${formatDate(today)}\n\n`;

  // 统计
  md += `> 共收录 **${articles.length}** 篇文章，来自 ${sourceNames.length} 个源：${sourceNames.join("、")}，时间窗口 ${hours}h\n\n`;
  md += `---\n\n`;

  // 按来源分组
  const grouped = new Map<string, Article[]>();
  for (const a of articles) {
    const list = grouped.get(a.source) || [];
    list.push(a);
    grouped.set(a.source, list);
  }

  for (const [source, items] of grouped) {
    md += `## ${source}（${items.length} 篇）\n\n`;
    for (const item of items) {
      md += `- [${item.title}](${item.link}) — ${formatTime(item.pubDate)}\n`;
      if (item.description) {
        md += `  > ${item.description}\n`;
      }
      md += "\n";
    }
  }

  if (articles.length === 0) {
    md += `今日无新文章。\n`;
  }

  md += `---\n\n`;
  md += `*报告生成时间: ${formatTime(today)}*\n`;

  return md;
}
