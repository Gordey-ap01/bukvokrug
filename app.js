"use strict";

const $ = id => document.getElementById(id);
const paths = {
  games:'<path d="M7 6h10c3 0 4 4 5 11 0 3-3 3-5 1l-2-3H9l-2 3c-2 2-5 2-5-1C3 10 4 6 7 6Z"/><path d="M6 11h4m-2-2v4m7-3h.1m2.8 2h.1"/>',
  window:'<rect x="3" y="3" width="15" height="15" rx="3"/><path d="M17 17l5 5M8 8h.1m5 0h.1m-5 5h.1m5 0h.1" stroke-width="2.6"/>',
  spiral:'<path d="M12 12c0-2 3-2 3 0 0 4-6 4-6 0 0-6 9-6 9 0 0 8-12 8-12 0C6 2 21 2 21 12c0 12-18 12-18 0 0-4 2-8 7-10"/>',
  flip:'<path d="M3 9 7 3l4 6M5 7h4m4 8 4 6 4-6m-6 2h4M3 12h18M18 4v5m-2-2 2 2 2-2M6 20v-5m-2 2 2-2 2 2"/>',
  round:'<circle cx="12" cy="12" r="9"/>',square:'<rect x="3.5" y="3.5" width="17" height="17" rx="2"/>',
  triangle:'<path d="M12 3 22 20H2Z"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  link: '<path d="m10 13 4-4m-5 7-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 0 2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 0)"/>',
  orbit: '<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-38 12 12)"/><circle cx="12" cy="12" r="2"/><path d="M6 4c2-1 5 0 8 3m4 10c1 2 0 4-2 4"/>',
  books: '<path d="M3 5h4v15H3zM9 5h4v15H9zM14.8 5.5l3.8-.9 3.2 14.6-3.8.8z"/>',
  book: '<path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 0 1 5 .4c0 1.9-2.6 2-2.6 4M12 16.8h.01"/>',
  projector: '<path d="M3 4h18M5 5v11h14V5M12 16v4m-4 1 4-2 4 2"/>',
  sliders: '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  restart: '<path d="M4 10a8 8 0 1 1 .8 7M4 4v6h6"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>', right: '<path d="m9.5 6 6 6-6 6"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>',
  play: '<path d="M6 4.8c0-1 .9-1.4 1.6-.9l12 7c.8.5.8 1.6 0 2.1l-12 7c-.7.4-1.6 0-1.6-.9z"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="m5 12 4 4L19 6"/>',
  minimize: '<path d="M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6"/>',
  edit: '<path d="m4 16 11.6-11.6a2.7 2.7 0 0 1 3.8 3.8L7.8 20 3 21zM14 6l4 4"/>'
};
function icon(name) {
  return '<svg aria-hidden="true" focusable="false" class="ic '+name+'" viewBox="0 0 24 24">'+paths[name]+'</svg>';
}
document.querySelectorAll("[data-icon]").forEach(el => {el.outerHTML = icon(el.dataset.icon);});
if(location.protocol==="file:") $("workshopNav").href=publicWorkshop;

