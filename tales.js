"use strict";

((B)=>{
  const {$,esc,icon,btn,range,select,check,shuffle,load,save,print,frame,stories,library,dictionary,key}=B;
  const normalize=s=>s.toLowerCase();
  const validImage=v=>typeof v==="string"&&v.length<=120000&&/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/.test(v);
  const isEmoji=v=>typeof v==="string"&&/^\p{Extended_Pictographic}[\uFE0F\uFE0E]?$/u.test(v);
  function valid(t){
    return t&&typeof t.body==="string"&&t.body.trim()&&t.body.length<=12000&&
      typeof t.title==="string"&&t.title.length<=100&&t.title.trim()&&
      typeof t.auto==="boolean"&&t.pics&&typeof t.pics==="object"&&!Array.isArray(t.pics)&&
      Object.entries(t.pics).every(([w,v])=>/^[\p{L}\p{M}’'-]+$/u.test(w)&&(v===null||library.has(v)||validImage(v)||isEmoji(v)));
  }
  function picture(value){
    if(library.has(value))return library.get(value);
    if(isEmoji(value))return esc(value);
    if(validImage(value))return '<img alt="" src="'+value+'">';
    return "";
  }
  function representation(t,word){
    const w=normalize(word);
    if(t.pics&&Object.hasOwn(t.pics,w))return t.pics[w];
    return t.auto===false?null:dictionary.get(key(word));
  }
  const split=body=>body.trim().split(/\n\s*\n/u);
  function parse(t){
    let number=0;
    return split(t.body).map(p=>p.split(/([\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*)/u).map((text,i)=>{
      if(!(i%2))return {text};
      const value=representation(t,text);
      return {text,word:true,value,index:value?number++:-1};
    }));
  }
  const defaults={id:"cloud",mode:"open",view:"part",font:29,pic:140,gap:180,density:"all",paper:"warm",upper:false};
  const choices={mode:["open","quiz","both","plain"],view:["part","all"],density:["all","2","3"],paper:["warm","snow","mint","blue","night"]};
  const limits={font:[18,54,1],pic:[90,220,5],gap:[130,240,10]};
  function settings(value,strict=false){
    const result={};
    function set(k,ok){
      if(strict&&!ok)throw new Error("Не удалось прочитать настройки сказки. Попросите новую ссылку.");
      result[k]=ok?value[k]:defaults[k];
    }
    for(const [k,list] of Object.entries(choices))set(k,list.includes(value?.[k]));
    for(const [k,[min,max,step]] of Object.entries(limits)){
      const v=value?.[k];set(k,Number.isInteger(v)&&v>=min&&v<=max&&(v-min)%step===0);
    }
    set("upper",typeof value?.upper==="boolean");
    return result;
  }
  function decodeStory(data){
    const t=data?.story,answers=data?.answers;
    if(data?.format!=="bukvokrug-reading-1"||!valid(t)||t.auto!==false||
      !Number.isInteger(data.page)||data.page<0||data.page>=split(t.body).length||
      !Array.isArray(answers)||answers.length>12000||!answers.every(i=>Number.isInteger(i)&&i>=0&&i<12000)){
      throw new Error("Не удалось открыть сказку. Попросите автора создать ссылку заново.");
    }
    return {story:{title:t.title,body:t.body,pics:t.pics,auto:false},settings:settings(data.settings,true),page:data.page,answers};
  }
  const shown=(o,item)=>item.value&&(o.density==="all"||item.index%Number(o.density)===0);
  function markup(blocks,render){
    // Keep the comma or full stop with a pictogram, even at the edge of a printed line.
    return blocks.map(block=>"<p>"+block.map((item,i)=>{
      const html=render(item);
      if(!item.word&&block[i-1]?.value)return html.replace(/^[.,!?…»]+/u,"");
      const punctuation=item.value&&block[i+1]?.text.match(/^[.,!?…»]+/u)?.[0];
      return punctuation?'<span class="bk-together">'+html+punctuation+'</span>':html;
    }).join("")+"</p>").join("");
  }
  function paperStory(t,o=defaults){
    const body=markup(parse(t),item=>{
      const text=esc(item.text);
      if(!shown(o,item)||o.mode==="plain")return text;
      return `<span class="bk-paper-pic" style="font-size:${o.pic}%">${picture(item.value)}</span>`+(o.mode==="both"?text:"");
    });
    return `<div class="bk-paper-story" style="text-transform:${o.upper?"uppercase":"none"};font-size:${Math.min(24,o.font*.58)}pt;line-height:${o.gap/100}">${body}</div>`;
  }
  function tales(trainerTexts=[],incoming=null){
    let own=incoming?[]:load("talesV1",[]);
    own=Array.isArray(own)?own.filter(t=>valid(t)&&typeof t.id==="string"&&t.id.startsWith("own-")):[];
    const shelf=()=>[...stories,...own];
    const last=incoming?{}:load("readingV1",{});
    let tale=incoming?.story||shelf().find(t=>t.id===last.id)||stories[0],parts,page=0,revealed=new Set(),challenge;
    const prefKey=t=>"reading."+t.id;
    const o={...settings(incoming?.settings||load(prefKey(tale),last)),id:tale.id};
    function remember(){save("readingV1",o);save(prefKey(tale),settings(o));}
    function applySettings(value){
      Object.assign(o,settings(value));
      for(const k of Object.keys(choices))$(k).value=o[k];
      for(const k of Object.keys(limits)){
        $(k).value=o[k];$(k+"Out").value=o[k]+(k==="font"?" пкс":"%");
      }
      $("upper").checked=o.upper;
    }
    function snapshot(){
      // Resolve the dictionary now. A later vocabulary change must not change this assignment.
      const words=parts.flat().filter(t=>t.value);
      const pics=Object.fromEntries(words.map(t=>[normalize(t.text),t.value]));
      return {id:tale.id,count:words.filter(item=>shown(o,item)).length,total:parts.length,
        data:{format:"bukvokrug-reading-1",story:{title:tale.title,body:tale.body,auto:false,pics},
          settings:settings(o),page:o.view==="part"?page:0,answers:[...revealed].filter(i=>shown(o,words[i])).sort((a,b)=>a-b)}};
    }
    if(incoming){
      $("root").hidden=false;
      document.body.classList.add("bk-receiving");
      document.title=tale.title+" · Буквокруг";
      document.getElementById("trainerView").setAttribute("aria-labelledby","bk-heading");
    }
    let draft,chosen,previewTimer;
    const dialog=(id,title,body)=>`<dialog class="bk-dialog" id="bk-${id}" aria-labelledby="bk-${id}Title"><div class="bk-dialogtop"><h2 id="bk-${id}Title">${title}</h2><button class="bk-x" type="button" aria-label="Закрыть" data-dismiss>${icon("close")}</button></div>${body}</dialog>`;
    const actions=incoming?btn("first","Сначала","reset"):
      btn("compose","Своя сказка","plus","bk-colour")+btn("share","QR и ссылка","qr","bk-main");
    frame(incoming?"Буквокруг":"Сказки в картинках",incoming?"":"Читай вслух и называй картинки по смыслу.",actions,
      `<div class="bk-book">
        <div class="bk-booktop"><div id="bk-caption"></div><div class="bk-quick"><h2 id="bk-title"></h2>${incoming?"":'<select id="bk-quick" aria-label="Выбрать сказку"></select>'}</div><div id="bk-count" role="status"></div></div>
        <div id="bk-tale" tabindex="0" aria-label="Текст сказки"></div>
        <div id="bk-tip" role="status"></div>
      </div>
      <div class="bk-bar">${btn("reveal","Показать слова","check")}<div class="bk-pager">${btn("prev","Назад","prev")}<b id="bk-page"></b>${btn("next","Дальше","next","bk-main")}</div></div>`,
      incoming?"":`<label class="bk-field">Сказка<select id="bk-shelf"></select></label>
       <div class="bk-tools">${btn("edit","Изменить","edit")}${btn("export","Скачать","save")}${btn("import","Загрузить","load")}</div>
       <input id="bk-json" hidden type="file" accept=".txt,text/plain,.json,application/json">
       ${select("mode","Как читать",{open:"Нажми и открой слово",quiz:"Выбери слово",both:"Картинки и слова",plain:"Только текст"},o.mode)}
       <div class="bk-pair">
       ${select("view","Показывать",{part:"По частям",all:"Всю сказку"},o.view)}
       ${select("density","Картинки",{all:"Все",2:"Каждую 2-ю",3:"Каждую 3-ю"},o.density)}
       </div>
       ${range("font","Размер букв",18,54,o.font," пкс")}
       ${range("pic","Размер картинок",90,220,o.pic,"%",5)}
       ${range("gap","Между строками",130,240,o.gap,"%",10)}
       ${check("upper","Заглавные буквы",o.upper)}
       ${select("paper","Бумага",{warm:"Сливочная",snow:"Белая",mint:"Мятная",blue:"Голубая",night:"Тёмная"},o.paper)}
       ${btn("defaultStyle","Сбросить настройки чтения","reset")}
       <p class="bk-tip">Оформление запоминается для каждой сказки. «Скачать» сохранит файл со сказкой и настройками. Через «Загрузить» можно открыть его или текст TXT.</p>`);
    $("full").classList.toggle("bk-main",!!incoming);
    $("root").insertAdjacentHTML("beforeend",
      dialog("quiz","Какое слово подходит?",'<div id="bk-question"></div><div id="bk-options"></div><p id="bk-quizStatus" role="status"></p>'));
    if(!incoming)$("root").insertAdjacentHTML("beforeend",
      dialog("editor","Своя сказка",`<div class="bk-editgrid">
        <div class="bk-form">
          ${trainerTexts.length?select("from","Взять из библиотеки",Object.fromEntries([["","Вставить свой текст"],...trainerTexts.map((t,i)=>["t"+i,t.title])]),""):""}
          <label class="bk-field">Название<input id="bk-name" type="text" maxlength="100" placeholder="Например, Лесная прогулка"></label>
          <label class="bk-field">Текст сказки<small id="bk-length"></small><textarea id="bk-body" rows="8" placeholder="Вставьте или напишите сказку. Пустая строка начинает новую часть."></textarea></label>
          ${check("autoPic","Подбирать картинки автоматически",true)}
          <p class="bk-tip">Пустая строка делит сказку на части. Чтобы заменить картинку или добавить свою, нажмите на любое слово в просмотре.</p>
        </div>
        <div class="bk-form"><strong>Предпросмотр</strong><div id="bk-preview"></div>
          <div id="bk-manual" hidden>
            <div class="bk-row"><strong id="bk-chosen"></strong>${btn("remove","Без картинки")}${btn("restore","Авто")}</div>
            <p class="bk-tip">Замена действует на все повторы этого слова в той же форме.</p>
            <input id="bk-search" type="text" aria-label="Найти рисунок" placeholder="Найти рисунок по слову">
            <div id="bk-palette"></div>
            <div class="bk-row">${btn("upload","Свой рисунок","load")}<input type="file" accept="image/png,image/jpeg,image/webp" id="bk-file" hidden>
            <input id="bk-emoji" placeholder="Эмодзи" aria-label="Свой эмодзи" maxlength="4">${btn("attach","Вставить")}</div>
          </div>
        </div>
      </div>
      <p class="bk-tip" role="status" id="bk-draftStatus"></p>
      <p class="bk-problem" role="alert" id="bk-problem"></p>
      <div class="bk-dialogbar">${btn("delete","Удалить","", "bk-danger")}${btn("cancel","Отмена")}${btn("store","Сохранить и читать","check","bk-main")}</div>`));
    $("root").querySelectorAll("[data-dismiss]").forEach(b=>b.onclick=()=>b.closest("dialog").close());
    function options(){
      for(const sel of [$("shelf"),$("quick")]){
        sel.replaceChildren();
        for(const t of shelf())sel.add(new Option((t.id.startsWith("own-")?"Моя · ":"")+t.title,t.id));
        sel.value=o.id;
      }
    }
    const current=()=>o.view==="part"?[parts[page]]:parts;
    function selectTale(t,scroll=true,override=null){
      if(override||t.id!==tale.id)applySettings(override||load(prefKey(t),o));
      tale=t;o.id=t.id;parts=parse(t);page=0;revealed.clear();options();render();remember();
      if(scroll)$("tale").closest(".bk-play").scrollIntoView({block:"nearest"});
    }
    function style(){
      const book=$("tale").parentElement;
      book.dataset.paper=o.paper;
      book.style.setProperty("--font",o.font+"px");book.style.setProperty("--pic",o.pic+"%");
      book.style.setProperty("--gap",o.gap/100);
      book.classList.toggle("bk-upper",o.upper);
      if(!incoming)$("pic").disabled=$("density").disabled=o.mode==="plain";
    }
    function progress(){
      const items=current().flat().filter(item=>shown(o,item));
      const count=items.filter(t=>revealed.has(t.index)).length;
      const reading=["quiz","open"].includes(o.mode);
      $("count").textContent=reading&&items.length?`${count} из ${items.length}`:"";
      $("reveal").hidden=!items.length||!reading;
      $("reveal").innerHTML=icon(count===items.length?"reset":"check")+(count===items.length?"Скрыть слова":"Показать слова");
      $("tip").textContent=!items.length?(incoming?"":"На этой странице нет картинок. Добавьте их через «Изменить»."):!reading?"":count===items.length?"Все слова открыты. Прочитай ещё раз!":o.mode==="quiz"?"Нажми на картинку и выбери слово.":"Назови картинку и нажми на неё для проверки.";
      $("tip").hidden=!$("tip").textContent;
    }
    function render(){
      const el=$("tale");
      $("title").textContent=tale.title;
      $("caption").textContent=o.view==="all"?"Вся сказка":"Часть "+(page+1);
      $("page").textContent=(page+1)+" / "+parts.length;
      $("page").parentElement.hidden=o.view==="all"||parts.length<2;
      $("prev").disabled=!page;$("next").disabled=page===parts.length-1;
      el.innerHTML=markup(current(),item=>{
        const text=esc(item.text);
        if(!shown(o,item)||o.mode==="plain")return text;
        if(o.mode==="both")return `<span class="bk-illustration">${picture(item.value)}</span>`+text;
        const open=revealed.has(item.index);
        return `<button type="button" class="bk-token" data-word="${item.index}" aria-label="${open?text:"Картинка "+(item.index+1)}" aria-pressed="${open}">${open?text:picture(item.value)}</button>`;
      });
      el.scrollTop=0;style();progress();
    }
    function toggle(item,button){
      if(revealed.delete(item.index)){
        button.innerHTML=picture(item.value);button.setAttribute("aria-label","Картинка "+(item.index+1));
      }else{
        revealed.add(item.index);button.textContent=item.text;button.setAttribute("aria-label",item.text);
      }
      button.setAttribute("aria-pressed",revealed.has(item.index));progress();
    }
    function quiz(item,button){
      challenge={item,button};
      const other=new Map();
      for(const v of shuffle(parts.flat().filter(t=>t.value))){
        if(v.value!==item.value&&key(v.text)!==key(item.text))other.set(v.value,normalize(v.text));
      }
      const words=new Set([...other.values(),...["яблоко","кошка","дерево","дом"].filter(s=>dictionary.get(key(s))!==item.value)]);
      words.delete(normalize(item.text));
      $("options").replaceChildren();
      for(const text of shuffle([normalize(item.text),...[...words].slice(0,2)])){
        const b=document.createElement("button");b.className="bk-btn";b.textContent=o.upper?text.toUpperCase():text;
        b.onclick=()=>{
          if(text===normalize(challenge.item.text)){
            $("quiz").close();toggle(challenge.item,challenge.button);
          }else{b.disabled=true;$("quizStatus").textContent="Попробуй ещё раз";}
        };
        $("options").append(b);
      }
      $("question").innerHTML=picture(item.value);
      $("quizStatus").textContent="";
      $("quiz").showModal();
    }
    $("tale").onclick=e=>{
      const b=e.target.closest("[data-word]");if(!b)return;
      const item=current().flat().find(t=>t.index===Number(b.dataset.word));
      if(o.mode==="quiz"&&!revealed.has(item.index))quiz(item,b);else toggle(item,b);
    };
    $("prev").onclick=()=>{if(page){page--;render();}};
    $("next").onclick=()=>{if(page<parts.length-1){page++;render();}};
    $("reveal").onclick=()=>{
      const list=current().flat().filter(t=>shown(o,t)),reset=list.every(t=>revealed.has(t.index));
      list.forEach(t=>reset?revealed.delete(t.index):revealed.add(t.index));
      const scroll=$("tale").scrollTop;render();$("tale").scrollTop=scroll;
    };
    if(incoming){
      $("root").querySelector(".bk-panel").remove();
      $("print").remove();
      $("heading").insertAdjacentHTML("afterend",'<button type="button" class="bk-signature" id="bk-by" aria-label="Об авторе Gordey_ap01">Gordey_ap01</button>');
      $("root").insertAdjacentHTML("beforeend",dialog("author","Об авторе",'<div class="bk-contact">'+B.contacts.replaceAll(" &nbsp; · &nbsp; ","")+'</div>'));
      $("by").onclick=()=>$("author").showModal();
      $("author").querySelector("[data-dismiss]").onclick=()=>$("author").close();
      parts=parse(tale);page=incoming.page;revealed=new Set(incoming.answers);
      $("first").onclick=()=>{page=0;revealed.clear();render();};
      render();
      return;
    }
    B.setupTaleShare(snapshot);
    $("shelf").onchange=$("quick").onchange=e=>selectTale(shelf().find(t=>t.id===e.target.value));
    $("defaultStyle").onclick=()=>{applySettings(defaults);revealed.clear();render();remember();};
    for(const k of ["mode","view","density","paper","upper"])$(k).onchange=e=>{
      o[k]=k==="upper"?e.target.checked:e.target.value;
      if(k==="mode")revealed.clear();
      if(k==="upper"||k==="paper")style();else render();
      remember();
    };
    for(const k of ["font","pic","gap"])$(k).oninput=e=>{
      o[k]=+e.target.value;$(k+"Out").value=o[k]+(k==="font"?" пкс":"%");style();remember();
    };
    $("print").onclick=()=>print([[tale.title,paperStory(tale,o)]]);
    function preview(){
      clearTimeout(previewTimer);
      draft.body=$("body").value;draft.auto=$("autoPic").checked;
      const box=$("preview"),scroll=box.scrollTop;
      $("length").textContent=draft.body.length.toLocaleString("ru-RU")+" / 12 000";
      if(draft.body.length>12000){
        box.textContent="Для одной сказки можно использовать до 12 000 знаков. Разделите длинную историю на несколько сказок.";
        $("manual").hidden=true;
        return;
      }
      box.innerHTML=draft.body.trim()?markup(parse(draft),t=>{
        if(!t.word)return esc(t.text);
        return `<button type="button" data-pick="${esc(t.text)}" aria-pressed="${normalize(t.text)===chosen}">${t.value?picture(t.value):""}${esc(t.text)}</button>`;
      }):'<p class="bk-tip">Здесь появится текст с картинками.</p>';
      box.scrollTop=scroll;
      $("manual").hidden=!chosen;
      if(chosen){
        $("chosen").textContent="«"+chosen+"»";
        const value=representation(draft,chosen);
        $("palette").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.pic===value));
      }
    }
    // Keep an unfinished edit private to this tab, separate from the saved story.
    const draftKey="bukvokrug.draft."+location.pathname;
    const editor=$("editor");
    let dirty=false,draftTimer;
    function backup(){
      clearTimeout(draftTimer);
      if(!dirty||!draft||!editor.open||!editor.isConnected)return;
      const state={...draft,title:$("name").value,body:$("body").value,auto:$("autoPic").checked,settings:draft.settings||settings(o)};
      try{
        sessionStorage.setItem(draftKey,JSON.stringify(state));
        $("draftStatus").textContent="Черновик сохранён в этой вкладке. Для постоянного сохранения нажмите «Сохранить и читать».";
      }catch{
        $("draftStatus").textContent="Не удалось сохранить черновик. Сохраните сказку перед перезагрузкой.";
      }
    }
    function changed(){
      dirty=true;clearTimeout(draftTimer);draftTimer=setTimeout(backup,400);
    }
    function clearDraft(){
      dirty=false;clearTimeout(draftTimer);
      try{sessionStorage.removeItem(draftKey);}catch{}
    }
    function openEditor(t){
      dirty=false;$("draftStatus").textContent="";
      const id=t?.id?.startsWith("own-")?t.id:null;
      draft={id,title:t?.title||"",body:t?.body||"",auto:t?.auto!==false,pics:Object.assign(Object.create(null),t?.pics)};
      $("editorTitle").textContent=id?"Изменить сказку":t?"Копия сказки":"Своя сказка";
      $("delete").hidden=!id;
      if($("from"))$("from").value="";
      $("name").value=draft.title;$("body").value=draft.body;$("autoPic").checked=draft.auto;
      $("emoji").value=$("problem").textContent="";chosen=null;
      $("search").value="";filterPictures();
      preview();$("editor").showModal();$("editor").scrollTop=0;$("body").focus({preventScroll:true});
      window.addEventListener("pagehide",backup);
    }
    function resumeDraft(){
      let t;
      try{t=JSON.parse(sessionStorage.getItem(draftKey));}catch{return;}
      if(!t||typeof t.title!=="string"||t.title.length>100||typeof t.body!=="string"||
        !valid({...t,title:"Черновик",body:"…"}))return;
      if(!own.some(item=>item.id===t.id))t.id=null;
      openEditor(t);draft.settings=settings(t.settings);dirty=true;
      $("editorTitle").textContent="Восстановленный черновик";
      $("draftStatus").textContent="Мы восстановили несохранённые изменения в этой вкладке.";
    }
    $("name").oninput=changed;
    $("compose").onclick=()=>openEditor();
    $("edit").onclick=()=>openEditor(tale);
    $("cancel").onclick=()=>$("editor").close();
    editor.onclose=()=>{
      window.removeEventListener("pagehide",backup);
      clearDraft();clearTimeout(previewTimer);draft=null;
    };
    if($("from"))$("from").onchange=e=>{
      const src=trainerTexts[Number(e.target.value.slice(1))];
      if(!e.target.value||!src)return;
      if($("body").value.trim()&&!confirm("Заменить текст в редакторе?")){e.target.value="";return;}
      $("name").value=src.title.slice(0,100);$("body").value=src.parts.join("\n\n");chosen=null;preview();changed();
    };
    $("body").oninput=()=>{clearTimeout(previewTimer);chosen=null;previewTimer=setTimeout(preview,140);changed();};
    $("autoPic").onchange=()=>{preview();changed();};
    $("preview").onclick=e=>{
      const b=e.target.closest("[data-pick]");if(!b)return;
      chosen=normalize(b.dataset.pick);$("problem").textContent="";preview();
      $("manual").scrollIntoView({block:"nearest"});
    };
    $("palette").innerHTML=Array.from(library,([name,art])=>`<button type="button" title="${esc(name)}" aria-label="${esc(name)}" data-pic="${esc(name)}">${art}</button>`).join("");
    function filterPictures(){
      const query=key($("search").value.trim());
      const matches=new Set([...dictionary].filter(([w])=>w.includes(query)).map(([,name])=>name));
      for(const b of $("palette").children)b.hidden=!matches.has(b.dataset.pic);
      $("palette").scrollTop=0;
      $("palette").classList.toggle("bk-empty",!matches.size);
    }
    $("search").oninput=filterPictures;
    const assign=value=>{
      if(!chosen)return;
      if(value===undefined)delete draft.pics[chosen];else draft.pics[chosen]=value;
      $("problem").textContent="";preview();changed();
    };
    $("palette").onclick=e=>{const b=e.target.closest("[data-pic]");if(b)assign(b.dataset.pic);};
    $("remove").onclick=()=>assign(null);
    $("restore").onclick=()=>assign(undefined);
    $("attach").onclick=()=>{
      const value=$("emoji").value.trim();
      if(!isEmoji(value)){$("problem").textContent="Вставьте один простой эмодзи, например 🦊.";return;}
      assign(value);$("emoji").value="";
    };
    $("upload").onclick=()=>$("file").click();
    $("file").onchange=async e=>{
      const file=e.target.files[0];e.target.value="";
      if(!file)return;
      const original=draft,word=chosen;
      const store=$("store");
      store.disabled=true;
      try{
        if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>12*1024*1024)throw Error();
        const bitmap=await createImageBitmap(file);
        const scale=Math.min(1,180/Math.max(bitmap.width,bitmap.height));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
        const uri=canvas.toDataURL("image/webp",.9);
        if(!validImage(uri))throw Error();
        if(original===draft&&draft){draft.pics[word]=uri;preview();changed();}
      }catch{if(original===draft&&draft)$("problem").textContent="Выберите рисунок PNG, JPG или WebP до 12 МБ.";}
      finally{store.disabled=false;}
    };
    function commit(){
      if(save("talesV1",own))$("error").textContent="";
      else $("error").textContent="Сказки хранятся только до закрытия страницы. Скачайте свою сказку, чтобы сохранить её.";
    }
    $("store").onclick=()=>{
      preview();
      const body=draft.body.trim();
      if(!body||body.length>12000){$("problem").textContent="Вставьте текст сказки до 12 000 знаков.";$("body").focus();return;}
      const title=$("name").value.trim()||Array.from(body.split("\n")[0]).slice(0,45).join("");
      const used=new Set(parse(draft).flat().filter(t=>t.word).map(t=>normalize(t.text)));
      const pics=Object.fromEntries(Object.entries(draft.pics).filter(([w])=>used.has(w)));
      const t={body,title,pics,auto:draft.auto,id:draft.id||"own-"+(crypto.randomUUID?.()||Date.now())};
      own=draft.id?own.map(s=>s.id===t.id?t:s):[t,...own];
      $("editor").close();
      const style=draft.settings||(!draft.id&&o.mode==="plain"?{...o,mode:"open"}:o);
      commit();selectTale(t,true,style);
    };
    $("delete").onclick=()=>{
      if(draft.id&&confirm("Удалить эту сказку из браузера?")){
        own=own.filter(t=>t.id!==draft.id);try{localStorage.removeItem("bukvokrug."+prefKey(draft));}catch{}
        $("editor").close();commit();selectTale(stories[0]);
      }
    };
    $("export").onclick=()=>{
      const data={format:"bukvokrug-tale-1",author:"Gordey_ap01",email:"gordey.ap01@yandex.ru",phone:"+79098622998",
        title:tale.title,body:tale.body,auto:tale.auto!==false,pics:tale.pics||{},settings:settings(o)};
      const a=document.createElement("a");
      a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
      a.download=tale.title.replace(/[^\p{L}\d -]/gu,"_")+" — Gordey_ap01.json";a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    };
    $("import").onclick=()=>$("json").click();
    $("json").onchange=async e=>{
      const file=e.target.files[0];e.target.value="";if(!file)return;
      try{
        if(file.size>8*1024*1024)throw Error();
        if(/\.txt$/i.test(file.name)){
          const body=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()).replace(/\r\n?/g,"\n").trim();
          if(!body||body.length>12000){$("error").textContent="Выберите текст длиной от 1 до 12 000 знаков.";return;}
          $("error").textContent="";openEditor({title:file.name.slice(0,-4).slice(0,100),body});return;
        }
        const t=JSON.parse(await file.text());
        if(t.format!=="bukvokrug-tale-1"||!valid(t))throw Error();
        $("error").textContent="";openEditor({...t,id:null});if(t.settings)draft.settings=settings(t.settings);
      }catch{$("error").textContent="Не удалось прочитать сказку. Выберите текст TXT в UTF-8 или файл JSON, сохранённый кнопкой «Скачать».";}
    };
    selectTale(tale,false);resumeDraft();
  }
  Object.assign(B,{tales,paperStory,decodeStory});
})(Bukvi);
