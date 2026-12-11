// Server-rendered /blog and /blog/:slug from the Supabase "articles" table.
// Anything not in that table falls through to the existing Opinly blog handler,
// which also supplies the 404 for unknown slugs.
import { shell, esc, dateLabel, handler as opinlyHandler } from "./opinly-blog.mjs";

const SITE = "https://supportflow.work";
const COLS = "external_id,title,slug,content_html,meta_title,meta_description,subtitle,category,author_name,image_url,read_time,tags,json_ld_schema,published_at,updated_at";

async function q(path) {
  const u = process.env.SUPABASE_URL, k = process.env.SUPABASE_SERVICE_KEY;
  if (!u || !k) return null;
  const r = await fetch(`${u}/rest/v1/articles?${path}`, { headers: { apikey: k, Authorization: `Bearer ${k}` } });
  if (!r.ok) return null;
  return r.json();
}

export async function handler(event) {
  const slug = (event.queryStringParameters?.slug || "").replace(/^\/+|\/+$/g, "");
  try {
    if (!slug) {
      const rows = await q(`select=slug,title,subtitle,meta_description,published_at,category,read_time&slug=not.is.null&order=published_at.desc.nullslast&limit=100`);
      if (!rows || !rows.length) return opinlyHandler(event);
      const cards = rows.map((p) => `<a class="card" href="/blog/${encodeURIComponent(p.slug)}"><span class="date">${esc(dateLabel(p.published_at))}${p.read_time ? ` · ${esc(p.read_time)}` : ""}</span><h2>${esc(p.title)}</h2><p>${esc(p.meta_description || p.subtitle || "")}</p></a>`).join("");
      return shell({
        title: "NDIS Support Worker Blog | SupportFlow",
        description: "Practical guides for independent Australian NDIS support workers covering admin, records, invoicing, notes, kilometres and running your support-work business.",
        canonical: `${SITE}/blog`,
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "CollectionPage", "@id": `${SITE}/blog#page`, url: `${SITE}/blog`, name: "NDIS Support Worker Blog", inLanguage: "en-AU", isPartOf: { "@type": "WebSite", name: "SupportFlow", url: SITE } },
            { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` }, { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` }] },
          ],
        },
        body: `<main class="wrap hero"><div class="eyebrow">SupportFlow resources</div><h1>Support worker guides</h1><div class="grid">${cards}</div></main>`,
      });
    }
    if (!slug.includes("/")) {
      const rows = await q(`select=${COLS}&slug=eq.${encodeURIComponent(slug)}&limit=1`);
      const a = rows && rows[0];
      if (a) {
        let ld = a.json_ld_schema;
        if (typeof ld === "string") { try { ld = JSON.parse(ld); } catch { ld = null; } }
        const canonical = `${SITE}/blog/${encodeURIComponent(a.slug)}`;
        const meta = [a.published_at ? dateLabel(a.published_at) : "", a.author_name || "", a.read_time || ""].filter(Boolean).map(esc).join(" · ");
        return shell({
          title: a.meta_title || `${a.title} | SupportFlow™`,
          description: a.meta_description || a.subtitle || "",
          canonical,
          ogType: "article",
          ogImage: a.image_url || undefined,
          publishedTime: a.published_at ? new Date(a.published_at + (String(a.published_at).endsWith("Z") ? "" : "Z")).toISOString() : undefined,
          modifiedTime: a.updated_at ? new Date(a.updated_at + (String(a.updated_at).endsWith("Z") ? "" : "Z")).toISOString() : undefined,
          jsonLd: ld || {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: a.title,
            description: a.meta_description || a.subtitle || undefined,
            image: a.image_url || undefined,
            datePublished: a.published_at ? new Date(a.published_at + (String(a.published_at).endsWith("Z") ? "" : "Z")).toISOString() : undefined,
            author: { "@type": "Person", name: a.author_name || "SupportFlow" },
            publisher: { "@type": "Organization", name: "SupportFlow", url: SITE },
            mainEntityOfPage: canonical,
          },
          body: `<main class="wrap post"><a class="back" href="/blog">← All articles</a><article>${a.category ? `<div class="eyebrow">${esc(a.category)}</div>` : ""}<h1>${esc(a.title)}</h1>${a.subtitle ? `<p class="lede">${esc(a.subtitle)}</p>` : ""}<div class="meta">${meta}</div><div class="content">${a.content_html || ""}</div></article></main>`,
        });
      }
    }
  } catch (e) {
    console.error("blog render error", e && e.message);
  }
  return opinlyHandler(event);
}
