import { SITE_NAME } from "./brand";

export function pageMeta(title: string, description: string, opts: { image?: string; type?: string; noindex?: boolean } = {}) {
  const full = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const meta: Array<Record<string, string>> = [
    { title: full },
    { name: "description", content: description },
    { property: "og:title", content: full },
    { property: "og:description", content: description },
    { property: "og:type", content: opts.type ?? "website" },
    { property: "og:site_name", content: SITE_NAME },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: full },
    { name: "twitter:description", content: description },
  ];
  if (opts.image) meta.push({ property: "og:image", content: opts.image }, { name: "twitter:image", content: opts.image });
  if (opts.noindex) meta.push({ name: "robots", content: "noindex" });
  return meta;
}
