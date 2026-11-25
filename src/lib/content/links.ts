export function deeperUrl(link: { query: string; site: "youtube" | "web" }): string {
  const q = encodeURIComponent(link.query);
  return link.site === "youtube"
    ? `https://www.youtube.com/results?search_query=${q}`
    : `https://www.google.com/search?q=${q}`;
}
