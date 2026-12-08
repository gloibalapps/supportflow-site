// Netlify runs this automatically after each successful production deploy.
// It tells IndexNow (Bing, and engines that share with it) which public pages
// exist, so new or changed guides are picked up quickly. Failures are ignored.
const KEY = "0a5ae466c4585c84ddf3ee8b2e5dab6d";
const HOST = "supportflow.work";

export default async (req) => {
  try {
    const body = await req.json().catch(() => ({}));
    const ctx = body && body.payload && body.payload.context;
    if (ctx && ctx !== "production") return new Response("skip");
    const res = await fetch(`https://${HOST}/sitemap.xml`);
    const xml = await res.text();
    const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (!urlList.length) return new Response("no urls");
    const r = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
    });
    return new Response(`indexnow ${r.status}`);
  } catch (e) {
    return new Response("indexnow error");
  }
};
