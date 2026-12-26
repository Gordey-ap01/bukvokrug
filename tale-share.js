"use strict";

// Gordey_ap01 · A story owns its publishing channel. It never writes to the trainer's QR.
((B)=>{
  const {$,btn,icon,check}=B;
  const lastCopies=new Map();
  function saveQR(canvas,title){
    const sheet=document.createElement("canvas");
    const scale=3,side=canvas.width*scale;
    sheet.width=side+96;sheet.height=side+256;
    const c=sheet.getContext("2d");
    c.fillStyle="#fff";c.fillRect(0,0,sheet.width,sheet.height);
    c.imageSmoothingEnabled=false;c.drawImage(canvas,48,100,side,side);
    c.textAlign="center";c.fillStyle="#28243c";c.font="800 46px Nunito, sans-serif";
    c.fillText(title,sheet.width/2,80,side);
    c.fillStyle="#6042ae";c.font="800 32px Nunito, sans-serif";
    c.fillText("Буквокруг  ·  Gordey_ap01",sheet.width/2,side+161);
    c.fillStyle="#4a4659";c.font="600 26px Nunito, sans-serif";
    c.fillText("gordey.ap01@yandex.ru   ·   +7 909 862-29-98",sheet.width/2,side+209,side);
    const a=document.createElement("a");
    a.href=sheet.toDataURL("image/png");a.download="QR — "+title.replace(/[^\p{L}\d -]/gu,"_")+" — Gordey_ap01.png";a.click();
  }
  B.saveQR=saveQR;
  B.setupTaleShare=snapshot=>B.setupShare(snapshot,"tale");
  B.setupShare=(snapshot,view,trigger=$("share"))=>{
    const tale=view==="tale",workshop=view==="game";
    const kind=tale?"picture-story":workshop?"workshop-game":"window-game";
    const noun=tale?"сказки":"игры";
    $("root").insertAdjacentHTML("beforeend",`<dialog class="bk-dialog" id="bk-sharing" aria-labelledby="bk-sharingTitle">
      <div class="bk-dialogtop"><h2 id="bk-sharingTitle">${tale?"Сказка":"Игра"} на планшете</h2><button class="bk-x" type="button" aria-label="Закрыть" id="bk-endShare">${icon("close")}</button></div>
      <div class="bk-sendSetup">
      <div class="bk-share-info"><strong id="bk-shareTitle"></strong><p id="bk-shareDetails"></p></div>
      <fieldset id="bk-sendOptions">
        <legend>Вид ссылки</legend>
        <div class="bk-linkKinds">
          <label><input name="storyLink" type="radio" value="copy" id="bk-useCopy" checked>Копия на 90 дней</label>
          <label><input name="storyLink" type="radio" value="live" id="bk-useLive">Постоянный QR</label>
        </div>
        <p id="bk-shareNote"></p>
        ${check("currentPart","Начать с текущей части",true)}
        ${check("withWords","Оставить открытые слова",false)}
      </fieldset>
      </div>
      <div id="bk-readyLink" hidden>
        <canvas id="bk-code" role="img" aria-label="QR-код занятия"></canvas>
        <div class="bk-linkline"><input id="bk-address" type="url" aria-label="Ссылка на занятие" readonly spellcheck="false">
          ${btn("copyAddress","Скопировать","copy","bk-main")}</div>
        <div class="bk-linkActions">
          <a id="bk-testLink" target="_blank" rel="noopener noreferrer">Открыть ${tale?"сказку":"игру"}</a>
          ${btn("saveCode","Скачать QR","save")}${btn("sendStory","Отправить","send")}
        </div>
      </div>
      <p role="status" id="bk-sendStatus"></p>
      ${btn("publishStory","Создать QR-код и ссылку","qr","bk-main")}
      <p class="bk-tip">Любой, у кого есть ссылка или код, сможет ${tale?"прочитать эту сказку. Другие сказки и редактор останутся у вас.":"открыть эту игру. Настройки на планшете будут скрыты."}</p>
    </dialog>`);
    const dialog=$("sharing"),status=$("sendStatus"),submit=$("publishStory"),group=$("sendOptions");
    const current=$("currentPart"),answers=$("withWords"),address=$("address"),live=$("useLive");
    let source,channel,job,version=0,author,revision;
    function payload(){
      if(!tale)return {...source.data,page:current.checked?source.data.page:0};
      return {...source.data,page:current.checked?source.data.page:0,answers:answers.checked?source.data.answers:[]};
    }
    function present(link,message){
      address.value=link;$("testLink").href=link;
      showLessonQR($("code"),link);
      $("readyLink").hidden=false;submit.hidden=true;
      $("sendStory").hidden=!navigator.share;
      status.textContent=message;
      requestAnimationFrame(()=>{
        if(!dialog.open||$("readyLink").hidden)return;
        const code=$("code").getBoundingClientRect(),box=dialog.getBoundingClientRect();
        if(code.bottom>box.bottom-64||code.top<box.top)dialog.scrollTop+=code.top-box.top-58;
      });
    }
    function showCopy(record){
      const date=new Date(record.expires).toLocaleDateString("ru-RU");
      present(record.link,"Наведите камеру планшета на код. Копия доступна до "+date+".");
    }
    function reset(){
      version++;job?.abort();job=null;
      submit.hidden=false;submit.disabled=false;group.disabled=false;
      $("readyLink").hidden=true;address.value="";$("testLink").removeAttribute("href");
      status.textContent="";status.classList.remove("bk-problem");
      submit.innerHTML=icon("qr")+(live.checked?"Создать постоянный QR":"Создать QR-код и ссылку");
    }
    function fail(text){
      status.classList.add("bk-problem");status.textContent=text;
    }
    async function prepare(){
      reset();author=null;revision=null;
      const ticket=version;
      $("shareNote").textContent=live.checked?
        "Отдельный код этой "+noun+". Обновляйте его после правок в этом браузере. На планшете откройте ссылку заново.":
        "Сохранится этот вариант "+noun+". Дальнейшие правки его не изменят.";
      if(!window.crypto?.subtle){
        submit.disabled=true;fail("Для создания ссылки откройте сайт через HTTPS в современном браузере.");return;
      }
      const json=JSON.stringify(payload());
      if(!live.checked){
        const copy=lastCopies.get(channel);
        if(copy&&copy.expires>Date.now()&&copy.json===json)showCopy(copy);
        return;
      }
      submit.disabled=true;status.textContent="Проверяем постоянный код…";
      const controller=job=new AbortController();
      const timer=setTimeout(()=>controller.abort(),15000);
      try{
        const owner=await authorRecord(null,channel);
        if(ticket!==version)return;
        const remote=owner?await liveRevision(owner.id,controller.signal):null;
        const hash=remote?await sha256Hex(new TextEncoder().encode(json)):null;
        if(ticket!==version)return;
        author=owner;revision=remote;status.textContent="";submit.disabled=false;
        if(remote&&remote===owner.revision&&owner.fingerprint===hash){
          present(permanentLink(owner,view),"Код уже готов. Наведите на него камеру планшета.");
        }else if(remote){
          status.textContent="По этому коду пока открывается другая версия. После обновления сам код останется прежним.";
          submit.innerHTML=icon("reset")+"Обновить "+(tale?"сказку":"игру")+" по прежнему QR";
        }
      }catch{
        if(ticket===version){
          fail("Не удалось проверить постоянный код. Проверьте подключение и доступ к хранилищу браузера или выберите копию.");
          submit.textContent="Повторить проверку";submit.disabled=false;
          revision=undefined;
        }
      }finally{clearTimeout(timer);if(ticket===version)job=null;}
    }
    trigger.onclick=()=>{
      source=snapshot();channel=(tale?"story":view)+":"+source.id;
      const {story,settings,page,answers:opened=[]}=source.data;
      $("shareTitle").textContent=tale?story.title:source.title;
      if(tale){
        const imageInfo=settings.mode==="plain"?"Без картинок":"Картинок — "+source.count;
        $("shareDetails").textContent=[$("mode").selectedOptions[0].textContent,imageInfo,settings.font+" пкс"].join(" · ");
      }else $("shareDetails").textContent=source.details;
      current.parentElement.hidden=page===0;current.checked=page>0;
      current.nextSibling.textContent=`Начать с ${tale?"части":workshop?"раунда":"карточки"} ${page+1} из ${source.total}`;
      answers.parentElement.hidden=!opened.length;answers.checked=false;
      $("useCopy").checked=true;
      dialog.showModal();dialog.scrollTop=0;prepare();
    };
    group.onchange=prepare;
    submit.onclick=async()=>{
      if(live.checked&&revision===undefined){prepare();return;}
      const ticket=version;
      const controller=job=new AbortController();
      const timer=setTimeout(()=>controller.abort(),90000);
      submit.disabled=true;group.disabled=true;status.classList.remove("bk-problem");
      status.textContent=tale?"Сохраняем сказку с картинками…":"Сохраняем игру и настройки…";
      try{
        const data=payload();
        if(tale)B.decodeStory(data);else source.validate(data);
        const info={kind,title:tale?data.story.title:source.title};
        const json=JSON.stringify(data);
        const file=new File([json],tale?"story.json":"game.json",{type:"application/json"});
        if(file.size>8*1024*1024)throw new Error("Сказка больше 8 МБ. Уменьшите число загруженных рисунков.");
        if(live.checked){
          const owner=author||await getOrCreateAuthor(channel);
          const fingerprint=await sha256Hex(new TextEncoder().encode(json));
          if(ticket!==version)return;
          await publishPermanent(owner,revision,info,file,controller.signal,channel,fingerprint);
          if(ticket!==version)return;
          present(permanentLink(owner,view),revision?"Готово! Откройте прежнюю ссылку на планшете заново.":"Готово! Наведите камеру планшета на код или скопируйте ссылку.");
        }else{
          const copy=await createLessonLink(info,file,controller.signal);
          if(ticket!==version)return;
          if(lastCopies.size>=4)lastCopies.delete(lastCopies.keys().next().value);
          lastCopies.set(channel,{...copy,json});showCopy(copy);
        }
      }catch(error){
        if(ticket===version)fail(error instanceof TypeError||controller.signal.aborted?
          "Не удалось связаться с хранилищем. Проверьте интернет и повторите.":error.message);
      }finally{
        clearTimeout(timer);
        if(ticket===version){job=null;submit.disabled=false;group.disabled=false;}
      }
    };
    $("endShare").onclick=()=>dialog.close();
    dialog.onclose=()=>{reset();source=null;};
    address.onclick=()=>address.select();
    $("copyAddress").onclick=async()=>{
      try{await navigator.clipboard.writeText(address.value);status.textContent="Ссылка скопирована.";}
      catch{address.focus();address.select();status.textContent="Ссылка выделена. Выберите «Копировать» в меню устройства.";}
    };
    $("saveCode").onclick=()=>saveQR($("code"),$("shareTitle").textContent);
    $("sendStory").onclick=async()=>{
      try{await navigator.share({title:$("shareTitle").textContent,url:address.value});}
      catch(e){if(e.name!=="AbortError")status.textContent="Скопируйте ссылку и отправьте её в удобном приложении.";}
    };
  };
})(Bukvi);