const examples = [
  {id:"forest", title:"Лесные жители", image:"hare", source:"Из видео", parts:[
    "В поле зайчик серый жил,\nПо тропинкам он кружил,\nПрыгал ловко по траве,\nСолнце грело в синеве.",
    "У пруда сидел бобёр,\nСтроил крепкий новый двор,\nВетки в воду он носил,\nДом надёжный мастерил.",
    "А в лесу медведь большой\nШёл тропинкою лесной,\nМёд душистый он искал\nИ под ёлкой сладко спал."
  ]},
  {id:"crow", title:"Ворона и пион", image:"crow", source:"Из видео", parts:[
    "Села чёрная ворона\nНа зелёный куст пиона.\nКаркнула она три раза,\nОгляделась очень важно.",
    "Ветер ветки покачал,\nЛепесток на клюв упал.\nУдивилась та ворона:\n— Что за шляпа у пиона?",
    "Покрутилась, посмотрела,\nЛепесток тихонько съела.\nИ сказала всем вокруг:\n— Очень вкусный был лопух!"
  ]},
  {id:"pencil", title:"Волшебный карандаш", image:"pencil", source:"Gordey_ap01", parts:[
    "Карандаш бежит по строчке,\nНа полях растут цветочки.\nРядом я рисую дом,\nКот уснул под тем окном."
  ]}
];
const storageKey = "bukvokrug.v1";
function readData() {
  try {return JSON.parse(localStorage.getItem(storageKey)) || {};} catch {return {};}
}
const sharedView = isLessonLink();
const saved = sharedView ? {} : readData();
function validCustom(t) {
  return t && typeof t.id === "string" && t.id.startsWith("own-") && typeof t.title === "string" && t.title.trim()
    && Array.isArray(t.parts) && t.parts.length && t.parts.every(p => typeof p === "string" && p.trim()) && t.parts.join("\n\n").length <= 12000;
}
let customs = Array.isArray(saved.customs) ? saved.customs.filter(validCustom) : [];
const allTexts = () => [...examples, ...customs];
const levels = {easy:{speed:0.5,spread:0.07},medium:{speed:1,spread:0.14},hard:{speed:1.5,spread:0.21}};
let story = allTexts().find(t => t.id === saved.story) || examples[0];
let level = Object.hasOwn(levels,saved.level) ? saved.level : "medium";
let speed = Number.isFinite(saved.speed) ? Math.min(2,Math.max(.25,saved.speed)) : levels[level].speed;
let size = Number.isFinite(saved.size) ? Math.min(64,Math.max(24,saved.size)) : 40;
let rhythm = saved.rhythm !== false;
let mode = saved.mode === "all" ? "all" : "part";
let page = 0, playing = false, projected = false, frame = 0, previousTime = null, clock = 0, editing = null;
let hideTimer, noticeTimer, groups = [], observer;
const letterSizes = saved.letterSizes && typeof saved.letterSizes === "object" ? saved.letterSizes : {};
const stageStyle = createStageStyle(saved.style,persist,notify,sharedView);
let exercise=exerciseOptions(saved.exercise);
const spiral=createSpiral($("spiralCanvas"),openLetterEditor);
$("reader").addEventListener("stylechange",()=>spiral.recolor(stageStyle.value.inkColor));
let travel=0;
let letterChoices = [], chosenLetter = 0;
function notify(message) {
  clearTimeout(noticeTimer);
  $("notice").textContent = message;
  noticeTimer = setTimeout(() => {$("notice").textContent = "";}, 4500);
}
function persist() {
  if (sharedView) return false;
  try {localStorage.setItem(storageKey,JSON.stringify({customs,story:story.id,level,speed,size,rhythm,mode,exercise,letterSizes,style:stageStyle.value}));return true;}
  catch {return false;}
}
function partCount(n) {
  const mod = n % 100;
  const word = mod >= 11 && mod <= 14 ? "строф" : n % 10 === 1 ? "строфа" : [2,3,4].includes(n % 10) ? "строфы" : "строф";
  return n+" "+word;
}
function renderCards() {
  const cards = document.createDocumentFragment();
  for (const t of allTexts()) {
    const active = t.id === story.id;
    const card = document.createElement("article");
    card.className = "card"+(active ? " chosen" : "");
    const btn = document.createElement("button");
    btn.className = "pick";
    btn.innerHTML = '<img class="pic" alt=""><span class="cardinfo"><span><span class="cardname"></span><span class="cardmeta"></span></span><span class="'+(active ? "cardcheck" : "cardopen")+'">'+icon(active ? "check" : "right")+'</span></span>';
    btn.querySelector("img").src = "assets/"+(t.id.startsWith("own-") ? "pencil" : t.image)+".webp";
    btn.querySelector(".cardname").textContent = t.title;
    btn.querySelector(".cardmeta").textContent = (t.source || "Мой текст")+" · "+partCount(t.parts.length);
    btn.setAttribute("aria-label","Читать «"+t.title+"»"+(active ? ", выбранный текст" : ""));
    btn.onclick = () => selectStory(t);
    card.append(btn);
    if (t.id.startsWith("own-")) {
      const edit = document.createElement("button");
      edit.className = "editcard iconbtn";edit.innerHTML = icon("edit");
      edit.setAttribute("aria-label","Редактировать «"+t.title+"»");edit.title = "Редактировать текст";
      edit.onclick = () => openEditor(t);card.append(edit);
    }
    cards.append(card);
  }
  $("cards").replaceChildren(cards);
}
function selectStory(t) {
  playing = false;story = t;page = 0;
  if (location.hash !== "#trainer") location.hash = "trainer";
  renderVerse();renderCards();persist();window.scrollTo(0,0);
}
function syncExercise() {
  const {kind,position,drift}=exercise;
  [$("heading").textContent,$("instruction").textContent]=exerciseHeadings[kind];
  $("reader").dataset.exercise=kind;
  $("spiralField").hidden=kind!=="spiral";
  $("pageScroll").hidden=kind==="spiral";
  $("pageScroll").classList.toggle("moving",kind==="flip" && exercise.flow!=="still");
  $("motionPanel").querySelectorAll("[data-for]").forEach(el=>el.hidden=el.dataset.for!==kind);
  for (const key of ["kind","shape","direction","position","flow"]) {
    $("trainerView").querySelectorAll("button[data-"+key+"]").forEach(button=>{
      button.setAttribute("aria-pressed",button.dataset[key]===String(exercise[key]) && !(key==="position" && drift));
    });
  }
  for (const key of ["drift","upside","bottomFirst","backwards","mirror"]) $(key).checked=exercise[key];
  $("positionName").textContent=drift ? "По всему холсту" : placements[position];
  document.querySelector('label[for="speed"]').textContent=kind==="spin" ? "Скорость вращения" : "Скорость";
  $("speed").closest(".rangeblock").hidden=kind==="flip" && exercise.flow==="still";
}
function syncSettings() {
  $("levels").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed",b.dataset.level === level));
  $("speed").value = speed;$("size").value = size;$("rhythm").checked = rhythm;$("displayMode").value = mode;
  $("speedOut").textContent = speed.toLocaleString("ru-RU")+"×";$("sizeOut").textContent = Math.round(size/40*100)+" %";
  $("speed").setAttribute("aria-valuetext",$("speedOut").textContent);
  $("size").setAttribute("aria-valuetext",$("sizeOut").textContent);
  for (const el of [$("speed"),$("size")]) el.style.setProperty("--fill",100*(el.value-el.min)/(el.max-el.min)+"%");
  $("verse").style.setProperty("--letter-size",size+"px");$("verse").style.setProperty("--size-ratio",size/40);
}
function syncTransport() {
  $("play").innerHTML = icon(playing ? "pause" : "play")+"<span>"+(playing ? "Пауза" : clock ? "Продолжить" : "Начать")+"</span>";
  $("prev").disabled = page === 0 || mode === "all";
  $("next").disabled = page === story.parts.length-1 || mode === "all";
  $("prev").hidden = $("next").hidden = mode === "all";
  $("pageLabel").textContent = mode === "all" ? "Весь текст" : (page+1)+" из "+story.parts.length;
  $("currentTitle").textContent = story.title;
}
function randomSeed(seed) {
  return function() {seed = (Math.imul(seed,1664525)+1013904223) >>> 0;return seed/4294967296;};
}
function paint(letter,dt) {
  const spread = levels[level].spread;
  const pace = rhythm ? letter.rate*(1+0.38*Math.sin(clock*.85+letter.phase)) : 1;
  letter.angle = (letter.angle+dt*speed*38*pace*letter.dir)%360;
  const scale = 1+spread*(letter.scale+.16*Math.sin(clock+letter.phase));
  letter.el.style.transform = "rotate("+letter.angle.toFixed(2)+"deg) scale("+scale.toFixed(3)+")";
}
function paintVisible(dt) {
  if (exercise.kind==="spiral") {spiral.draw(dt*speed);return;}
  if (exercise.kind==="flip") {paintFlip(dt*speed);return;}
  for (const group of groups) if (group.visible) for (const letter of group.letters) paint(letter,dt);
}
function paintFlip(delta) {
  const verse=$("verse"), viewport=$("pageScroll");
  let shift=0;
  if (exercise.flow!=="still") {
    const height=viewport.clientHeight, block=verse.offsetHeight;
    const down=exercise.flow==="down";
    const start=down ? Math.min((height-block)/2,height-block-12) : Math.max(12,(height-block)/2);
    travel+=delta*size*.86;
    const cycle=height+block;
    if (cycle) shift=down ? (start+block+travel)%cycle-block : height-(height-start+travel)%cycle;
  }
  verse.style.transform="translateY("+shift+"px) rotate("+(exercise.upside ? 180 : 0)+"deg) scaleX("+(exercise.mirror ? -1 : 1)+")";
}
const resizeFlip=new ResizeObserver(()=>{if (exercise.kind==="flip") paintFlip(0);});
resizeFlip.observe($("pageScroll"));resizeFlip.observe($("verse"));
function tick(time) {
  if (!playing) return;
  const dt = previousTime === null ? 0 : Math.min(.09,(time-previousTime)/1000);
  previousTime = time;clock += dt;
  paintVisible(dt);
  frame = requestAnimationFrame(tick);
}
function schedule() {
  cancelAnimationFrame(frame);previousTime = null;
  stageStyle.setPlaying(playing && !document.hidden);
  if (playing && !document.hidden) frame = requestAnimationFrame(tick);
}
function renderVerse() {
  observer?.disconnect();groups = [];clock = 0;previousTime = null;travel=0;
  const verse = $("verse"), blocks = document.createDocumentFragment();
  verse.style.removeProperty("transform");
  const flipped=exercise.kind==="flip", spiralText=[];
  const parts = mode === "all" ? story.parts : [story.parts[page]];
  const lineHeightUnits = parts.reduce((total,part) => total + part.split("\n").length * 1.42, parts.length-1);
  verse.style.setProperty("--reading-lines",lineHeightUnits);
  const spoken = document.createElement("span");
  spoken.className = "sr";spoken.textContent = parts.join("\n\n");blocks.append(spoken);
  for (const [index,part] of parts.entries()) {
    const partIndex = mode === "all" ? index : page;
    const random = randomSeed(3191+partIndex*541+part.length);
    let position = 0;
    const block = document.createElement("div");block.className = "versepart";block.setAttribute("aria-hidden","true");
    for (const line of part.split("\n")) {
      if (spiralText.length) spiralText.push({ch:"  "});
      const row = document.createElement("div");row.className = "verseline";
      const group = {row,letters:[],visible:true};
      for (const token of line.split(/(\s+)/u)) {
        if (!token || /^\s+$/u.test(token)) {
          if (exercise.kind==="spiral" && token) spiralText.push({ch:" "});
          row.append(token);continue;
        }
        const word = document.createElement("span");word.className = "word";
        for (const char of Array.from(token.normalize("NFC"))) {
          if (!/\p{L}|\p{N}/u.test(char)) {
            if (exercise.kind==="spiral") spiralText.push({ch:char});
            word.append(char);continue;
          }
          const el = document.createElement("span");el.className = "glyph";el.textContent = char;
          el.dataset.position = partIndex+"."+position++;
          const percent = letterSizes[story.id]?.[el.dataset.position];
          if (Number.isFinite(percent) && percent >= 50 && percent <= 200) el.style.fontSize = percent+"%";
          if (exercise.kind==="spin") {
            const letter = {el,angle:(random()-.5)*43,phase:random()*Math.PI*2,scale:random()*1.7-.85,rate:.54+random()*1.07,dir:random()<.5 ? -1 : 1};
            paint(letter,0);group.letters.push(letter);
          } else if (exercise.kind==="spiral") spiralText.push({ch:char,el});
          word.append(el);
        }
        if (flipped && exercise.backwards) {
          // Reverse punctuation together with the letters, keeping each letter's original ID.
          word.replaceChildren(...[...word.childNodes].reverse());
        }
        row.append(word);
      }
      if (flipped && exercise.backwards) row.replaceChildren(...[...row.childNodes].reverse());
      groups.push(group);
      if (flipped && exercise.bottomFirst) block.prepend(row); else block.append(row);
    }
    if (flipped && exercise.bottomFirst) blocks.prepend(block); else blocks.append(block);
  }
  verse.replaceChildren(blocks);$("pageScroll").scrollTop = 0;
  spiral.reset(exercise.kind==="spiral" ? exercise : null,spiralText,size,stageStyle.value.inkColor);
  $("spiralCanvas").setAttribute("aria-label",exercise.kind==="spiral" ? spoken.textContent : "");
  if (flipped) paintFlip(0);
  $("editLetter").disabled = !verse.querySelector(".glyph");
  if (exercise.kind==="spin" && window.IntersectionObserver) {
    const byRow = new Map(groups.map(g => [g.row,g]));
    observer = new IntersectionObserver(entries => {
      for (const e of entries) byRow.get(e.target).visible = e.isIntersecting;
    },{root:$("pageScroll"),rootMargin:"50px"});
    groups.forEach(g => observer.observe(g.row));
  }
  syncTransport();schedule();
}
function togglePlay() {playing = !playing;syncTransport();schedule();showControls();}
function move(by) {
  if (mode === "all") return;
  const next = Math.max(0,Math.min(story.parts.length-1,page+by));
  if (page !== next) {page = next;renderVerse();}
  showControls();
}
function showControls() {
  clearTimeout(hideTimer);$("reader").querySelector(".transport").hidden = false;
  if (projected && playing) hideTimer = setTimeout(() => {
    const bar = $("reader").querySelector(".transport");
    if (!bar.matches(":focus-within") || !document.activeElement?.matches(":focus-visible")) bar.hidden = true;
  },3200);
}
async function enterProjector(native = true) {
  projected = true;document.body.classList.add("projecting");$("reader").classList.add("projected");$("exitProjector").hidden = false;
  document.querySelectorAll(".topbar,#exercisePicker,.intro,.settings,#texts,footer").forEach(el => {el.inert = true;});
  $("pageScroll").scrollTop = 0;$(exercise.kind==="spiral" ? "spiralCanvas" : "pageScroll").focus({preventScroll:true});showControls();
  syncExpandButton();
  try {if (native && $("reader").requestFullscreen) await $("reader").requestFullscreen();} catch { /* The in-page presentation remains available. */ }
}
function syncExpandButton() {
  $("expandShared").hidden = !sharedView || !projected || !document.fullscreenEnabled || Boolean(document.fullscreenElement);
}
$("expandShared").onclick = async () => {
  try {await $("reader").requestFullscreen();} catch {notify("Браузер показывает занятие в режиме проектора.");}
  syncExpandButton();showControls();
};
function leaveProjector() {
  if (!projected) return;
  if (sharedView) {location.replace(location.href.split("#")[0]);return;}
  projected = false;document.body.classList.remove("projecting");$("reader").classList.remove("projected");$("exitProjector").hidden = true;showControls();
  document.querySelectorAll(".topbar,#exercisePicker,.intro,.settings,#texts,footer").forEach(el => {el.inert = false;});
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  $("present").focus({preventScroll:true});
}
function route() {
  const library = location.hash === "#library";
  const game = ["#tales","#window"].includes(location.hash) ? location.hash.slice(1) : "";
  $("trainerView").setAttribute("aria-labelledby",game?"bk-heading":"heading");
  if (library || game) {playing = false;schedule();syncTransport();leaveProjector();}
  document.querySelectorAll("#trainerView>.intro,#trainerView>.workspace,#texts").forEach(el=>el.hidden=!!game);
  document.querySelectorAll("#exercisePicker button").forEach(b=>b.setAttribute("aria-pressed",game ? b.dataset.game===game : b.dataset.kind===exercise.kind));
  Bukvi.open(game,allTexts());
  if(game) window.scrollTo(0,0);
  document.body.classList.toggle("library",library);$("trainerView").hidden = library;
  $("libraryTitle").textContent = library ? "Библиотека текстов" : "Тексты для занятия";$("libraryIntro").hidden = !library;
  for (const [id,current] of [["libraryNav",library],["trainerNav",!library]]) {
    if (current) $(id).setAttribute("aria-current","page");else $(id).removeAttribute("aria-current");
  }
}
function openDialog(dialog) {
  if (playing) togglePlay();
  dialog.showModal();
}
function openEditor(t) {
  editing = t?.id || null;$("editorTitle").textContent = editing ? "Редактировать текст" : "Свой текст";
  $("storyTitle").value = t?.title || "";$("storyBody").value = t?.parts.join("\n\n") || "";
  $("storyTitle").setCustomValidity("");$("storyBody").setCustomValidity("");
  openDialog($("editor"));$("storyTitle").focus();
}
function showSettings(panel) {
  for (const name of ["motion","style"]) {
    const active = name === panel, tab = $(name+"Tab");
    tab.setAttribute("aria-selected",active);
    tab.tabIndex = active ? 0 : -1;
    $(name+"Panel").hidden = !active;
  }
}
for (const name of ["motion","style"]) {
  $(name+"Tab").onclick = () => showSettings(name);
  $(name+"Tab").onkeydown = event => {
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();event.stopPropagation();
    const target = event.key === "Home" ? "motion" : event.key === "End" ? "style" : name === "style" ? "motion" : "style";
    showSettings(target);$(target+"Tab").focus();
  };
}
function showLetterChoices() {
  const el = letterChoices[chosenLetter], word = el.closest(".word");
  $("letterPrev").disabled = chosenLetter === 0;
  $("letterNext").disabled = chosenLetter === letterChoices.length-1;
  $("letterWord").replaceChildren();
  const siblings = [...word.querySelectorAll(".glyph")];
  const firstInWord = chosenLetter - siblings.indexOf(el);
  siblings.forEach((sibling,index) => {
    const button = document.createElement("button");
    button.textContent = sibling.textContent;
    button.setAttribute("aria-pressed",sibling === el);
    button.setAttribute("aria-label","Буква «"+sibling.textContent+"», "+(index+1)+" в слове");
    button.style.fontSize = (parseFloat(sibling.style.fontSize)||100)*.24+"px";
    button.onclick = () => {chosenLetter = firstInWord+index;showLetterChoices();$("letterWord").children[index].focus();};
    $("letterWord").append(button);
  });
  const percent = parseFloat(el.style.fontSize)||100;
  $("letterLabel").textContent = "Размер буквы «"+el.textContent+"»";
  $("letterScale").value = percent;
  $("letterScale").setAttribute("aria-valuetext",percent+" %");
  $("letterScale").style.setProperty("--fill",(percent-50)*100/150+"%");
  $("letterScaleOut").textContent = percent+" %";
}
function openLetterEditor(el) {
  if (projected) return;
  letterChoices = [...$("verse").querySelectorAll(".glyph")];
  if (!letterChoices.length) return;
  chosenLetter = Math.max(0,letterChoices.indexOf(el));
  showLetterChoices();openDialog($("letterEditor"));$("letterScale").focus();
}
function setLetterSize(percent) {
  const el = letterChoices[chosenLetter];
  const sizes = letterSizes[story.id] ||= {};
  if (percent === 100) {delete sizes[el.dataset.position];el.style.removeProperty("font-size");}
  else {sizes[el.dataset.position] = percent;el.style.fontSize = percent+"%";}
  spiral.resize(size);showLetterChoices();persist();
}
$("editLetter").onclick = () => openLetterEditor();
$("verse").onclick = e => {const el = e.target.closest(".glyph");if (el) openLetterEditor(el);};
$("letterPrev").onclick = () => {chosenLetter--;showLetterChoices();};
$("letterNext").onclick = () => {chosenLetter++;showLetterChoices();};
$("letterScale").oninput = e => setLetterSize(+e.target.value);
$("letterReset").onclick = () => setLetterSize(100);
$("letterDone").onclick = () => $("letterEditor").close();
$("letterEditor").addEventListener("close",() => {letterChoices = [];});
$("play").onclick = togglePlay;$("next").onclick = () => move(1);$("prev").onclick = () => move(-1);
$("restart").onclick = () => {playing = false;page = 0;renderVerse();showControls();};
$("displayMode").onchange = e => {mode = e.target.value;renderVerse();persist();};
$("levels").onclick = e => {const button=e.target.closest("[data-level]");if (!button) return;
  level=button.dataset.level;speed=levels[level].speed;syncSettings();paintVisible(0);persist();};
