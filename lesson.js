"use strict";

const publicTrainer = "https://gordey-ap01.github.io/bukvokrug/?v=9";
const publicWorkshop = new URL("games/?v=9",publicTrainer).href;
const lessonsAPI = "https://bukvokrug-gordey-ap01.diemhuong10041998.chatgpt.site/api/lessons";
const mediaLimit = 64 * 1024 * 1024;
const headerLimit = 512 * 1024 - 32;
const sharePrefix = "#lesson=";
const isLessonLink = () => location.hash.startsWith(sharePrefix);
if (isLessonLink()) document.documentElement.classList.add("opening-lesson");

function keyToString(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
function stringToBytes(text) {
  return Uint8Array.from(atob(text.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));
}
async function encryptLesson(snapshot,file,key) {
  if (file && file.size > mediaLimit) throw new Error("Для ссылки выберите фон размером до 64 МБ.");
  const info = {...snapshot,v:1,media:file ? {name:file.name,type:file.type} : null};
  const header = new TextEncoder().encode(JSON.stringify(info));
  if (header.length > headerLimit) throw new Error("Настройки занятия превышают допустимый размер.");
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0,header.length);
  const plain = new Blob([length,header,...(file ? [file] : [])]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({name:"AES-GCM",iv},key,await plain.arrayBuffer());
  return new Blob([iv,encrypted],{type:"application/octet-stream"});
}
async function uploadLesson(url,body,headers,signal) {
  const response = await fetch(url,{method:"POST",body,headers,credentials:"omit",referrerPolicy:"no-referrer",signal});
  if (response.status === 413) throw new Error("Файл слишком большой для передачи. Выберите фон меньшего размера.");
  if (response.status === 429) throw new Error("Сегодня хранилище приняло слишком много занятий. Попробуйте позже.");
  if (response.status === 409) throw new Error("Версия уже изменилась. Откройте окно ссылки заново, чтобы опубликовать свой вариант поверх последней версии.");
  if (!response.ok) throw new Error("Не удалось сохранить занятие. Попробуйте ещё раз.");
  return response.json();
}
async function createLessonLink(snapshot,file,signal) {
  const key = await crypto.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt"]);
  const body = await encryptLesson(snapshot,file,key);
  const result = await uploadLesson(lessonsAPI,body,{},signal);
  if (!/^\d{13}-[a-f0-9-]{36}$/.test(result.id)) throw new Error("Сервис не подтвердил сохранение занятия.");
  const rawKey = new Uint8Array(await crypto.subtle.exportKey("raw",key));
  const destination=snapshot.kind==="workshop-game"?publicWorkshop:publicTrainer;
  return {link:destination+sharePrefix+"1."+result.id+"."+keyToString(rawKey),expires:result.expires};
}
// IndexedDB can retain a non-exportable signing key across restarts. A read/write
// transaction picks exactly one channel when two tabs create it simultaneously.
function authorRecord(change,channel="main") {
  return new Promise((resolve,reject) => {
    const open = indexedDB.open("bukvokrug-publisher",1);
    open.onupgradeneeded = () => open.result.createObjectStore("channels");
    open.onerror = () => reject(new Error("Браузер не смог открыть хранилище ключа. Разрешите хранение данных сайта."));
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("channels",change ? "readwrite" : "readonly");
      const store = tx.objectStore("channels"), read = store.get(channel);
      let value;
      read.onsuccess = () => {
        value = change ? change(read.result) : read.result;
        if (change && value !== read.result) store.put(value,channel);
      };
      tx.oncomplete = () => {db.close();resolve(value);};
      tx.onabort = () => {db.close();reject(new Error("Не удалось сохранить ключ управления в этом браузере."));};
    };
  });
}
async function sha256Hex(bytes) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  return Array.from(hash,b=>b.toString(16).padStart(2,"0")).join("");
}
async function getOrCreateAuthor(channel="main") {
  const existing = await authorRecord(null,channel);
  if (existing) return existing;
  const keys = await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  const publicBytes = new Uint8Array(await crypto.subtle.exportKey("raw",keys.publicKey));
  const candidate = {id:await sha256Hex(publicBytes),signingKey:keys.privateKey,publicKey:keyToString(publicBytes),
    readKey:keyToString(crypto.getRandomValues(new Uint8Array(32))),revision:null};
  return authorRecord(old=>old || candidate,channel);
}
function permanentLink(author,view="lesson") {
  // Keep the printed QR independent of frontend release numbers.
  const url = new URL(view==="game"?publicWorkshop:publicTrainer);
  url.search = "?view="+view;url.hash = "lesson=2."+author.id+"."+author.readKey;
  return url.href;
}
async function liveRevision(id,signal) {
  const r = await fetch(lessonsAPI+"/live/"+id,{method:"HEAD",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal});
  if (r.status===404) return null;
  const revision = r.headers.get("X-Lesson-Revision");
  if (!r.ok || !revision) throw new Error("Не удалось проверить опубликованную версию. Проверьте подключение к интернету.");
  return revision;
}
async function publishPermanent(author,revision,snapshot,file,signal,channel="main",fingerprint=null) {
  const key = await crypto.subtle.importKey("raw",stringToBytes(author.readKey),"AES-GCM",false,["encrypt"]);
  const body = await encryptLesson(snapshot,file,key);
  const digest = await sha256Hex(await body.arrayBuffer());
  const previous = revision || "new";
  const message = new TextEncoder().encode(["bukvokrug-live-v1",author.id,previous,digest].join("\n"));
  const signature = new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},author.signingKey,message));
  const proof = [author.publicKey,keyToString(signature),digest].join(".");
  const result = await uploadLesson(lessonsAPI+"/live/"+author.id,body,{"X-Lesson-Proof":proof,"X-Lesson-Revision":previous},signal);
  if (!/^[0-9a-f]{32}$/.test(result.revision)) throw new Error("Сервис не подтвердил обновление занятия.");
  await authorRecord(old=>old?.id===author.id ? {...old,revision:result.revision,fingerprint} : old,channel);
  return result.revision;
}
function validateLesson(info,mediaBytes) {
  const invalid = () => {throw new Error("Данные занятия повреждены или созданы в неподдерживаемой версии.");};
  if (!info || info.v !== 1 || typeof info.title !== "string" || !info.title.trim() || info.title.length>150) invalid();
  // Keep uploaded illustrations in the encrypted file, outside the small metadata header.
  if(["picture-story","window-game","workshop-game"].includes(info.kind)){
    const story=info.kind==="picture-story";
    if(info.media?.type!=="application/json" || info.media.name!==(story?"story.json":"game.json") || !mediaBytes || mediaBytes>(story?8*1024*1024:128*1024))invalid();
    return;
  }
  if (!Array.isArray(info.parts) || !info.parts.length || info.parts.length>6001 ||
      !info.parts.every(p=>typeof p === "string" && p.trim()) || info.parts.join("\n\n").length>12000) invalid();
  if (!["easy","medium","hard"].includes(info.level) || !["all","part"].includes(info.mode) ||
      typeof info.rhythm !== "boolean" || !Number.isInteger(info.page) || info.page < 0 || info.page >= info.parts.length) invalid();
  const inRange = (x,min,max) => Number.isFinite(x) && x>=min && x<=max;
  if (!inRange(info.speed,.25,2) || !inRange(info.size,24,64)) invalid();
  const style = info.style;
  if (!style || !["landscape","solid","media"].includes(style.type) || !/^#[\da-f]{6}$/i.test(style.inkColor) ||
      !/^#[\da-f]{6}$/i.test(style.paperColor) || !inRange(style.inkLight,25,175) || !inRange(style.paperLight,25,175)) invalid();
  if (!info.sizes || typeof info.sizes !== "object" || Array.isArray(info.sizes)) invalid();
  for (const [pos,scale] of Object.entries(info.sizes)) {
    if (!/^\d{1,5}\.\d{1,5}$/.test(pos) || !inRange(scale,50,200)) invalid();
  }
  if (style.type === "media") {
    if (!mediaBytes || !info.media || typeof info.media.name !== "string" || info.media.name.length>512 ||
        typeof info.media.type !== "string" || info.media.type.length>150 || mediaBytes>mediaLimit) invalid();
  } else if (mediaBytes || info.media !== null) invalid();
}
async function readLessonLink(hash,signal) {
  const live = hash.startsWith("#lesson=2.");
  const format = live ? /^#lesson=2\.([0-9a-f]{64})\.([\w-]{43})$/ : /^#lesson=1\.(\d{13}-[a-f0-9-]{36})\.([\w-]{43})$/;
  const match = format.exec(hash);
  if (!match) throw new Error("Ссылка неполная. Скопируйте её целиком или отсканируйте QR-код.");
  const r = await fetch(lessonsAPI+(live ? "/live/" : "/")+match[1],{credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",signal});
  if (r.status===404 || r.status===410) throw new Error(live ? "Постоянное занятие ещё не опубликовано или ссылка неполная." : "Занятие недоступно или срок ссылки истёк. На исходном устройстве можно создать новую ссылку.");
  if (!r.ok) throw new Error("Сервис временно недоступен. Попробуйте ещё раз.");
  if (Number(r.headers.get("Content-Length"))>mediaLimit+524288) throw new Error("Размер занятия превышает допустимый.");
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (bytes.length<32 || bytes.length>mediaLimit+524288) throw new Error("Некорректный файл занятия.");
  const raw = stringToBytes(match[2]);
  const key = await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
  let clear;
  try {clear = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.subarray(0,12)},key,bytes.subarray(12));}
  catch {throw new Error("Не удалось расшифровать занятие. Проверьте, что ссылка скопирована полностью.");}
  const headerSize = new DataView(clear).getUint32(0);
  if (headerSize>headerLimit || headerSize+4>clear.byteLength) throw new Error("Некорректный формат занятия.");
  const info = JSON.parse(new TextDecoder().decode(new Uint8Array(clear,4,headerSize)));
  const offset = headerSize+4;
  validateLesson(info,clear.byteLength-offset);
  const file = info.media ? new File([new Uint8Array(clear,offset)],info.media.name,{type:info.media.type}) : null;
  return {info,file,id:match[1],live,revision:r.headers.get("X-Lesson-Revision")};
}
function showLessonQR(canvas,link) {
  const qr = qrcode(0,"M");
  qr.addData(link,"Byte");qr.make();
  const cells = qr.getModuleCount(), pixel = 6;
  canvas.width = canvas.height = (cells+8)*pixel;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle = "#211d30";
  for(let row=0;row<cells;row++) for(let col=0;col<cells;col++) {
    if (qr.isDark(row,col)) ctx.fillRect((col+4)*pixel,(row+4)*pixel,pixel,pixel);
  }
}
