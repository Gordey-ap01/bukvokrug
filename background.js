"use strict";

// Keep the original file in IndexedDB. Only the small display preferences go in localStorage.
function openBackgroundStore() {
  return new Promise((resolve,reject) => {
    const request = indexedDB.open("bukvokrug-media",1);
    request.onupgradeneeded = () => request.result.createObjectStore("background");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function backgroundRecord(operation,file) {
  const db = await openBackgroundStore();
  try {
    return await new Promise((resolve,reject) => {
      const tx = db.transaction("background",operation === "read" ? "readonly" : "readwrite");
      const store = tx.objectStore("background");
      let request;
      if (operation === "read") request = store.get("file");
      else if (operation === "save") request = store.put(file,"file");
      else request = store.delete("file");
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(tx.error || request.error);
    });
  } finally {db.close();}
}

function decodeBackdrop(file) {
  const video = file.type.startsWith("video/") || (!file.type && /\.(mp4|mov|webm|m4v|ogv)$/i.test(file.name));
  const node = document.createElement(video ? "video" : "img");
  if (video) {
    node.muted = node.defaultMuted = node.loop = node.playsInline = true;
    node.preload = "auto";
  } else {node.alt = "";}
  const url = URL.createObjectURL(file);
  const ready = video ? "loadeddata" : "load";
  return new Promise((resolve,reject) => {
    const finish = ok => {
      clearTimeout(timer);
      node.removeEventListener(ready,loaded);
      node.removeEventListener("error",failed);
      if (ok) resolve({node,url,name:file.name});
      else {URL.revokeObjectURL(url);node.removeAttribute("src");reject(new Error("unsupported media"));}
    };
    const loaded = () => finish(true);
    const failed = () => finish(false);
    const timer = setTimeout(failed,45000);
    node.addEventListener(ready,loaded);
    node.addEventListener("error",failed);
    node.src = url;
  });
}

function createStageStyle(savedStyle,onChange,warn,sharedView = false) {
  const byId = id => document.getElementById(id);
  const prefs = savedStyle || {};
  const color = (value,fallback) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const light = value => Number.isFinite(value) ? Math.min(175,Math.max(25,value)) : 100;
  const sceneName = name => ["woodland","sea","meadow","winter"].includes(name) ? name : "woodland";
  const value = {
    scene:sceneName(prefs.scene),
    type:["landscape","solid","media"].includes(prefs.type) ? prefs.type : "landscape",
    inkColor:color(prefs.inkColor,"#332b42"),paperColor:color(prefs.paperColor,"#faf9f5"),
    inkLight:light(prefs.inkLight),paperLight:light(prefs.paperLight)
  };
  const backdrop = byId("backdrop"), reader = byId("reader"), mediaInfo = byId("mediaInfo");
  let current = null, generation = 0, wantsPlayback = false, writeQueue = Promise.resolve(), pending = false;
  function setPlaying(playing) {
    wantsPlayback = playing;
    const video = current?.node;
    if (video?.tagName !== "VIDEO") return;
    if (playing && value.type === "media") {
      if (video.paused) video.play().catch(error => {
        if (error.name === "NotAllowedError" && current?.node === video) {
          reader.dispatchEvent(new Event("playbackgesture"));warn("Нажмите «Начать», чтобы запустить видео.");return;
        }
        if (error.name !== "AbortError" && current?.node === video) warn("Браузер не смог запустить видео. Попробуйте другой файл.");
      });
    } else video.pause();
  }
  function display() {
    backdrop.dataset.bg = value.type;
    backdrop.dataset.scene = value.scene;
    byId("scenes").hidden = value.type !== "landscape";
    byId("scenes").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed",b.dataset.scene === value.scene));
    reader.style.setProperty("--ink-color",value.inkColor);
    reader.style.setProperty("--paper-color",value.paperColor);
    reader.style.setProperty("--ink-light",value.inkLight/100);
    reader.style.setProperty("--paper-light",value.paperLight/100);
    for (const id of ["inkColor","paperColor","inkLight","paperLight"]) byId(id).value = value[id];
    for (const id of ["inkLight","paperLight"]) {
      byId(id+"Out").textContent = value[id]+" %";
      byId(id).setAttribute("aria-valuetext",value[id]+" %");
      byId(id).style.setProperty("--fill",100*(value[id]-25)/150+"%");
    }
    byId("backdropTypes").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed",b.dataset.bg === value.type));
    byId("mediaControls").hidden = value.type !== "media";
    byId("chooseMedia").textContent = current ? "Заменить файл" : "Выбрать файл";
    byId("removeMedia").hidden = !current;
    mediaInfo.textContent = current?.name || "Изображение или видео с устройства";
    setPlaying(wantsPlayback);
    reader.dispatchEvent(new Event("stylechange"));
  }
  function replaceMedia(media) {
    if (current) {
      if (current.node.tagName === "VIDEO") current.node.pause();
      current.node.removeAttribute("src");
      if (current.node.tagName === "VIDEO") current.node.load();
      URL.revokeObjectURL(current.url);
    }
    current = media;
    backdrop.replaceChildren(...(media ? [media.node] : []));
  }
  function queueWrite(operation,file) {
    const ticket = generation;
    writeQueue = writeQueue.then(() => backgroundRecord(operation,file)).catch(() => {
      if (ticket === generation) warn(operation === "save" ? "Фон открыт для занятия. Браузеру не удалось сохранить файл после перезагрузки." : "Браузеру не удалось удалить сохранённый фон.");
    });
  }
  async function loadFile(file,ticket,restore) {
    pending = true;
    let result;
    try {result = await decodeBackdrop(file);} catch {
      if (ticket === generation) {pending = false;display();warn("Этот файл не открылся. Выберите изображение или видео в формате, который поддерживает браузер.");}
      return;
    }
    if (ticket !== generation) {URL.revokeObjectURL(result.url);return;}
    pending = false;replaceMedia({...result,file});
    if (!restore) queueWrite("save",file);
    display();
  }
  byId("scenes").onclick = e => {
    const choice = e.target.closest("button[data-scene]");
    if (!choice) return;
    value.scene = sceneName(choice.dataset.scene);
    display();onChange();
  };
  byId("backdropTypes").onclick = e => {
    const choice = e.target.closest("button[data-bg]");
    if (!choice) return;
    value.type = choice.dataset.bg;
    display();onChange();
    if (value.type === "media" && !current) byId("mediaFile").click();
  };
  for (const id of ["inkColor","paperColor","inkLight","paperLight"]) {
    byId(id).oninput = e => {
      value[id] = id.endsWith("Light") ? +e.target.value : e.target.value;
      if (id === "paperColor") value.type = "solid";
      display();onChange();
    };
  }
  byId("chooseMedia").onclick = () => byId("mediaFile").click();
  byId("mediaFile").onchange = e => {
    const file = e.target.files[0];e.target.value = "";
    if (!file) return;
    mediaInfo.textContent = "Открываем файл…";
    loadFile(file,++generation,false);
  };
  byId("removeMedia").onclick = () => {
    generation++;pending = false;replaceMedia(null);value.type = "solid";queueWrite("remove");
    display();onChange();
  };
  display();
  const restoreTicket = generation;
  if (!sharedView) backgroundRecord("read").then(file => {
    if (file instanceof Blob && restoreTicket === generation) return loadFile(file,restoreTicket,true);
  }).catch(() => {
    if (value.type === "media" && generation === restoreTicket) mediaInfo.textContent = "Выберите файл заново, чтобы восстановить фон.";
  });
  async function applyShared(style,file) {
    generation++;pending = false;
    let media;
    try {media = file ? await decodeBackdrop(file) : null;} catch {throw new Error("Браузер планшета не смог открыть фон. Попробуйте обновить браузер или выберите другой формат фона на компьютере.");}
    replaceMedia(media ? {...media,file} : null);
    for (const key of Object.keys(value)) value[key] = key === "scene" ? sceneName(style.scene) : style[key];
    display();
  }
  function selectedFile() {
    if (value.type !== "media") return null;
    if (pending) throw new Error("Фон ещё открывается. Подождите и повторите.");
    if (!current?.file) throw new Error("Сначала выберите файл для фона или переключитесь на пейзаж или цвет.");
    return current.file;
  }
  return {value,setPlaying,applyShared,selectedFile};
}
