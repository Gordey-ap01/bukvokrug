// Gordey_ap01 · Shared lesson snapshots. The worker stores ciphertext only.
const DAY = 86400000;
const RETENTION = 90 * DAY;
const MAX_BYTES = 64 * 1024 * 1024 + 524288;
const origins = new Set(["https://gordey-ap01.github.io","https://bukvokrug-gordey-ap01.diemhuong10041998.chatgpt.site","null"]);
const api = "/api/lessons";

async function reserveUpload(bucket,bytes,now) {
  const day = Math.floor(now / DAY);
  const key = "usage/"+(day % 2);
  for (let attempt=0;attempt<5;attempt++) {
    const previous = await bucket.get(key);
    const old = previous && await previous.json();
    const usage = old?.day === day ? old : {day,bytes:0,count:0};
    if (usage.bytes+bytes > 512*1024*1024 || usage.count >= 1000) return false;
    usage.bytes += bytes;usage.count++;
    const onlyIf = new Headers(previous ? {"If-Match":previous.httpEtag} : {"If-None-Match":"*"});
    if (await bucket.put(key,JSON.stringify(usage),{onlyIf})) return true;
  }
  return false;
}
async function pruneExpired(bucket,now) {
  // IDs start with the creation timestamp; oldest objects sort first.
  const {objects} = await bucket.list({prefix:"lesson/",limit:32});
  const expired = objects.filter(o=>Number(o.key.slice(7,20))+RETENTION <= now);
  if (expired.length) await bucket.delete(expired.map(o=>o.key));
}
export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(request.method==="HEAD" ? null : APP_HTML,{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","Referrer-Policy":"no-referrer"}});
    }
    const origin = request.headers.get("Origin");
    const headers = new Headers({"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Type":"application/octet-stream"});
    if (origins.has(origin)) headers.set("Access-Control-Allow-Origin",origin);
    const reply = (status,body=null) => new Response(body,{status,headers});
    if (!url.pathname.startsWith(api)) return reply(404);
    if (request.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods","GET, POST, OPTIONS");
      headers.set("Access-Control-Allow-Headers","Content-Type");
      return reply(204);
    }
    const now = Date.now();
    if (request.method === "POST" && url.pathname === api) {
      if (!origins.has(origin)) return reply(403);
      if (request.headers.get("Content-Type")?.split(";")[0] !== "application/octet-stream") return reply(415);
      const length = Number(request.headers.get("Content-Length"));
      if (!Number.isSafeInteger(length) || length < 32) return reply(400);
      if (length > MAX_BYTES) return reply(413);
      if (!await reserveUpload(env.BUCKET,length,now)) return reply(429);
      const id = now+"-"+crypto.randomUUID();
      await env.BUCKET.put("lesson/"+id,request.body);
      ctx.waitUntil(pruneExpired(env.BUCKET,now));
      headers.set("Content-Type","application/json");
      return reply(201,JSON.stringify({id,expires:now+RETENTION}));
    }
    const match = /^\/api\/lessons\/(\d{13}-[a-f0-9-]{36})$/.exec(url.pathname);
    if (!match || request.method !== "GET") return reply(404);
    if (Number(match[1].slice(0,13))+RETENTION <= now) return reply(410);
    const object = await env.BUCKET.get("lesson/"+match[1]);
    if (!object) return reply(404);
    headers.set("Content-Length",String(object.size));
    return reply(200,object.body);
  }
};
