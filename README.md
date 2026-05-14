# AI News Digest

从多个 RSS 源抓取 AI 新闻，生成 Markdown 日报。

## 数据源

- TechCrunch AI
- The Verge AI
- Hacker News (AI 相关热门)

## 快速开始

```bash
npm install
npm start
```

## 用法

```bash
# 默认抓取最近 24 小时
npx tsx src/index.ts

# 自定义时间窗口（小时）
npx tsx src/index.ts --hours 48
```

日报输出到 `output/ai-news-<timestamp>.md`。
