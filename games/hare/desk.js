const $=id=>document.getElementById(id)
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const media={
 movie:[
  ['vk','Клип ВКонтакте','1080 × 1920','0:26','cover','vk'],
  ['rutube','RUTUBE Shorts','1080 × 1920','0:16','cover-short','rutube'],
  ['wide','На широком экране','1920 × 1080','0:26','cover-wide','vk']],
 story:[
  ['story-1','Ждёте в кафе?','Опрос · 10:00','0:05','story-1','story-1','story-clean-1'],
  ['story-2','Сколько касаний?','Загадка · 10:01','0:06','story-2','story-2'],
  ['story-3','Теперь ведёт ребёнок','Картинки · 10:02','0:06','story-3','story-3','story-clean-3']],
 card:[
  ['max-1','Правила игры','MAX · 1 из 3','',null,null,null,'На зайца касаемся стола. На ворону даём рукам отдохнуть.'],
  ['max-2','Первый круг вместе','MAX · 2 из 3','',null,null,null,'Заяц, заяц, ворона, заяц, ворона. Перед каждым показом говорим «Смотри».'],
  ['max-3','Теперь ведёт ребёнок','MAX · 3 из 3','',null,null,null,'Отдайте картинки ребёнку и ждите сигнала. В очереди можно касаться коленей.'],
  ['ok','Два героя. Два сигнала.','Одноклассники · 1:1','',null,null,null,'Заяц на лугу и ворона на ветке. Уши и перо.'],
  ['pin','Игра за столом','Pinterest · 2:3','',null,null,null,'Два листочка и фломастер. Уши — коснись стола. Перо — дай рукам отдохнуть.'],
  ['cover','Обложка клипа','Вертикальная · 9:16','',null,null,null,'Заяц и ворона. Коснуться или ждать? Две карточки за столом.'],
  ['cover-wide','Широкая обложка','Горизонтальная · 16:9','',null,null,null,'Заяц и ворона. Игра № 01 для детей 3–7 лет.']]
}
const dl=(src,label='Скачать',ico=false)=>'<a download href="'+src+'">'+(ico?svg('down'):'')+label+'</a>'
const card=([id,title,label,time,poster,sub,clean,alt],i)=>'<article class="asset"><button class="thumb" data-item="'+i+'" aria-label="Открыть — '+title+'"><img loading="lazy" src="'+(poster||id)+'.webp" alt="'+(alt||'')+'">'+(time?'<span class="length">'+svg('play')+time+'</span>':'')+'</button><h3>'+title+'</h3><span class="meta">'+label+'</span><div class="files">'+dl(id+(time?'.mp4':'.jpg'),time?'Видео':'Скачать JPG',true)+(poster&&poster.startsWith('cover')?dl(poster+'.jpg','Обложка'):'')+(clean?dl(clean+'.mp4','Под стикер'):'')+(sub?dl(sub+'.srt','SRT'):'')+'</div></article>'
function copies(){
 $('shelf').innerHTML='<div class="forcopy"><b>1 января 2027 · Владивосток</b>'+dl('texts.txt','Скачать тексты',true)+'</div>'
 copyList.forEach(([name,time,file,txt],i)=>{
  if(i===9)$('shelf').insertAdjacentHTML('beforeend','<h3 class="sub">Резервные публикации</h3>')
  let d=document.createElement('details');d.open=i===0
  d.innerHTML='<summary><span>'+time+'</span>'+name+'</summary><span class="meta">'+file+'</span><pre></pre><button>'+svg('copy')+'Скопировать</button>'
  let pre=d.querySelector('pre');pre.textContent=txt
  let btn=d.querySelector('button')
  btn.onclick=async()=>{try{await navigator.clipboard.writeText(txt);btn.textContent='Скопировано'}catch{
   let range=document.createRange();range.selectNodeContents(pre);let sel=window.getSelection();sel.removeAllRanges();sel.addRange(range)
   btn.textContent=document.execCommand('copy')?'Скопировано':'Текст выделен'}
   setTimeout(()=>btn.innerHTML=svg('copy')+'Скопировать',2100)}
  $('shelf').append(d)
 })
}
function show(cat){
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.show===cat)))
 if(cat==='copy'){copies();return}
 $('shelf').innerHTML='<div class="grid">'+media[cat].map(card).join('')+'</div>'+(cat==='story'?'<p class="note">Истории идут по порядку. Для публикации со стикерами скачайте версии «Под стикер». В первой добавьте опрос «Что есть под рукой?» с вариантами «Бумага» и «Только ладони». В третьей добавьте <a target="_blank" rel="noopener" href="print-02.pdf">ссылку на картинки</a>.</p>':'')
 $('shelf').querySelectorAll('button[data-item]').forEach(b=>b.onclick=()=>openMedia(cat,+b.dataset.item))
}
let current=0,group='movie',v=$('viewer'),display=$('display'),swipe
function clearPlayer(){
 let movie=display.querySelector('video')
 if(movie){movie.onended=null;movie.pause();movie.removeAttribute('src');movie.load()}
 display.replaceChildren()
}
function openMedia(g,i){
 clearPlayer();group=g
 let rows=media[g];current=(i+rows.length)%rows.length
 let [id,title,label,dur,poster,sub,clean,alt]=rows[current],src=id+(dur?'.mp4':'.jpg')
 $('selected').textContent=title
 $('counter').textContent=(current+1)+' / '+rows.length
 $('save').href=src
 if(!v.open)v.showModal()
 if(dur){
 let p=document.createElement('video');p.controls=true;p.playsInline=true;p.poster=poster+'.webp';p.src=src;p.setAttribute('aria-label',title)
 let cc=document.createElement('track');cc.kind='captions';cc.srclang='ru';cc.label='Русский';cc.src=sub+'.vtt';p.append(cc)
 display.append(p)
 p.onended=()=>{if(g==='story'&&current<2)openMedia(g,current+1)}
 p.play().catch(()=>{})
 }else{
 let pic=new Image();pic.src=src;pic.alt=alt||title;display.append(pic)
 }
}
$('start').onclick=()=>openMedia('movie',matchMedia('(max-width:700px) and (orientation:portrait)').matches?0:2)
$('prev').onclick=()=>openMedia(group,current-1)
$('next').onclick=()=>openMedia(group,current+1)
$('close').onclick=()=>v.close()
v.addEventListener('close',clearPlayer)
v.onclick=e=>{if(e.target===v)v.close()}
v.onkeydown=e=>{if(e.target.tagName==='VIDEO')return;if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('prev').click()}
display.ontouchstart=e=>swipe=e.touches[0].clientX
display.ontouchend=e=>{if(group!=='card')return;let dx=e.changedTouches[0].clientX-swipe;if(Math.abs(dx)>60)openMedia(group,current+(dx<0?1:-1))}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{show(b.dataset.show);history.replaceState(null,'','#'+b.dataset.show)})
show(['movie','story','card','copy'].includes(location.hash.slice(1))?location.hash.slice(1):'movie')
