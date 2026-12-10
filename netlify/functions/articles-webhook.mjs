// Receives articles from GrandRanker. Auth: X-API-Key must equal GRANDRANKER_SECRET.
// Stores only the columns the "articles" table has; every other payload field is ignored.
import { timingSafeEqual } from "node:crypto";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB (Netlify's own function request limit is lower, about 6 MB)
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const str = (v) => (v == null ? null : String(v));
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Math.round(Number(v)) : null);
const ts = (v) => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d.toISOString(); };
const jsonVal = (v) => { if (v == null) return null; if (typeof v === "string") { try { return JSON.parse(v); } catch { return null; } } return v; };

function keyOk(given, secret) {
  if (!secret || !given) return false;
  const a = Buffer.from(String(given)), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function rowFrom(a) {
  return {
    external_id: str(a.id),
    title: str(a.title),
    slug: str(a.slug),
    content_html: str(a.content_html),
    content_markdown: str(a.content_markdown),
    meta_title: str(a.meta_title),
    meta_description: str(a.meta_description),
    subtitle: str(a.subtitle),
    category: str(a.category),
    author_name: str(a.author_name),
    image_url: str(a.image_url),
    read_time: str(a.read_time),
    word_count: num(a.word_count),
    tags: jsonVal(a.tags),
    faqs: jsonVal(a.faqs),
    json_ld_schema: jsonVal(a.json_ld_schema),
    language_code: str(a.language_code),
    published_at: ts(a.publish_date),
    updated_at: ts(a.updated_at) || new Date().toISOString(),
  };
}

export default async (req) => {
  if (req.method === "GET" || req.method === "HEAD") return new Response(req.method === "HEAD" ? null : "ok", { status: 200 });
  if (req.method !== "POST") return J({ error: "method" }, 405);
  if (!keyOk(req.headers.get("x-api-key"), process.env.GRANDRANKER_SECRET)) return J({ error: "unauthorized" }, 401);

  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BYTES) return J({ error: "too large" }, 413);
  let raw; try { raw = await req.text(); } catch { return J({ error: "bad body" }, 400); }
  if (raw.length > MAX_BYTES) return J({ error: "too large" }, 413);
  let body; try { body = JSON.parse(raw); } catch { return J({ error: "invalid json" }, 400); }

  const u = process.env.SUPABASE_URL, k = process.env.SUPABASE_SERVICE_KEY;
  if (!u || !k) return J({ error: "storage not configured" }, 503);
  const h = { apikey: k, Authorization: `Bearer ${k}`, "Content-Type": "application/json" };

  try {
    if (body.event_type === "publish_articles") {
      const items = Array.isArray(body.data && body.data.articles) ? body.data.articles : [];
      const rows = items.map(rowFrom).filter((r) => r.external_id);
      if (rows.length) {
        const r = await fetch(`${u}/rest/v1/articles?on_conflict=external_id`, {
          method: "POST", headers: { ...h, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rows),
        });
        if (!r.ok) { console.error("articles upsert failed", r.status, (await r.text()).slice(0, 300)); return J({ error: "store failed" }, 500); }
      }
      return J({ ok: true, upserted: rows.length });
    }
    if (body.event_type === "unpublish_article") {
      const id = body.data && body.data.id;
      if (id == null || id === "") return J({ error: "missing id" }, 400);
      const r = await fetch(`${u}/rest/v1/articles?external_id=eq.${encodeURIComponent(String(id))}`, { method: "DELETE", headers: { ...h, Prefer: "return=minimal" } });
      if (!r.ok) { console.error("articles delete failed", r.status); return J({ error: "store failed" }, 500); }
      return J({ ok: true });
    }
    return J({ ok: true, ignored: body.event_type || null });
  } catch (e) {
    console.error("articles webhook error", e && e.message);
    return J({ error: "server" }, 500);
  }
};
