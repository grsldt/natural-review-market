// New navigation: products are grouped by garment type across all brands,
// derived from the shared catalog's free-text category names.
export type Group = { slug: string; name: string; blurb: string; match: RegExp };

export const GROUPS: Group[] = [
  { slug: "sneakers", name: "Sneakers", blurb: "Runners, court classics and hype sneakers in 1:1 quality.", match: /(shoe|sneaker|boot|running|runner|trainer|saucony|sandal|ugg|birkenstock)/i },
  { slug: "tops", name: "Tops & Tees", blurb: "T-shirts, shirts, polos and jerseys.", match: /(t[\s_-]?shirt|tee|shirt|polo|jersey|top)/i },
  { slug: "knitwear", name: "Hoodies & Knits", blurb: "Hoodies, sweaters and sweatshirts.", match: /(sweat|hood|knit|pull)/i },
  { slug: "outerwear", name: "Outerwear", blurb: "Puffers, jackets and coats built for winter.", match: /(jacket|coat|puffer|parka|down|vest)/i },
  { slug: "bottoms", name: "Pants & Shorts", blurb: "Cargos, joggers, jeans and shorts.", match: /(pant|short|jean|trouser|jogger)/i },
  { slug: "sets", name: "Sets & Tracksuits", blurb: "Matching sets and tracksuits.", match: /(set|tracksuit|underwear)/i },
  { slug: "bags", name: "Bags", blurb: "Totes, crossbodies and travel bags.", match: /(bag|goyard|wallet|money)/i },
  { slug: "caps", name: "Caps", blurb: "Fitted and adjustable caps.", match: /(cap|hat|beanie)/i },
  { slug: "accessories", name: "Watches & More", blurb: "Watches, fragrance, tech and collectibles.", match: /.*/ },
];

export function groupForCategory(categoryName: string | null | undefined): Group {
  const n = categoryName ?? "";
  return GROUPS.find((g) => g.slug !== "accessories" && g.match.test(n)) ?? (GROUPS[GROUPS.length - 1] as Group);
}

export function groupBySlug(slug: string): Group | undefined {
  return GROUPS.find((g) => g.slug === slug);
}