$("speed").oninput = e => {speed = +e.target.value;syncSettings();persist();};
$("size").oninput = e => {size = +e.target.value;syncSettings();spiral.resize(size);persist();};
placements.forEach((name,index)=>{
  const b=document.createElement("button");
  b.dataset.position=index;b.title=name;b.setAttribute("aria-label",name);$("positions").append(b);
});
for (const [id,key] of [["exercisePicker","kind"],["shapes","shape"],["spiralDirection","direction"],["positions","position"],["flipDirection","flow"]]) {
  $(id).onclick=e=>{
    const button=e.target.closest("button");
    if (!button || button.getAttribute("aria-pressed")==="true") return;
    if (button.dataset.game) {location.hash=button.dataset.game;return;}
    if (key==="kind" && !$("bk-root").hidden) location.hash="trainer";
    if (key==="kind") {playing=false;showSettings("motion");}
    if (key==="position") {exercise.position=Number(button.dataset.position);exercise.drift=false;}
    else exercise[key]=button.dataset[key];
    syncExercise();
    if (key==="kind" || key==="flow") renderVerse(); else spiral.resize(size);
    persist();
  };
}
for (const key of ["drift","upside","bottomFirst","backwards","mirror"]) {
  $(key).onchange=e=>{
    exercise[key]=e.target.checked;syncExercise();
    if (key==="drift") spiral.resize(size); else renderVerse();
    persist();
  };
}
$("rhythm").onchange = e => {rhythm = e.target.checked;persist();};
$("present").onclick = enterProjector;$("exitProjector").onclick = leaveProjector;
$("reader").addEventListener("pointermove",() => {if (projected) showControls();});
$("reader").addEventListener("pointerdown",() => {if (projected) showControls();});
$("reader").addEventListener("focusin",() => {if (projected) showControls();});
document.addEventListener("fullscreenchange",() => {
  syncExpandButton();
  if (!document.fullscreenElement && !sharedView) leaveProjector();
  else if (projected) showControls();
});
window.addEventListener("hashchange",() => {
  if (isLessonLink() || sharedView) {location.reload();return;}
  route();
});
document.addEventListener("visibilitychange",schedule);
$("help").onclick = () => openDialog($("guide"));$("compose").onclick = $("newText").onclick = () => openEditor(null);
document.querySelectorAll("dialog .close").forEach(b => b.onclick = () => b.closest("dialog").close());
$("cancel").onclick = () => $("editor").close();
for (const el of [$("storyTitle"),$("storyBody")]) el.oninput = () => el.setCustomValidity("");
$("editForm").onsubmit = e => {
  e.preventDefault();
  const body = $("storyBody").value.trim();
  if (!body) {const el = $("storyBody");el.setCustomValidity("Введите текст");el.reportValidity();return;}
  const title = $("storyTitle").value.trim() || Array.from(body.split("\n")[0]).slice(0,55).join("");
  const t = {id:editing || "own-"+(crypto.randomUUID?.() || Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8)),title,parts:body.split(/\n\s*\n/u).map(s => s.trim()).filter(Boolean)};
  if (editing && letterSizes[editing]) {
    const old = customs.find(item => item.id === editing);
    for (const key of Object.keys(letterSizes[editing])) {
      const part = Number(key.split(".")[0]);
      if (old?.parts[part] !== t.parts[part]) delete letterSizes[editing][key];
    }
  }
  customs = editing ? customs.map(item => item.id === editing ? t : item) : [...customs,t];
  $("editor").close();selectStory(t);
  if (!persist()) notify("Хранилище недоступно. Текст открыт до закрытия страницы.");
};
document.addEventListener("keydown",e => {
  if (!$("bk-root").hidden || document.querySelector("dialog[open]") || $("trainerView").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (projected && e.key === "Escape") {leaveProjector();return;}
  if (["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName)) return;
  if (projected && e.key === "Tab") showControls();
  if (e.code === "Space" && !e.target.closest("button,a")) {e.preventDefault();if (!e.repeat) togglePlay();}
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {e.preventDefault();move(e.key === "ArrowRight" ? 1 : -1);}
});
let shareJob = null, lastShare = null, sharePanelVersion = 0, publisher = null, publishedRevision = null;
const linkKind = () => document.querySelector('input[name="linkKind"]:checked').value;
const permanentSelected = () => linkKind()!=="copy";
const trainerChannel = () => linkKind()==="legacy"?"main":"trainer:"+exercise.kind;
function currentSnapshot() {
  return {title:story.title,parts:story.parts,page,mode,level,speed,size,rhythm,exercise:{...exercise},sizes:letterSizes[story.id] || {},style:{...stageStyle.value}};
}
function displayLink(link) {
  $("shareURL").value = link;
  $("openLesson").href=link;
  $("sendLesson").hidden=!navigator.share;
  showLessonQR($("shareQR"),link);
  $("shareResult").hidden = false;$("makeLink").hidden = !permanentSelected();$("copyLink").hidden = false;
  if (permanentSelected()) $("makeLink").textContent = "Обновить занятие";
  $("shareStatus").textContent = permanentSelected() ? "QR-код уже создан. Нажмите «Обновить занятие», чтобы показать на планшете текущий текст и настройки." : "Отсканируйте QR-код камерой планшета или скопируйте ссылку.";
}
async function prepareSharePanel() {
  const generation = ++sharePanelVersion;
  publisher = null;publishedRevision = null;
  const permanent = permanentSelected();
  $("shareSummary").textContent = story.title+" · "+exerciseHeadings[exercise.kind][0];
  $("shareStatus").textContent = "";$("shareResult").hidden = true;$("copyLink").hidden = true;$("makeLink").hidden = false;
  $("makeLink").textContent = permanent ? "Создать постоянную ссылку" : "Создать ссылку на копию";
  $("shareHint").textContent = permanent ? (linkKind()==="legacy"?"Выбрана прежняя общая ссылка. Обновление заменит на ней текущее занятие.":"У каждого упражнения свой код. После правок обновите занятие в этом браузере и откройте ссылку на планшете заново.") : "Отдельная копия текста, фона и настроек доступна по этой ссылке 90 дней.";
  $("makeLink").disabled = permanent;
  if (permanent) {
    const request = new AbortController();
    const timer = setTimeout(()=>request.abort(),15000);
    try {
      const owner = await authorRecord(null,trainerChannel());
      if (generation !== sharePanelVersion) return;
      publisher = owner;
      const revision = owner ? await liveRevision(owner.id,request.signal) : null;
      if (generation !== sharePanelVersion) return;
      publishedRevision = revision;
      if (revision) {
        $("makeLink").textContent="Обновить занятие";
        $("shareStatus").textContent="Код уже есть. Нажмите «Обновить занятие», чтобы отправить текущие настройки по прежнему QR.";
      }
      $("makeLink").disabled = false;
    } catch {
      if (generation === sharePanelVersion) {
        $("makeLink").disabled = false;
        $("shareStatus").textContent = "Не удалось проверить сохранённую ссылку. Для публикации нужны интернет и доступ к хранилищу браузера.";
      }
    } finally {clearTimeout(timer);}
    return;
  }
  try {
    if (lastShare && lastShare.expires>Date.now() && lastShare.json===JSON.stringify(currentSnapshot()) && lastShare.file===stageStyle.selectedFile()) displayLink(lastShare.link);
  } catch { /* If a file is still opening, the author can retry creating the link. */ }
}
$("shareLesson").onclick = () => {
  $("legacyQR").hidden=true;
  authorRecord().then(record=>{$("legacyQR").hidden=!record?.revision;}).catch(()=>{});
  document.querySelector('input[name="linkKind"][value="permanent"]').checked = true;
  openDialog($("shareDialog"));prepareSharePanel();
};
document.querySelector(".share-options").onchange = prepareSharePanel;
$("makeLink").onclick = async () => {
  const job = new AbortController();
  shareJob = job;$("makeLink").disabled = true;document.querySelector(".share-options").disabled = true;
  $("shareStatus").textContent = "Сохраняем занятие…";
  const timer = setTimeout(()=>job.abort(),240000);
  try {
    const snapshot = currentSnapshot(), file = stageStyle.selectedFile();
    if (permanentSelected()) {
      const channel=trainerChannel();
      const owner = publisher || await getOrCreateAuthor(channel);
      const revision = await publishPermanent(owner,publishedRevision,snapshot,file,job.signal,channel);
      if (shareJob !== job) return;
      const updating = Boolean(publishedRevision);
      publisher = owner;publishedRevision = revision;
      displayLink(permanentLink(owner));
      $("shareStatus").textContent = updating ? "Занятие обновлено. Откройте на планшете тот же QR-код." : "Постоянная ссылка готова. Обновляйте занятие из этого браузера на компьютере.";
    } else {
      const json = JSON.stringify(snapshot);
      const {link,expires} = await createLessonLink(snapshot,file,job.signal);
      if (shareJob !== job) return;
      lastShare = {file,json,link,expires};displayLink(link);
    }
  } catch (error) {
    if (shareJob === job) $("shareStatus").textContent = error instanceof TypeError || job.signal.aborted ? "Не удалось связаться с хранилищем. Проверьте интернет и повторите." : error.message;
  } finally {clearTimeout(timer);if (shareJob===job) {shareJob=null;$("makeLink").disabled=false;document.querySelector(".share-options").disabled=false;}}
};
$("shareDialog").addEventListener("close",()=>{sharePanelVersion++;shareJob?.abort();shareJob=null;document.querySelector(".share-options").disabled=false;});
$("saveLesson").onclick=()=>Bukvi.saveQR($("shareQR"),story.title+" — "+exerciseHeadings[exercise.kind][0]);
$("sendLesson").onclick=async()=>{
  try{await navigator.share({title:story.title,url:$("shareURL").value});}
  catch(e){if(e.name!=="AbortError")$("shareStatus").textContent="Скопируйте ссылку и отправьте её в удобном приложении.";}
};
$("copyLink").onclick = async () => {
  try {await navigator.clipboard.writeText($("shareURL").value);$("shareStatus").textContent = "Ссылка скопирована.";}
  catch {$("shareURL").focus();$("shareURL").select();$("shareStatus").textContent = "Ссылка выделена. Выберите «Копировать» в меню устройства.";}
};
let openedLive = null, checkingRevision = false;
async function startSharedLesson() {
  $("lessonOpening").hidden = false;
  $("openingTitle").textContent = "Открываем занятие…";$("openingInfo").textContent = "";
  $("retryLesson").hidden = $("openTrainer").hidden = true;
  const controller = new AbortController(), timer = setTimeout(()=>controller.abort(),180000);
  try {
    const {info,file,id,live,revision} = await readLessonLink(location.hash,controller.signal);
    if(info.kind==="window-game"){
      Bukvi.windowGame(Bukvi.readBoard(JSON.parse(await file.text())));
      $("lessonOpening").hidden=true;
      document.documentElement.classList.remove("opening-lesson");
      openedLive=live&&revision?{id,revision}:null;
      return;
    }
    if(info.kind==="picture-story"){
      const incoming=Bukvi.decodeStory(JSON.parse(await file.text()));
      Bukvi.tales([],incoming);
      $("lessonOpening").hidden=true;
      document.documentElement.classList.remove("opening-lesson");
      openedLive=live&&revision?{id,revision}:null;
      $("bk-title").tabIndex=-1;
      $("bk-title").focus({preventScroll:true});
      return;
    }
    await stageStyle.applyShared(info.style,file);
    story = {id:"own-link-"+id,title:info.title,parts:info.parts};
    page=info.page;mode=info.mode;level=info.level;speed=info.speed;size=info.size;rhythm=info.rhythm;
    letterSizes[story.id]=info.sizes;
    exercise=exerciseOptions(info.exercise);
    syncExercise();syncSettings();renderVerse();
    $("lessonOpening").hidden = true;document.documentElement.classList.remove("opening-lesson");
    await enterProjector(false);
    openedLive = live && revision ? {id,revision} : null;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) togglePlay();
  } catch (error) {
    $("openingTitle").textContent = "Не удалось открыть занятие";
    $("openingInfo").textContent = error instanceof TypeError || controller.signal.aborted ? "Проверьте интернет и попробуйте ещё раз." : error.message;
    $("retryLesson").hidden = $("openTrainer").hidden = false;
    $("openTrainer").href = location.href.split("#")[0];$("retryLesson").focus();
  } finally {clearTimeout(timer);}
}
async function checkReturnedLesson() {
  if (!openedLive || checkingRevision || document.hidden) return;
  checkingRevision = true;
  const request = new AbortController();
  const timer = setTimeout(()=>request.abort(),15000);
  try {
    const latest = await liveRevision(openedLive.id,request.signal);
    if (latest && latest!==openedLive.revision) location.reload();
  } catch { /* The loaded lesson stays usable offline. */ }
  finally {clearTimeout(timer);checkingRevision = false;}
}
document.addEventListener("visibilitychange",checkReturnedLesson);
window.addEventListener("pageshow",event=>{if (event.persisted) checkReturnedLesson();});
$("retryLesson").onclick = startSharedLesson;
$("reader").addEventListener("playbackgesture",()=>{if (playing) togglePlay();});
if (sharedView) startSharedLesson();
else {syncExercise();syncSettings();renderVerse();renderCards();route();}
