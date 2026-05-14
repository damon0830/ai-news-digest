import type { SourceConfig } from "./types.js";

const TIMEOUT_MS = 15_000;

export async function fetchRSS(
  source: SourceConfig
): Promise<{ source: string; xml: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(source.url, { signal: controller.signal });
    if (!res.ok) {
      console.error(`  ${source.name}: HTTP ${res.status}`);
      return null;
    }
    const xml = await res.text();
    return { source: source.name, xml };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  ${source.name}: ${msg}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchAll(
  sources: SourceConfig[]
): Promise<{ source: string; xml: string }[]> {
  console.log(`正在抓取 ${sources.length} 个 RSS 源...\n`);

  const results = await Promise.all(sources.map(fetchRSS));

  const valid = results.filter((r): r is { source: string; xml: string } => r !== null);

  const failed = results.length - valid.length;
  console.log(`\n抓取完成: ${valid.length} 成功, ${failed} 失败\n`);

  return valid;
}
