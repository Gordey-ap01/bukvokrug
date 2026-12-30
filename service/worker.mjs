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
function decodeKey(text) {
  return Uint8Array.from(atob(text.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
}
async function verifyPublication(request,id,revision) {
  const proof = /^([\w-]{87})\.([\w-]{86})\.([a-f0-9]{64})$/.exec(request.headers.get("X-Lesson-Proof") || "");
  if (!proof || !/^(?:new|[a-f0-9]{32})$/.test(revision)) return null;
  try {
    const raw = decodeKey(proof[1]);
    const fingerprint = new Uint8Array(await crypto.subtle.digest("SHA-256",raw));
    if (Array.from(fingerprint,b=>b.toString(16).padStart(2,"0")).join("") !== id) return null;
    const key = await crypto.subtle.importKey("raw",raw,{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
    const message = new TextEncoder().encode(["bukvokrug-live-v1",id,revision,proof[3]].join("\n"));
    return await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},key,decodeKey(proof[2]),message) ? proof[3] : null;
  } catch {return null;}
}
export default {
  async fetch(request,env,ctx) {
    const url = new URL(request.url);
    if(url.pathname==="/games/hare" || url.pathname.startsWith("/games/hare/")) return Response.redirect("https://gordey-ap01.github.io/bukvokrug"+url.pathname+(url.pathname==="/games/hare"?"/":"")+url.search,302);
    if(url.pathname==="/games") return Response.redirect(new URL("/games/",url).href,301);
    const workshop=url.pathname==="/games/" || url.pathname==="/games/index.html";
    if (workshop || url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(request.method==="HEAD" ? null : (workshop?WORKSHOP_HTML:APP_HTML),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache","Referrer-Policy":"no-referrer"}});
    }
    if (["/games/handbook.pdf","/games/print.pdf","/games/Gordey_ap01.zip"].includes(url.pathname)) {
      return Response.redirect("https://gordey-ap01.github.io/bukvokrug"+url.pathname,302);
    }
    const origin = request.headers.get("Origin");
    const headers = new Headers({"Vary":"Origin","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Content-Type":"application/octet-stream"});
    if (origins.has(origin)) headers.set("Access-Control-Allow-Origin",origin);
    const reply = (status,body=null) => new Response(body,{status,headers});
    if (!url.pathname.startsWith(api)) return reply(404);
    if (request.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods","GET, HEAD, POST, OPTIONS");
      headers.set("Access-Control-Allow-Headers","Content-Type, X-Lesson-Proof, X-Lesson-Revision");
      return reply(204);
    }
    const now = Date.now();
    const live = /^\/api\/lessons\/live\/([a-f0-9]{64})$/.exec(url.pathname);
    if (request.method === "POST" && (url.pathname === api || live)) {
      if (!origins.has(origin)) return reply(403);
      if (request.headers.get("Content-Type")?.split(";")[0] !== "application/octet-stream") return reply(415);
      const length = Number(request.headers.get("Content-Length"));
      if (!Number.isSafeInteger(length) || length < 32) return reply(400);
      if (length > MAX_BYTES) return reply(413);
      let conditions;
      if (live) {
        const revision = request.headers.get("X-Lesson-Revision");
        const checksum = await verifyPublication(request,live[1],revision);
        if (!checksum) return reply(403);
        const onlyIf = new Headers(revision === "new" ? {"If-None-Match":"*"} : {"If-Match":'"'+revision+'"'});
        conditions = {sha256:checksum,onlyIf};
      }
      if (!await reserveUpload(env.BUCKET,length,now)) return reply(429);
      if (live) {
        const object = await env.BUCKET.put("permanent/"+live[1],request.body,conditions);
        if (!object) return reply(409);
        headers.set("Content-Type","application/json");
        return reply(200,JSON.stringify({revision:object.etag}));
      }
      const id = now+"-"+crypto.randomUUID();
      await env.BUCKET.put("lesson/"+id,request.body);
      ctx.waitUntil(pruneExpired(env.BUCKET,now));
      headers.set("Content-Type","application/json");
      return reply(201,JSON.stringify({id,expires:now+RETENTION}));
    }
    const match = /^\/api\/lessons\/(\d{13}-[a-f0-9-]{36})$/.exec(url.pathname);
    if ((!match && !live) || !["GET","HEAD"].includes(request.method)) return reply(404);
    if (match && Number(match[1].slice(0,13))+RETENTION <= now) return reply(410);
    const key = live ? "permanent/"+live[1] : "lesson/"+match[1];
    const object = request.method === "HEAD" ? await env.BUCKET.head(key) : await env.BUCKET.get(key);
    if (!object) return reply(404);
    headers.set("Access-Control-Expose-Headers","X-Lesson-Revision");
    headers.set("X-Lesson-Revision",object.etag);
    headers.set("Content-Length",String(object.size));
    return reply(200,request.method==="HEAD" ? null : object.body);
  }
};
