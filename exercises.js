"use strict";

const exerciseHeadings = {
  spin:["Вращающиеся буквы","Читай текст вслух, пока буквы кружатся на своих местах."],
  spiral:["Текст по спирали","Следи за изгибами спирали и читай слова по порядку."],
  flip:["Перевёрнутый текст","Попробуй прочитать строки, не поворачивая экран."]
};
const placements = ["Слева вверху","Вверху","Справа вверху","Слева","В центре","Справа","Слева внизу","Внизу","Справа внизу"];
function exerciseOptions(input) {
  const values = input || {};
  const pick = (key,choices) => choices.includes(values[key]) ? values[key] : choices[0];
  return {
    kind:pick("kind",Object.keys(exerciseHeadings)),
    shape:pick("shape",["round","square","triangle"]),
    direction:pick("direction",["out","in"]),
    position:Number.isInteger(values.position) && placements[values.position] ? values.position : 4,
    drift:values.drift === true,
    flow:pick("flow",["up","down","still"]),
    upside:values.upside !== false, bottomFirst:values.bottomFirst === true,
    backwards:values.backwards === true, mirror:values.mirror === true
  };
}

// Sample each path by distance so the letters maintain their spacing on bends.
function spiralPath(shape,diameter,em) {
  const pitch = em*1.42, radius = diameter/2;
  const outline = document.createElementNS("http://www.w3.org/2000/svg","path");
  let path = "";
  if (shape === "round") {
    const end = (radius-em*.94)/pitch*2*Math.PI;
    for (let a=0;a<=end;a+=.045) {
      const r = radius-pitch*a/(2*Math.PI);
      path += (a ? "L" : "M")+r*Math.sin(a)+" "+(-r*Math.cos(a));
    }
  } else {
    // Keep successive sides parallel. Shorten each new edge by the
    // projection of the line spacing onto the preceding side.
    const triangular=shape==="triangle";
    const turn=triangular ? 2*Math.PI/3 : Math.PI/2;
    const points=[[0,0]];
    for (let i=0;;i++) {
      const step=triangular ? Math.max(0,i-1) : Math.max(0,Math.floor((i-1)/2));
      const side=diameter-step*pitch/Math.sin(turn);
      if (side<em*1.05) break;
      const angle=(triangular ? Math.PI/3 : 0)+i*turn;
      const [x,y]=points.at(-1);
      points.push([x+side*Math.cos(angle),y+side*Math.sin(angle)]);
    }
    const toward = (p,q) => {
      const dx=q[0]-p[0], dy=q[1]-p[1];
      const t=Math.min(.45,em*(triangular ? 2.15 : 1.2)/Math.hypot(dx,dy));
      return [p[0]+t*dx,p[1]+t*dy];
    };
    path = "M"+points[0];
    for (let i=1;i<points.length-1;i++) {
      const p=points[i];
      path += "L"+toward(p,points[i-1])+"Q"+p+" "+toward(p,points[i+1]);
    }
    path += "L"+points.at(-1);
  }
  outline.setAttribute("d",path);
  const length = outline.getTotalLength(), count = Math.ceil(length/Math.max(2,em*.15));
  const points = Array.from({length:count+1},(_,i)=>outline.getPointAtLength(i*length/count));
  const bounds = outlineBounds(points);
  function point(distance) {
    const t=Math.min(count,Math.max(0,distance*count/length));
    const i=Math.min(count-1,Math.floor(t)), a=points[i], b=points[i+1];
    return {x:a.x+(b.x-a.x)*(t-i)-bounds.x,y:a.y+(b.y-a.y)*(t-i)-bounds.y};
  }
  return {length,point,...bounds};
}
function outlineBounds(points) {
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
  const left=Math.min(...xs), top=Math.min(...ys);
  const w=Math.max(...xs)-left, h=Math.max(...ys)-top;
  return {x:left+w/2,y:top+h/2,w,h};
}

function createSpiral(canvas,edit) {
  const ctx=canvas.getContext("2d");
  let options, color, size, source=[], run=[], path, hits=[];
  let width, height, dpr, em, period, offset=0, phase=0;
  function layout() {
    if (!options) return;
    width=canvas.clientWidth; height=canvas.clientHeight;
    if (!width || !height) return;
    dpr=Math.min(2,window.devicePixelRatio || 1);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    const space=Math.min(width,height);
    em=Math.min(65,space/(options.shape==="triangle" ? 15.4 : 13.8))*size/40;
    const centered=options.position===4 && !options.drift;
    const diameter=(space-2.1*em)*(centered ? 1 : .73);
    path=spiralPath(options.shape,diameter,em);
    ctx.textAlign="center";ctx.textBaseline="middle";
    const metrics=new Map();
    let distance=0;
    run=source.map(({ch,el})=>{
      const scale=(parseFloat(el?.style.fontSize)||100)/100;
      const font="760 "+(em*scale)+"px Nunito, sans-serif";
      const key=ch+font;
      if (!metrics.has(key)) {
        ctx.font=font;
        metrics.set(key,ctx.measureText(ch).width+em*.055);
      }
      const advance=metrics.get(key);
      distance+=advance;
      return {ch,el,font,scale,d:distance-advance/2};
    });
    period=distance+em*2.7;
    draw(0);
  }
  function draw(delta) {
    if (!path || !width || !height || !options || !run.length) return;
    offset+=delta*1.75*(options.direction==="out" ? -1 : 1);
    phase+=delta*.38;
    let px=options.position%3/2, py=Math.floor(options.position/3)/2;
    if (options.drift) {
      px=.5+.5*Math.sin(phase);py=.5+.5*Math.sin(phase*1.53);
    }
    const cx=width/2+(px-.5)*Math.max(0,width-path.w-em*2.15);
    const cy=height/2+(py-.5)*Math.max(0,height-path.h-em*2.15);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.fillStyle=color;
    hits=[];
    // Skip offscreen characters, including for very long custom texts.
    let start=((offset*em)%period+period)%period-period;
    let low=0,high=run.length;
    while (low<high) {
      const mid=(low+high)>>1;
      if (run[mid].d+start<0) low=mid+1; else high=mid;
    }
    for (let i=low;start<path.length;i++) {
      if (i===run.length) {start+=period;i=0;}
      const item=run[i], s=start+item.d;
      if (s>path.length) break;
      if (!item.ch.trim()) continue;
      const p=path.point(s), a=path.point(s-em*.28), b=path.point(s+em*.28);
      const x=cx+p.x,y=cy+p.y;
      ctx.save();
      ctx.translate(x,y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
      ctx.font=item.font;ctx.fillText(item.ch,0,0);ctx.restore();
      if (item.el) hits.push({x,y,el:item.el,r:em*item.scale*.57});
    }
  }
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    let target, best=Infinity;
    for (const {x,y,el,r} of hits) {
      const distance=Math.hypot(e.clientX-rect.left-x,e.clientY-rect.top-y);
      if (distance<r && distance<best) {target=el;best=distance;}
    }
    if (target) edit(target);
  };
  new ResizeObserver(layout).observe(canvas);
  document.fonts.ready.then(layout);
  return {
    reset(settings,letters,letterSize,ink) {
      options=settings;source=letters;size=letterSize;color=ink;
      offset=phase=0;path=null;hits=[];run=[];
      if (options) layout();
    },
    resize(letterSize) {size=letterSize;layout();},
    recolor(ink) {color=ink;draw(0);},
    draw
  };
}
