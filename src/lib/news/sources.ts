export type Source = { name: string; kind: "rss" | "hn"; url: string };

export const SOURCES: Source[] = [
  { name: "Hacker News", kind: "hn", url: "https://hn.algolia.com/api/v1/search?tags=front_page" },
  { name: "arXiv eess.SP", kind: "rss", url: "https://rss.arxiv.org/rss/eess.SP" },
  { name: "arXiv eess.SY", kind: "rss", url: "https://rss.arxiv.org/rss/eess.SY" },
  { name: "arXiv cs.AI", kind: "rss", url: "https://rss.arxiv.org/rss/cs.AI" },
  { name: "arXiv cs.AR", kind: "rss", url: "https://rss.arxiv.org/rss/cs.AR" },
  { name: "IEEE Spectrum", kind: "rss", url: "https://spectrum.ieee.org/feeds/feed.rss" },
  { name: "MIT Technology Review", kind: "rss", url: "https://www.technologyreview.com/feed/" },
  { name: "Ars Technica", kind: "rss", url: "https://feeds.arstechnica.com/arstechnica/index" },
  { name: "Quanta Magazine", kind: "rss", url: "https://www.quantamagazine.org/feed/" },
  { name: "Times of Israel Tech", kind: "rss", url: "https://www.timesofisrael.com/tech-israel/feed/" },
];
