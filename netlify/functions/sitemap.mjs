// Real /sitemap.xml: the site's static pages (from sitemap-static.xml) plus /blog and
// every article in the Supabase "articles" table, generated on each request.
import { readFileSync } from "node:fs";

const SITE = "https://supportflow.work";
const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const iso = (v) => { if (!v) return null; const s = String(v); const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z"); return isNaN(d) ? null : d.toISOString(); };

function staticUrls() {
  try {
    const xml = readFileSync(new URL("../../sitemap-static.xml", import.meta.url), "utf8");
    return (xml.match(/<url>[\s\S]*?<\/url>/g) || []).filter((b) => !/<loc>[^<]*\/blog(\/|<)/.test(b));
  } catch { return []; }
}

export default async () => {
  let rows = [];
  const u = process.env.SUPABASE_URL, k = process.env.SUPABASE_SERVICE_KEY;
  if (u && k) {
    try {
      const r = await fetch(`${u}/rest/v1/articles?select=slug,updated_at,published_at&slug=not.is.null&order=published_at.desc.nullslast&limit=5000`, { headers: { apikey: k, Authorization: `Bearer ${k}` } });
      if (r.ok) rows = await r.json();
    } catch { /* fall through with static pages only */ }
  }
  const newest = rows.map((a) => iso(a.updated_at || a.published_at)).filter(Boolean).sort().pop();
  const blog = `<url><loc>${SITE}/blog</loc>${newest ? `<lastmod>${newest}</lastmod>` : ""}<changefreq>daily</changefreq><priority>0.7</priority></url>`;
  const arts = rows.map((a) => { const m = iso(a.updated_at || a.published_at); return `<url><loc>${SITE}/blog/${x(encodeURIComponent(a.slug))}</loc>${m ? `<lastmod>${m}</lastmod>` : ""}</url>`; });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...staticUrls(), blog, ...arts].join("\n")}\n</urlset>\n`;
  return new Response(xml, { status: 200, headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
};
