import OpenAI from "openai";
import type { Article } from "./types.js";
import { fallbackDescription } from "./parser.js";

const BATCH_SIZE = 10;

function buildPrompt(batch: Article[]): string {
  const items = batch
    .map((a, i) => `${i + 1}. 标题: ${a.title}\n   描述: ${a.description || "无"}`)
    .join("\n\n");

  return `你是一个AI新闻编辑。请为以下每篇文章生成一句中文摘要（20-40字），抓住核心信息。英文内容请翻译为中文表达。

${items}

请返回一个JSON字符串数组，格式：["摘要1","摘要2",...]。只返回JSON数组，不要其他内容。`;
}

function parseSummaries(text: string, count: number): string[] {
  const raw = text.replace(/```(?:json)?/g, "").trim();

  // try direct JSON parse
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr;
  } catch { /* fall through */ }

  // try to fix common JSON issues and re-parse
  const fixed = raw
    .replace(/,\s*]/g, "]")       // trailing comma
    .replace(/,\s*,/g, ",")        // double comma
    .replace(/""/g, '"');          // double-quote escapes
  try {
    const arr = JSON.parse(fixed);
    if (Array.isArray(arr)) return arr;
  } catch { /* fall through */ }

  // last resort: regex extract quoted strings
  const matches = raw.match(/"([^"]*)"/g);
  if (matches) {
    return matches.map((s) => s.slice(1, -1));
  }

  throw new Error("无法解析摘要JSON");
}

async function summarizeBatch(
  client: OpenAI,
  batch: Article[]
): Promise<string[]> {
  const res = await client.chat.completions.create({
    model: "deepseek-chat",
    messages: [{ role: "user", content: buildPrompt(batch) }],
    max_tokens: 2048,
  });

  const text = res.choices[0]?.message?.content?.trim() || "";
  return parseSummaries(text, batch.length);
}

export async function summarizeArticles(
  articles: Article[]
): Promise<Article[]> {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    console.error("未设置 DEEPSEEK_API_KEY 环境变量，使用原文截取");
    return articles.map((a) => ({ ...a, description: fallbackDescription(a.description) }));
  }

  const client = new OpenAI({ apiKey, baseURL: "https://api.deepseek.com" });
  const results: Article[] = [];

  for (let i = 0; i < articles.length; i += BATCH_SIZE) {
    const batch = articles.slice(i, i + BATCH_SIZE);
    const range = `${i + 1}-${Math.min(i + BATCH_SIZE, articles.length)}`;
    console.log(`  AI 摘要中: ${range}/${articles.length}`);

    try {
      const summaries = await summarizeBatch(client, batch);
      for (let j = 0; j < batch.length; j++) {
        results.push({
          ...batch[j],
          description: summaries[j] || batch[j].description || "",
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  摘要失败 ${range}: ${msg}`);
      for (const a of batch) {
        results.push({ ...a, description: "" });
      }
    }
  }

  return results;
}
