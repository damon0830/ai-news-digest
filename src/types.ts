export interface Article {
  title: string;
  link: string;
  pubDate: Date;
  source: string;
  description: string;
}

export interface SourceConfig {
  name: string;
  url: string;
}
