"use strict";

((B)=>{
  const $=id=>document.getElementById("bk-"+id);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const paths={
    qr:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4m-7 0v4h3m4-7v.1m0 7v-.1M6.5 6.5h.1m10.9 0h.1m-11.1 11h.1",
    copy:"M9 9h12v12H9zM15 5V3H3v12h2",
    send:"M4 13v8h16v-8M12 16V3m-5 5 5-5 5 5",
    full:"M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5",close:"M6 6l12 12M6 18 18 6",
    print:"M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zM17 11h1",
    edit:"M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4",plus:"M12 4v16M4 12h16",
    next:"M5 12h14m-6-6 6 6-6 6",prev:"M19 12H5m6-6-6 6 6 6",check:"M4 13l5 5L20 6",
    hint:"M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4",
    settings:"M3 7h3m5 0h10M3 17h10m5 0h3M6 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
    reset:"M4 4v6h6M4 10a8.3 8.3 0 1 1 .7 7",save:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    load:"M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"
  };
  const icon=k=>k?`<svg aria-hidden="true" class="bk-icon" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`:"";
  const btn=(id,label,i="",cls="")=>`<button type="button" class="bk-btn ${cls}" id="bk-${id}">${icon(i)}${label}</button>`;
  const select=(id,label,opts,value)=>`<label class="bk-field">${label}<select id="bk-${id}">${Object.entries(opts).map(([v,s])=>`<option value="${esc(v)}" ${String(value)===v?"selected":""}>${esc(s)}</option>`).join("")}</select></label>`;
  const range=(id,label,min,max,value,unit,step=1)=>`<label class="bk-field bk-range">${label}<output id="bk-${id}Out">${value}${unit}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" id="bk-${id}"></label>`;
  const check=(id,label,on)=>`<label class="bk-check"><input type="checkbox" id="bk-${id}" ${on?"checked":""}>${label}</label>`;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  function shuffle(a){
    a=[...a];
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function load(key,def){
    try{return JSON.parse(localStorage.getItem("bukvokrug."+key))??def;}catch{return def;}
  }
  function save(key,value){
    try{localStorage.setItem("bukvokrug."+key,JSON.stringify(value));return true;}
    catch{if($("error"))$("error").textContent="Браузер не смог сохранить изменения. Они доступны до закрытия страницы.";return false;}
  }
  const contacts='Gordey_ap01 &nbsp; · &nbsp; <a href="mailto:gordey.ap01@yandex.ru">gordey.ap01@yandex.ru</a> &nbsp; · &nbsp; <a href="tel:+79098622998">+7 909 862-29-98</a>';
  function print(content){
    const sheet=document.createElement("div");
    sheet.className="bk-output";
    sheet.innerHTML=content.map(([title,html])=>`<section><h2>${esc(title)}</h2>${html}<div class="bk-credit">${contacts}</div></section>`).join("");
    document.body.append(sheet);
    document.body.classList.add("bk-printing");
    window.addEventListener("afterprint",()=>{sheet.remove();document.body.classList.remove("bk-printing");},{once:true});
    window.print();
  }
  function frame(title,desc,actions,stage,panel){
    $("root").innerHTML=`<div class="bk-head"><div><h1 id="bk-heading">${title}</h1><p>${desc}</p></div>
      <div class="bk-buttons">${actions}${btn("print","Печать","print")}${btn("full","На весь экран","full","bk-main")}</div></div>
      <div class="bk-layout"><div class="bk-play">${stage}</div>
      <div class="bk-panel"><h2>${icon("settings")}Настройки</h2>${panel}<div id="bk-error" role="status"></div></div></div>`;
    $("full").onclick=async()=>{
      if($("root").classList.contains("bk-full")){collapse();return;}
      $("root").classList.add("bk-full");
      document.body.classList.add("bk-projecting");
      $("full").innerHTML=icon("close")+"Выйти";
      try{await $("root").requestFullscreen?.();}catch{} // In-page presentation also works on tablets.
    };
  }
  function collapse(){
    if(!$("root")?.classList.contains("bk-full"))return;
    if(document.fullscreenElement===$("root"))document.exitFullscreen().catch(()=>{});
    document.body.classList.remove("bk-projecting");
    $("root").classList.remove("bk-full");
    $("full").innerHTML=icon("full")+"На весь экран";
  }
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)collapse();});
  document.addEventListener("keydown",e=>{
    if(!$("root")||$("root").hidden||document.querySelector("dialog[open]")||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==="Escape" && $("root").classList.contains("bk-full")){collapse();e.stopImmediatePropagation();}
    if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||!$("tale"))return;
    if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();$(e.key==="ArrowRight"?"next":"prev").click();}
  });
  // Each pair on the supplied 10 × 11 board is one colour and one shape.
  const source=[
    "bc at rc yt ys vp pc oc vc pc",
    "ps ap gc vt ac yc gc vs gz ps",
    "vc yc vh rc bz pc az pp yc bc",
    "as pt gc yz oc ap yc bc rz pp",
    "vc yc pp gc ps ac ot ps yc bc",
    "ox bc az gt pz vz gc ap at oc",
    "vs gc pc at oc bp pc yc vz gp",
    "gp yc rc vp gc yc os ac rc vc",
    "pc bs ot ac bc rc pt pp yt gs",
    "gt vc yc ps vc oc bc az rc pc",
    "bc pp oz ac pz bp yz oc gp bc"
  ].map(row=>row.split(" "));
  const colors={b:["Синий","#1266b5"],a:["Голубой","#5fc2f8"],r:["Малиновый","#f23565"],p:["Розовый","#ff89b0"],
    y:["Жёлтый","#ffc61e"],o:["Оранжевый","#ff8a19"],g:["Зелёный","#54b941"],v:["Фиолетовый","#aa86da"]};
  const figures={c:["Круг",""],t:["Треугольник","24,3 46,44 2,44"],s:["Квадрат","4,4 44,4 44,44 4,44"],
    z:["Трапеция","12,5 36,5 46,43 2,43"],p:["Пятиугольник","24,2 46,18 38,44 10,44 2,18"],h:["Домик","24,2 42,14 42,44 6,44 6,14"],x:["Шестиугольник","12,5 36,5 46,24 36,43 12,43 2,24"]};
  const label=([c,s])=>figures[s][0]+", цвет "+colors[c][0].toLowerCase();
  function tile([c,s]){
    return `<svg aria-hidden="true" viewBox="0 0 48 48" fill="${colors[c][1]}" stroke="#202040" stroke-opacity=".14" stroke-width="1.5" stroke-linejoin="round">${s==="c"?'<circle cx="24" cy="24" r="20.8"/>':`<polygon points="${figures[s][1]}"/>`}</svg>`;
  }
  function extract(grid,x,y,n){return grid.slice(y,y+n).flatMap(row=>row.slice(x,x+n));}
  function targets(grid,n){
    const seen=new Set(),list=[];
    for(let y=0;y<=grid.length-n;y++)for(let x=0;x<=grid[0].length-n;x++){
      const values=extract(grid,x,y,n),id=values.join("");
      if(!seen.has(id)){list.push({values,x,y,id});seen.add(id);}
    }
    return list;
  }
  function sheets(grid,n,cards){
    const w=grid[0].length,h=grid.length;
    // The board and the cutout share a single vertical allowance on A4.
    const cell=Math.min(160/w,208/(h+n),60/n,24),side=n*cell;
    const cols=Math.floor(166/side),per=cols*Math.floor(206/side);
    const pages=[["Найди сочетание в окошке",`<p>Вырежьте синюю рамку и её середину. Накладывайте рамку на поле и ищите фигуры с карточки в том же порядке. Печатайте все листы в одном масштабе.</p>
      <div class="bk-tiles bk-paper-grid" style="--n:${w};width:${cell*w}mm">${grid.flat().map(tile).join("")}</div>
      <div class="bk-cut" style="width:${side}mm;height:${side}mm"></div>`]];
    for(let i=0;i<cards.length;i+=per){
      pages.push([`Карточки ${i+1}–${Math.min(cards.length,i+per)}`,`<p>Разрежьте по пунктиру. Держите карточку меткой вверх. Сравните с полем цвет, форму и расположение фигур.</p>
        <div class="bk-cuts" style="--cols:${cols};width:${cols*side}mm">${cards.slice(i,i+per).map(c=>`<div class="bk-tiles" style="--n:${n}">${c.values.map(tile).join("")}</div>`).join("")}</div>`]);
    }
    return pages;
  }
  const presets={
    photo:{w:10,h:11,n:2,colors:"barpyogv",shapes:"ctszphx"},
    easy:{w:4,h:4,n:2,colors:"byr",shapes:"cts"},
    medium:{w:7,h:7,n:2,colors:"byrog",shapes:"ctspz"},
    hard:{w:10,h:10,n:3,colors:"barpyogv",shapes:"ctszphx"}
  };
  const defaults={...presets.photo,kind:"photo",rounds:5,hint:true,auto:false};
  const clamp=(a,b,x)=>Math.min(b,Math.max(a,x));
  function readBoard(data){
    const bad=()=>{throw new Error("Не удалось прочитать поле игры. Попросите новую ссылку.");};
    const c=data?.config,integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
    const validKeys=(v,set)=>typeof v==="string"&&v.length&&v.length<=Object.keys(set).length&&
      new Set(v).size===v.length&&[...v].every(k=>Object.hasOwn(set,k));
    if(data?.format!=="bukvokrug-window-1"||!c||!integer(c.w,4,12)||!integer(c.h,4,12)||!integer(c.n,2,4)||
      !integer(c.rounds,1,121)||![c.every,c.hint,c.auto].every(x=>typeof x==="boolean")||
      !validKeys(c.colors,colors)||!validKeys(c.shapes,figures)||![...Object.keys(presets),"custom"].includes(c.kind))bad();
    const {grid,order,page}=data;
    if(!Array.isArray(grid)||grid.length!==c.h||grid.some(row=>!Array.isArray(row)||row.length!==c.w||
      row.some(v=>typeof v!=="string"||v.length!==2||!c.colors.includes(v[0])||!c.shapes.includes(v[1]))))bad();
    const pool=new Map(targets(grid,c.n).map(card=>[card.id,card]));
    if(!Array.isArray(order)||order.length!==(c.every?pool.size:Math.min(c.rounds,pool.size))||
      !integer(page,0,order.length-1)||new Set(order).size!==order.length||!order.every(id=>pool.has(id)))bad();
    return {config:c,grid,cards:order.map(id=>pool.get(id)),page};
  }
  function windowGame(incoming=null){
    const config=incoming?.config||{...defaults,every:false,...load("windowV1",{})};
    if(incoming){
      $("root").hidden=false;
      document.body.classList.add("bk-receiving","bk-boardView");
      document.title="Найди сочетание в окошке · Буквокруг";
      document.getElementById("trainerView").setAttribute("aria-labelledby","bk-heading");
    }
    let grid,cards,index,x,y,solved,drag,helped,wrong;
    const buttons=(spec,name,key)=>`<fieldset><legend>${name}</legend><div class="bk-swatches">${Object.keys(spec).map(k=>
      `<button type="button" title="${spec[k][0]}" aria-label="${spec[k][0]}" data-${key}="${k}">${tile(key==="colors"?k+"c":"b"+k)}</button>`).join("")}</div></fieldset>`;
    frame(incoming?"Окошко":"Найди сочетание в окошке","Передвинь рамку так, чтобы фигуры в ней совпали с образцом.",incoming?"":btn("share","QR и ссылка","qr","bk-main"),
      `<div class="bk-arena">
        <div class="bk-sample"><strong>Образец</strong><div id="bk-target" class="bk-tiles"></div>
        <div class="bk-turn"><b id="bk-turn"></b><progress id="bk-progress"></progress></div>
        <div id="bk-response" role="status"></div></div>
        <div id="bk-board" tabindex="0" role="group" aria-label="Поле. Перемещайте рамку стрелками, проверяйте клавишей Enter."></div>
      </div>
      <div class="bk-bar">${btn("new","Новая игра","reset")}${btn("help","Подсказка","hint")}${btn("verify","Проверить","check","bk-main")}</div>`,
      `${select("preset","Набор",{"photo":"Как на фото · 10 × 11","easy":"Лёгкий · 4 × 4","medium":"Средний · 7 × 7","hard":"Сложный · 10 × 10","custom":"Своё поле"},config.kind)}
       <div class="bk-pair">${range("w","Столбцы",4,12,config.w,"")}${range("h","Ряды",4,12,config.h,"")}</div>
       ${select("n","Окошко",{2:"2 × 2",3:"3 × 3",4:"4 × 4"},config.n)}
       ${range("rounds","Карточки за игру",1,90,config.rounds,"")}
       ${check("every","Все сочетания на поле",config.every)}
       ${buttons(colors,"Цвета","colors")}${buttons(figures,"Фигуры","shapes")}
       ${check("hint","Разрешить подсказки",config.hint)}${check("auto","Проверять после хода",config.auto)}
       <p class="bk-tip">Нажми на левый верхний угол нужного сочетания или потяни рамку. Можно играть стрелками и клавишей Enter. Изменение поля начнёт новую игру.</p>`);
    const board=$("board");
    function sync(){
      for(const k of ["w","h","n","rounds"]){
        $(k).value=k==="rounds"?cards.length:config[k];
        if($(k+"Out"))$(k+"Out").value=$(k).value;
      }
      $("preset").value=config.kind;
      $("rounds").disabled=!!config.every;
      $("help").hidden=!config.hint;
      for(const k of ["colors","shapes"]){
        $("root").querySelectorAll("[data-"+k+"]").forEach(el=>{
          const active=config[k].includes(el.dataset[k]);
          el.setAttribute("aria-pressed",active);
          const min=config[k==="colors"?"shapes":"colors"].length===1?2:1;
          el.disabled=active&&config[k].length<=min;
        });
      }
    }
    function position(){
      const n=config.n;
      x=clamp(0,config.w-n,x);y=clamp(0,config.h-n,y);
      const lens=$("lens");
      lens.style.left=x/config.w*100+"%";lens.style.top=y/config.h*100+"%";
      lens.setAttribute("aria-label",`Рамка. Ряд ${y+1}, столбец ${x+1}. `+extract(grid,x,y,n).map(label).join(". "));
    }
    function show(){
      const target=cards[index];
      solved=false;drag=null;
      x=y=0;
      if(target.x===0&&target.y===0){x=config.w-config.n;y=config.h-config.n;}
      $("response").textContent="";
      $("turn").textContent=`Карточка ${index+1} из ${cards.length}`;
      $("progress").max=cards.length;$("progress").value=index;
      $("target").innerHTML=target.values.map(tile).join("");
      $("target").setAttribute("aria-label",target.values.map(label).join(". "));
      $("target").setAttribute("role","img");
      $("target").style.setProperty("--n",config.n);
      $("help").disabled=false;
      $("verify").innerHTML=icon("check")+"Проверить";
      board.classList.remove("bk-win","bk-miss");
      position();
    }
    function deal(){
      const pool=shuffle(targets(grid,config.n));
      $("rounds").max=pool.length;
      cards=config.every?pool:pool.slice(0,config.rounds);
      index=helped=wrong=0;
      show();sync();
    }
    function reset(){
      const {w,h,n}=config;
      const randomGrid=()=>Array.from({length:h},()=>Array.from({length:w},()=>pick(config.colors)+pick(config.shapes)));
      grid=incoming?.grid||(config.kind==="photo"?source:randomGrid());
      const arena=board.parentElement;
      arena.style.setProperty("--w",w);arena.style.setProperty("--h",h);
      board.innerHTML=grid.flat().map(tile).join("")+`<div id="bk-lens" role="img" style="width:${n*100/w}%;height:${n*100/h}%"></div>`;
      if(incoming){
        cards=incoming.cards;index=helped=wrong=0;
        if(!board.dataset.started){index=incoming.page;board.dataset.started="yes";}
        $("help").hidden=!config.hint;
        show();
      }else deal();
    }
    function verify(){
      if(solved){
        if(index+1===cards.length)reset();
        else{index++;show();}
        return;
      }
      const target=cards[index];
      if(extract(grid,x,y,config.n).join("")!==target.id){
        board.classList.add("bk-miss");wrong++;
        $("response").textContent="Сравни фигуры ещё раз";
        return;
      }
      solved=true;
      board.classList.remove("bk-miss");board.classList.add("bk-win");
      $("help").disabled=true;
      const last=index===cards.length-1;
      $("progress").value=index+1;
      $("response").textContent=last?`Все найдены! Подсказок — ${helped}, ошибок — ${wrong}.`:"Верно! Всё совпало.";
      $("verify").innerHTML=last?icon("reset")+"Ещё раз":"Дальше"+icon("next");
    }
    function move(a,b){
      if(solved)return;
      x=a;y=b;position();
      board.classList.remove("bk-miss");$("response").textContent="";
    }
    $("help").onclick=()=>{
      if(solved)return;
      helped++;move(cards[index].x,cards[index].y);
      $("response").textContent="Сравни рамку с образцом";
    };
    $("new").onclick=reset;$("verify").onclick=verify;
    const point=e=>{
      const r=board.getBoundingClientRect();
      return [Math.floor((e.clientX-r.left)*config.w/r.width),Math.floor((e.clientY-r.top)*config.h/r.height)];
    };
    board.onpointerdown=e=>{
      if(solved||e.button!==0||drag)return;
      board.setPointerCapture(e.pointerId);
      const [a,b]=point(e);
      drag={id:e.pointerId,dx:0,dy:0};
      if(a>=x&&a<x+config.n&&b>=y&&b<y+config.n){drag.dx=a-x;drag.dy=b-y;}
      else move(a,b);
    };
    board.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      const [a,b]=point(e);
      if(a-drag.dx!==x||b-drag.dy!==y)drag.moved=true;
      move(a-drag.dx,b-drag.dy);
    };
    board.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      if(!drag.moved)move(...point(e));
      drag=null;if(config.auto)verify();
    };
    board.onlostpointercapture=()=>{drag=null;};
    board.onkeydown=e=>{
      const offset={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(offset){e.preventDefault();move(x+offset[0],y+offset[1]);}
      if(e.key==="Enter"||e.key===" "){e.preventDefault();if(!e.repeat)verify();}
    };
    if(incoming){
      $("root").querySelector(".bk-panel").remove();$("print").remove();
      $("heading").insertAdjacentHTML("afterend",'<span class="bk-signature">Gordey_ap01</span>');
      $("new").innerHTML=icon("reset")+"Сначала";
      $("root").querySelector(".bk-sample strong").textContent="Найди образец";
      reset();return;
    }
    B.setupShare(()=>({
      id:"board",title:"Найди сочетание в окошке",total:cards.length,validate:readBoard,
      details:`Поле ${config.w} × ${config.h} · Окошко ${config.n} × ${config.n} · Карточек — ${cards.length}`,
      data:{format:"bukvokrug-window-1",config:{...config},grid,order:cards.map(c=>c.id),page:index}
    }),"window");
    $("full").classList.remove("bk-main");
    function change(){
      if(config.w===config.n&&config.h===config.n)config.w++;
      reset();save("windowV1",config);
    }
    $("preset").onchange=e=>{config.kind=e.target.value;Object.assign(config,presets[config.kind]);change();};
    for(const k of ["w","h","n","rounds"]){
      $(k).oninput=e=>{if($(k+"Out"))$(k+"Out").value=e.target.value;};
      $(k).onchange=e=>{
        config[k]=+e.target.value;
        if(k==="rounds"){deal();save("windowV1",config);}
        else{config.kind="custom";change();}
      };
    }
    $("every").onchange=e=>{config.every=e.target.checked;deal();save("windowV1",config);};
    for(const k of ["hint","auto"])$(k).onchange=e=>{config[k]=e.target.checked;sync();save("windowV1",config);};
    for(const k of ["colors","shapes"]){
      $("root").querySelectorAll("[data-"+k+"]").forEach(el=>el.onclick=()=>{
        const c=el.dataset[k];
        config[k]=config[k].includes(c)?config[k].replace(c,""):config[k]+c;
        config.kind="custom";change();
      });
    }
    $("print").onclick=()=>print(sheets(grid,config.n,cards));
    reset();
  }
  Object.assign(B,{$,esc,icon,btn,range,select,check,shuffle,load,save,print,frame,contacts,windowGame,readBoard,
    open(kind,texts){
      collapse();
      const root=$("root");
      root.hidden=!kind;
      if(!kind){root.replaceChildren();return;}
      if(kind==="window")windowGame();
      else B.tales(texts);
    },
    handouts:()=>[...sheets(source,2,targets(source,2)),...B.stories.map(t=>[t.title,B.paperStory(t)])]
  });
})(Bukvi);
