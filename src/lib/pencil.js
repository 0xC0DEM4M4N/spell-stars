/* The home page's handwriting: a small canvas engine that draws single-stroke
   letters with a soft pencil (light themes) or chalk (dark themes).

   title(o)  writes one heading as it scrolls into view.
   story(o)  runs the header: the name, a word search from one
             week's words, sheets made from your own words, the features grid, then the splash with its looping doodles.

   Both return { go, pause, dispose, ... }. They stop while off screen or in a
   hidden tab, and draw everything at once when reduced motion is on
   (data-reduced-motion on <html>, set by ThemeContext). The letters
   live in handLetters.js.
   Loaded on demand by components/home/usePencil.js.

   On anything wider than a phone, several pieces of writing can be in view
   together, so they take turns (see `desk`): only one is ever being written. */
/* eslint-disable */
import { G, CAP, CW, sample, kid, isCap, advOf } from './handLetters';
const N=new Float32Array(65536);{let s=11;for(let i=0;i<65536;i++){s=(s*16807)%2147483647;N[i]=s/2147483647}}
const grain=(x,y)=>N[((y&255)<<8)|(x&255)];
const wob=t=>Math.sin(t*.021)+.6*Math.sin(t*.047+1.3);
const GONE={};
/* Whose turn it is to write. `story` is the header, `cur` the heading being
   written, `q` the headings on screen waiting their turn. The header stops while
   a heading is written, then carries on. If the header is still fully in view it
   is the thing being watched, so the heading is simply shown, already written. */
const desk={story:null,cur:null,q:[]};
const wide=()=>window.innerWidth>760;
const top=h=>h.getBoundingClientRect().top;
function nextTurn(){
  if(!desk.cur&&desk.q.length){desk.q.sort((a,b)=>top(a.host)-top(b.host));const n=desk.q.shift();
    if(desk.story&&desk.story.watched()){n.go(false);nextTurn();return}
    desk.cur=n.host;n.go(true)}
  if(desk.story)desk.story.hold(!!desk.cur)}
function join(host,go){if(!wide()){go(true);return}if(desk.cur===host||desk.q.some(n=>n.host===host))return;desk.q.push({host,go});
  /* headings that arrive together are sorted before the first one starts */
  setTimeout(nextTurn,60)}
function leave(host){desk.q=desk.q.filter(n=>n.host!==host);if(desk.cur===host){desk.cur=null;nextTurn()}}
function studio(o){
  const {canvas,pencil,shade}=o,ctx=canvas.getContext('2d'),host=canvas.parentElement;
  const S={w:1,h:1,run:0,paused:false,held:false,vis:true,x:0,y:0,a:0,ang:-52,lift:1,z:1,dead:false,wait:[],col:null};
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>{const d=document.documentElement.dataset.reducedMotion;return d===undefined?mq.matches:d==='true'};
  let last=0,raf=0;
  const loop=n=>{raf=0;if(S.dead)return;const dt=Math.min((n-last)/1000||.016,.04);last=n;if(!S.paused&&!S.held&&S.vis&&!document.hidden){const w=S.wait;S.wait=[];w.forEach(f=>f(dt))}if(S.wait.length)raf=requestAnimationFrame(loop)};
  const frame=()=>new Promise(r=>{S.wait.push(r);if(!raf)raf=requestAnimationFrame(loop)});
  const L=()=>460*S.z;
  function place(){const k=S.z,r=S.ang*Math.PI/180;pencil.style.transform=`translate(${S.x}px,${S.y-S.lift*16}px) rotate(${S.ang}deg) scale(${k}) translate(${-S.a*460}px,-22px)`;
    if(shade)shade.style.transform=`translate(${S.x+S.lift*16}px,${S.y+S.lift*5}px) rotate(${S.a>.5?-26:-26}deg) scale(${k}) translate(0px,-11px)`}
  function colour(c){S.col=c;pencil.style.setProperty('--lead',c.lead);pencil.style.setProperty('--b1',c.b1);pencil.style.setProperty('--b2',c.b2);pencil.style.setProperty('--b3',c.b3)}
  function dab(x,y,w,c,al){ctx.fillStyle=c;const r=w/2,n=Math.max(5,Math.round(w*1.5));
    ctx.globalAlpha=al*.2;ctx.beginPath();ctx.arc(x,y,r*.86,0,7);ctx.fill();
    for(let i=0;i<n;i++){const a=Math.random()*6.283,q=Math.sqrt(Math.random())*r*1.08,px=x+Math.cos(a)*q,py=y+Math.sin(a)*q,g=grain(px*1.3|0,py*1.3|0);if(g<.26)continue;ctx.globalAlpha=al*(.25+g*.6);const s=.8+Math.random()*1.1;ctx.fillRect(px,py,s,s)}ctx.globalAlpha=1}
  function ink(pts,i,st){const p=pts[i],k=i/pts.length,pr=.82+.18*Math.sin(Math.min(1,k*5)*1.57)+.05*wob(i);const j=st.wob*wob(i+st.seed);dab(p[0]+j,p[1]+st.wob*wob(i*1.1+90+st.seed),st.w*pr,st.c,st.al||1)}
  const chk=id=>{if(id!==S.run||S.dead)throw GONE};
  async function go(x,y,id,t=.34,to={}){if(still())return;const a0=S.a,an0=S.ang,x0=S.x,y0=S.y,l0=S.lift,a1=to.a??S.a,an1=to.ang??(a1>.5?128:-52);const d=Math.hypot(x-x0,y-y0);t=Math.max(t*Math.min(1,.35+d/320),to.a!==undefined?.55:t<.2?.03:.06);let k=0;
    while(k<1){const dt=await frame();chk(id);k=Math.min(1,k+dt/t);const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;S.x=x0+(x-x0)*e;S.y=y0+(y-y0)*e;S.a=a0+(a1-a0)*e;S.ang=an0+(an1-an0)*e;S.lift=Math.max(l0*(1-e),Math.sin(e*3.14)*Math.min(1.6,.25+d/260+(to.a!==undefined?2:0)));if(to.end!==undefined)S.lift=l0+(to.end-l0)*e;place()}}
  async function stroke(pts,st,id){st={wob:.5,seed:Math.random()*900|0,v:900,...st};
    if(st.clip){ctx.save();ctx.clip(st.clip)}
    if(still()||st.now){for(let i=0;i<pts.length;i++)ink(pts,i,st);if(st.clip)ctx.restore();return}
    if(st.clip)ctx.restore();
    await go(pts[0][0],pts[0][1],id,st.hop||.34);
    let f=0;const gap=Math.max(.5,Math.hypot(pts[1][0]-pts[0][0],pts[1][1]-pts[0][1]));
    while(f<pts.length-1){const dt=await frame();chk(id);const k=f/pts.length,v=st.v*(.5+.5*Math.sin(Math.PI*Math.min(1,Math.max(.12,k*.9+.1))));const nf=Math.min(pts.length-1,f+v*dt/gap);
      if(st.clip){ctx.save();ctx.clip(st.clip)}for(let i=Math.ceil(f);i<=nf;i++)ink(pts,i,st);if(st.clip)ctx.restore();f=nf;const p=pts[f|0];S.x=p[0];S.y=p[1];S.lift=0;S.ang=-52+3*wob(f*.8);place()}}
  /* rub out a box with the other end of the pencil; leaves a faint ghost */
  async function rub(b,id){const pr=ctx.getTransform().a,mk=()=>{const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;return c},snap=mk(),mask=mk(),tmp=mk(),mx=mask.getContext('2d'),tx=tmp.getContext('2d');snap.getContext('2d').drawImage(canvas,0,0);mx.scale(pr,pr);const show=()=>{tx.globalCompositeOperation='source-over';tx.globalAlpha=1;tx.clearRect(0,0,tmp.width,tmp.height);tx.drawImage(snap,0,0);tx.globalCompositeOperation='destination-out';tx.globalAlpha=.92;tx.drawImage(mask,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(tmp,0,0);ctx.restore()};
    const done=()=>{mx.globalAlpha=1;mx.fillRect(b.x,b.y,b.w,b.h);show()};
    if(still()){done();return}
    const R=46*S.z+10,rows=Math.max(1,Math.round(b.w/(R*1.15)));
    await go(b.x+R*.5,b.y+b.h*.7,id,.7,{a:1});let k=0;const T=.42*rows+.35;
    while(k<1){const dt=await frame();chk(id);const k0=k;k=Math.min(1,k+dt/T);
      for(let q=0;q<5;q++){const u=k0+(k-k0)*q/5,x=b.x+R*.4+u*(b.w-R*.6)+Math.sin(u*rows*15)*R*.35,y=b.y+b.h*(.5-.46*Math.cos(u*rows*14));mx.save();mx.beginPath();mx.rect(b.x,b.y,b.w,b.h);mx.clip();mx.globalAlpha=.7;mx.beginPath();mx.arc(x,y,R,0,7);mx.fill();mx.restore();S.x=x;S.y=y;S.lift=0;S.ang=128+Math.sin(u*rows*28)*4}
      show();place()}
    done()}
  async function rest(t,id){if(still())return;while(t>0){t-=await frame();chk(id)}}
  async function wipe(id){if(still()){ctx.clearRect(0,0,S.w,S.h);return}let k=1;while(k>0){k-=(await frame())*3;chk(id);canvas.style.opacity=Math.max(0,k)}ctx.clearRect(0,0,S.w,S.h);canvas.style.opacity=1}
  function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h||(w===S.w&&h===S.h))return;const d=Math.min(devicePixelRatio||1,2);S.w=w;S.h=h;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);S.z=Math.min(1,Math.max(.5,w/900));start()}
  function start(){const id=++S.run;S.wait=[];canvas.style.opacity=1;ctx.clearRect(0,0,S.w,S.h);pencil.style.opacity=still()||o.text?0:1;if(shade)shade.style.opacity=still()||o.text?0:1;Promise.resolve(o.play(api,id)).catch(e=>{if(e!==GONE)throw e})}
  const api={pencilShow(v){pencil.style.opacity=v;if(shade)shade.style.opacity=v},S,ctx,sample,go,stroke,rub,rest,wipe,colour,place,still,start,chk,frame,dab,clear(){ctx.clearRect(0,0,S.w,S.h)}};
  const ro=new ResizeObserver(size);ro.observe(host);
  const io=new IntersectionObserver(e=>{S.vis=e[0].isIntersecting});io.observe(host);
  const rr=()=>start();mq.addEventListener('change',rr);
  api.pause=v=>{S.paused=v};api.replay=()=>{};api.dispose=()=>{S.dead=true;S.run++;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();mq.removeEventListener('change',rr)};
  size();return api}
const LEAD={lead:'#2b303b',b1:'#ffd35c',b2:'#fbbf24',b3:'#d99a08'},ORANGE={lead:'#d9480f',b1:'#ff8a4c',b2:'#ea580c',b3:'#b53f06'},WHITE={lead:'#ffffff',b1:'#ffffff',b2:'#e6ebf2',b3:'#b9c3d1'},CYAN={lead:'#22d3ee',b1:'#67e8f9',b2:'#09c4dc',b3:'#078b9d'},AMBER={lead:'#fbbf24',b1:'#ffd35c',b2:'#fbbf24',b3:'#c98a04'},OR2={lead:'#ff7a3d',b1:'#ff9a66',b2:'#f0651f',b3:'#b9440b'};
/* H: write it wrong, rub it out, put it right */
const STAR5='M5 -2.2L6.9 2.6L12 2.9L8 6.2L9.4 11.2L5 8.4L.6 11.2L2 6.2L-2 2.9L3.1 2.6Z',GOLD5={lead:'#f2a900',b1:'#ffd35c',b2:'#fbbf24',b3:'#c98a04'};
/* a line of handwriting; * is the drawn star. n is where t starts in its word. Returns strokes and width */
function line(P,t,sc,x0,y,n=0){let x=x0;const st=[];for(const c of t){if(c==='*'){const k=sc*.8;st.push({star:1,k,x:x+.35*sc+2*k,y:y+.4*sc,pts:P.sample(STAR5,k,x+.35*sc+2*k,y+.4*sc,1.6)});x+=11.6*sc;n++;continue}if(c!==' ')(isCap(c)?CAP[c]:G[c].slice(1)).forEach((d,j)=>st.push({pts:kid(P.sample(d,isCap(c)?sc*17/14:sc,x,isCap(c)?y-7*sc:y,1.5),c,n,j,sc,x,y,advOf(c))}));x+=advOf(c)*sc;n++}return {st,w:x-x0}}
const unit=t=>[...t].reduce((a,c)=>a+(c==='*'?11.6:advOf(c)),0);
function title(o){let done=false;const host=o.canvas.parentElement,ink=o.ink||'#2b303b';
  /* ask: the promise waiting for this heading to be on screen and have its turn */
  let ask=null,on=false;
  const io=new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;
    if(on){if(ask)join(host,ask);return}
    /* scrolled away halfway through: finish it, and let the next one start */
    if(desk.cur===host){done=true;api.start()}else leave(host)},{rootMargin:'0px 0px -14% 0px',threshold:.5});
  const turn=()=>new Promise(r=>{ask=w=>{ask=null;r(w)};if(on)join(host,ask)});
  const api=studio({...o,async play(P,id){leave(host);ask=null;const S=P.S;const sc=Math.max(1.85,Math.min(o.size||2.7,host.clientWidth/(o.fit||150))),adv=c=>c===' '?6.6:(CW[c]&&c===c.toUpperCase()&&/[A-Z]/.test(c)?CW[c]*1.214:G[c][0])+.6;
    const len=w=>[...w].reduce((a,c)=>a+adv(c),0)*sc,lines=[];let cur='';for(const w of o.text.split(' ')){const n=cur?cur+' '+w:w;if(cur&&len(n)>Math.min(host.clientWidth-14,o.max||9999)){lines.push(cur);cur=w}else cur=n}lines.push(cur);
    const lh=23*sc,H=Math.ceil(lines.length*lh+7*sc);if(Math.abs(host.clientHeight-H)>1){host.style.height=H+'px';return}
    S.z=.5;P.pencilShow(0);
    const st=[];lines.forEach((ln,i)=>{let x=4,y=(i*23+10.5)*sc,n=i*7;for(const c of ln){n++;if(c!==' '){const up=/[A-Z]/.test(c);(up?CAP[c]:G[c].slice(1)).forEach((d,j)=>st.push(kid(P.sample(d,up?sc*17/14:sc,x,up?y-7*sc:y,1.5),c,n,j,sc,x,y,adv(c))))}x+=adv(c)*sc}});
    const pen={c:ink,w:Math.max(4,sc*(o.wt||1.95)),v:o.v||1900,wob:sc*(o.size>4?.035:.07),hop:.17};
    if(done||P.still()){st.forEach(p=>P.stroke(p,{...pen,now:true},id));return}
    P.ctx.fillStyle=o.dot||'#7c8b9e';st.forEach(p=>{for(let i=0;i<p.length;i+=4){P.ctx.beginPath();P.ctx.arc(p[i][0],p[i][1],1.25,0,7);P.ctx.fill()}});
    const write=await turn();P.chk(id);if(!write){done=true;P.clear();st.forEach(p=>P.stroke(p,{...pen,now:true},id));return}await P.rest(.15,id);
    P.colour(LEAD);S.x=st[0][0][0]+70;S.y=st[0][0][1]-60;S.lift=1.5;P.place();P.pencilShow(1);
    for(const p of st)await P.stroke(p,pen,id);done=true;
    await P.go(S.x+90,S.y-50,id,.5,{end:2});P.pencilShow(0);leave(host)}});
  io.observe(host);const stop=api.dispose;api.dispose=()=>{io.disconnect();ask=null;stop();leave(host)};return api}
/* Year 2, week 14: words with the -tion ending. One grid for wide screens, one for phones */
const PUZ={"wd": [["pwbandlhwunyhnb", "meplylstationgs", "kakkbbmmllrvmme", "lmymotionrbwelc", "kpgvrbvgrwruvlt", "uuldpbwybewybai", "dfictionlmhnawo", "wpahwrdegmvwkvn"], [["station", 1, 6, 1, 12], ["fiction", 6, 1, 6, 7], ["motion", 3, 3, 3, 8], ["section", 1, 14, 7, 14]]], "wp": [["stationka", "arweklhvs", "wumrkwrge", "nmotionwc", "nbrvnpdet", "pyrelyhli", "fictionbo", "mlrhbyvln"], [["station", 0, 0, 0, 6], ["motion", 3, 1, 3, 6], ["fiction", 6, 0, 6, 6], ["section", 1, 8, 7, 8]]]};
/* story: name -> logo, word search, your own sheets, montage, collage */
const ring5=(x,y,r)=>`M${x} ${y-r}C${x-r*1.33} ${y-r} ${x-r*1.33} ${y+r} ${x} ${y+r}C${x+r*1.33} ${y+r} ${x+r*1.33} ${y-r} ${x} ${y-r}`;const st5=(x,y,R)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?R*.46:R;d+=(i?'L':'M')+(x+Math.cos(a)*q).toFixed(1)+' '+(y+Math.sin(a)*q).toFixed(1)}return d+'Z'};
/* each drawing: [colour, path]; an f in front shades the shape in with the side of the pencil */
const PICS=[
 [['fa','M26 62H48L82 36V124L48 98H26Z'],['k','M28 62H48L82 36V124L48 98H28C23 98 21 96 21 91V69C21 64 23 62 28 62Z'],['k','M48 62V98'],['c','M97 62C105 73 105 87 97 98'],['c','M112 50C127 68 127 92 112 110'],['o','M127 38C149 64 149 96 127 122']],
 [['k','M50 56L55 14C72 9 92 19 110 13L113 56'],['c','M64 26C76 23 88 30 102 26M62 38C76 35 90 42 104 38'],['fc','M24 58H134V108H24Z'],['k','M34 56H124C131 56 135 60 135 66V102C135 107 132 110 126 110H32C26 110 23 107 23 102V66C23 60 27 56 34 56Z'],['fk','M135 62L149 71V101L135 109Z'],['k','M135 62L149 71V101L133 109'],['k','M40 92H118'],['o',ring5(119,71,3.4)],['a','M96 71H107'],['w','M46 92L37 146H121L112 92Z'],['k','M46 92L37 146H121L112 92'],['k','M54 106H82M52 117H88M50 128H76'],['fa',st5(100,122,12)],['a',st5(100,122,12)]],
 [['fo','M58 100L42 150L62 142L74 156L86 108Z'],['fc','M102 100L118 150L98 142L86 156L74 108Z'],['o','M56 102L42 150L62 142L74 156L82 114'],['c','M104 102L118 150L98 142L87 156L79 114'],['w',ring5(80,66,47)],['fa',ring5(80,66,46)],['k',ring5(80,66,47)],['w',ring5(80,66,34)],['a',ring5(80,66,35)],['fo',st5(80,68,24)],['o',st5(80,68,25)]],
 [['k','M34 28H112V146H34Z'],['c','M48 18V38M64 18V38M80 18V38M96 18V38'],['o','M44 60L50 67L61 52M44 86L50 93L61 78'],['k','M70 61H101M70 87H96'],['k','M46 113H88M46 128H74'],['w','M96 130L132 74L149 85L113 141L95 147Z'],['fa','M96 130L132 74L149 85L113 141Z'],['k','M96 130L132 74L149 85L113 141L95 147Z'],['k','M96 130L113 141M125 85L142 96']],
 [['c','M30 86C26 40 72 16 112 36'],['fc','M106 21L130 45L100 53Z'],['c','M106 21L130 45L100 53Z'],['o','M130 74C134 120 88 144 48 124'],['fo','M54 139L30 115L60 107Z'],['o','M54 139L30 115L60 107Z'],['a','M56 80L74 98L106 60'],['a','M57 84L74 102L107 64']],
 [['fa','M20 18H144V100H20Z'],['k','M34 88L58 28L82 88M43 67H73'],['o',ring5(109,71,16)],['o','M126 53V88'],['fc','M18 112H146V150H18Z'],['k','M26 110H138C143 110 147 113 147 118V145C147 150 143 153 138 153H26C21 153 17 150 17 145V118C17 113 21 110 26 110Z'],['k','M30 123H40M52 123H62M74 123H84M96 123H106M118 123H134M30 139H44M56 139H108M120 139H134']]];
/* The resting scene: four pictures, each with two short lines under it. Each picture is
   drawn in a 200 x 150 box, back to front. d = a shape that hides what is behind it,
   f = crayon colour, s = a line in pencil, sc = a line added in crayon, t = letters. */
const kidAt=(x,y,shirt,skin,back=[],front=[],r=25)=>[{d:`M${x-29} 150C${x-29} ${y+28} ${x+29} ${y+28} ${x+29} 150Z`,f:shirt},...back,{d:ring5(x,y,r),f:skin},{s:`M${x-9} ${y-2}L${x-9} ${y+2}M${x+9} ${y-2}L${x+9} ${y+2}`},{s:`M${x-10} ${y+9}C${x-5} ${y+17} ${x+5} ${y+17} ${x+10} ${y+9}`},...front];
const REST_PICS=[
 {say:['different words','every week'],pic:[{d:'M42 14H158V148H42Z'},{d:'M42 14H158V36H42Z',f:'a'},{s:'M66 5V22M88 5V22M112 5V22M134 5V22'},...['ca','fe','hu'].flatMap((w,i)=>[{t:w,k:1.25,x:76,y:52+i*31},{t:'tch',k:1.25,x:76+[24.5,24.5,26][i],y:52+i*31,f:'o'},{sc:`M52 ${59+i*31}L59 ${67+i*31}L70 ${50+i*31}`,f:'c'}])]},
 {say:['learning that','feels like play'],pic:[{d:'M26 20H166V148H26Z'},...['dgrte','bplay','uskoi','nemht'].flatMap((w,y)=>[...w].map((ch,x)=>({t:ch,k:1,x:38+x*25.5,y:33+y*29}))),{sc:'M60 69C60 53 158 52 160 69C160 84 60 86 58 71C58 62 64 58 74 57',f:'o'},{d:st5(166,24,25),f:'a'}]},
 {say:['on screen','or on paper'],pic:[{d:'M12 30C12 24 15 21 21 21H133C139 21 142 24 142 30V110C142 116 139 119 133 119H21C15 119 12 116 12 110Z'},{d:'M25 33H129V107H25Z',f:'c'},{d:'M40 50H98V92H40Z'},{t:'sh',k:1.7,x:50,y:61},{d:'M104 44H190V149H104Z'},{sc:'M113 84H181M113 114H181',f:'c'},{t:'ship',k:1.35,x:120,y:70},{t:'shop',k:1.35,x:117,y:100,f:'o'},{sc:'M113 134H152',f:'a'}]},
 {say:['made for','every child'],pic:[
   ...kidAt(40,86,'c','s2',[{d:ring5(18,62,11),f:'h'},{d:ring5(62,62,11),f:'h'}],[{d:'M15 84C14 52 66 52 65 84C56 70 24 70 15 84Z',f:'h'}]),
   ...kidAt(160,86,'o','s1',[{d:'M160 56C118 56 126 116 132 128C146 138 174 138 188 128C194 116 202 56 160 56Z',f:'c'}],[],21),
   ...kidAt(100,64,'a','s3',[],[{d:'M75 58L72 34L84 42L88 24L97 37L105 22L111 37L122 27L121 43L130 38L125 58C116 46 84 46 75 58Z',f:'k'},{sc:ring5(91,64,8),f:'c'},{sc:ring5(109,64,8),f:'c'}])]},
];
/* soft pencil: fine grey flecks caught on the tooth of the paper, lighter at the edges */
const soft=(c,x,y,w,col,al)=>{c.fillStyle=col;const r=w*.52,n=Math.max(15,Math.round(w*3.7));for(let i=0;i<n;i++){const a=Math.random()*6.283,q=Math.pow(Math.random(),.62),px=x+Math.cos(a)*q*r,py=y+Math.sin(a)*q*r,g=grain(px*.8|0,py*.8|0)*.55+grain(px*2.3|0,py*2.3|0)*.45;if(g<.33+q*q*.13)continue;c.globalAlpha=al*(.15+g*.44)*(1-q*.35);const z=.6+Math.random()*.8;c.fillRect(px,py,z,z)}c.globalAlpha=1};
/* chalk: broad and dry, with gaps where the board shows through, and dust around it */
const chalk=(c,x,y,w,col,al)=>{c.fillStyle=col;const r=w*.58,n=Math.max(7,Math.round(w*1.9));for(let i=0;i<n;i++){const u=(Math.random()*2-1)*r,v=(Math.random()*2-1)*r;if(u*u+v*v>r*r*1.05)continue;const px=x+u,py=y+v,g=grain(px*.62|0,py*.62|0)*.62+grain(px*2.1|0,py*2.1|0)*.38;if(g<(w<7?.27:.40))continue;c.globalAlpha=al*(.22+g*.62);const z=.9+Math.random()*1.5;c.fillRect(px,py,z,z)}
 if(Math.random()<.5){const a=Math.random()*6.283,d=r*(1+Math.random()*1.5);c.globalAlpha=al*(.08+Math.random()*.16);c.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d,1.1,1.1)}c.globalAlpha=1};
/* The name ("*" is the star that stands in for the a), then the underline: it
   runs under "spelling" between the tails of the p and the g. UL0 is where it
   starts, ULE where it stops and ULY how low it sits (letter units).
   public/brand and lib/logoSvg.js are drawn to the same sizes. */
const W1='st*rtling',W2='spelling',NAME=W1+' '+W2,REST='and word activities',UL0=21,ULE='spellin',ULY=14.4;
/* The opening spells the first word by adding a letter at a time, and it is a real
   word at every step: i, in, sin, sing, sting, string, staring, starling,
   startling. These are the letters of W1 (by position) in the order they arrive. */
const GROW=[6,7,0,8,1,3,2,5,4];
function story(o){let pick=5;const K=!!o.dark,mark=K?chalk:soft;let startAt=0;
 const C=K?{k:{lead:'#f7f7f2',b1:'#ffffff',b2:'#eceee8',b3:'#c3c8c2'},o:{lead:'#ff8f5c',b1:'#ffb48f',b2:'#ff8f5c',b3:'#d0683a'},a:{lead:'#ffd45e',b1:'#ffe79c',b2:'#ffd45e',b3:'#d3a42e'},c:{lead:'#6fe0ef',b1:'#b4f2fa',b2:'#6fe0ef',b3:'#3fb0c0'}}:{k:{...LEAD,lead:'#3a3f4a'},o:{...ORANGE,lead:'#d9531e'},a:{...GOLD5,lead:'#eaa200'},c:{lead:'#0a93a8',b1:'#67e8f9',b2:'#09c4dc',b3:'#078b9d'}};
 const INKT=K?'#ffffff':'#0b1220',MUTE=K?'#c4d0e2':'#475569',GRID=K?'rgba(255,255,255,.62)':'#0b1220',BG=K?'#101b31':'#ffffff',LN=K?['rgba(255,255,255,.34)','rgba(255,255,255,.5)']:['#8cc3da','#4a9fc2'];
 const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
 const api=studio({...o,async play(P,id){const S=P.S,c=P.ctx,D=Math.min(devicePixelRatio||1,2),T=o.canvas.parentElement,still=P.still();
  /* only the puzzles draw typed letters, so the name never waits for a font */
  const fonts=async()=>{for(let i=0;i<20;i++){const f=await document.fonts.load('700 20px Lexend').catch(()=>[]);await document.fonts.load('500 20px Lexend').catch(()=>[]);P.chk(id);if(f.length)break;await new Promise(r=>setTimeout(r,100));P.chk(id)}};
  const box=e=>{const t=T.getBoundingClientRect(),b=e.getBoundingClientRect(),k=t.width/T.offsetWidth||1;return {x:(b.left-t.left)/k,y:(b.top-t.top)/k,w:b.width/k,h:b.height/k}};
  const A=box(o.els().stage),LG=box(o.els().logo),ph=S.w<761;S.z=Math.min(.95,Math.max(.46,S.w/1350));P.colour(C.k);P.pencilShow(0);if(o.onCollage)o.onCollage(null);
  let layers=[],t=0,lineA=1,px=S.w+60,py=A.y+60,W0=0;
  const wave=x=>(Math.sin(x*.0046-t*.75)*A.h*.03+Math.sin(x*.0101+t*.5)*A.h*.012)*lineA;
  const layer=(x,y,w,h)=>{const cv=document.createElement('canvas');cv.width=Math.max(1,w*D);cv.height=Math.max(1,h*D);const g=cv.getContext('2d');g.scale(D,D);const l={cv,g,w,h,x:x+w/2,y:y+h/2,ox:x,oy:y,s:1,sx:1,r:0,a:1,wv:0};layers.push(l);return l};
  let rules=null,pace=1.5;
  const draw=()=>{c.clearRect(0,0,S.w,S.h);if(rules&&lineA>.01){rules.forEach(([u,k,wd])=>{c.beginPath();for(let x=-10;x<=S.w+12;x+=12)x<0?c.moveTo(x,u+wave(x)):c.lineTo(x,u+wave(x));c.strokeStyle=LN[k];c.globalAlpha=lineA;c.lineWidth=wd;c.setLineDash(k?[]:[9,8]);c.stroke()});c.setLineDash([]);c.globalAlpha=1}
    for(const l of layers){if(l.a<=.005)continue;c.globalAlpha=l.a;if(l.wv&&lineA>.01){const st=ph?5:7;for(let x=0;x<l.w;x+=st)c.drawImage(l.cv,x*D,0,st*D+1,l.cv.height,l.ox+x,l.oy+wave(l.ox+x+st/2),st+1/D,l.h)}
      else{c.save();c.translate(l.x,l.y);c.rotate(l.r);c.scale(l.s*l.sx,l.s);c.drawImage(l.cv,-l.w/2,-l.h/2,l.w,l.h);c.restore()}}c.globalAlpha=1};
  const place=(l,wv)=>{S.x=px;S.y=py+(wv?wave(px):0);S.lift=l;S.ang=-52;P.place()};
  /* strokes: {l,pts(stage coords),col,w,v}. Many can finish inside one frame */
  async function run(js,wv){if(still){js.forEach(q=>{q.pts.forEach((p,i)=>put(q,i));if(q.end)q.end()});return}
    P.pencilShow(1);let i=0,ph0='hop',u=0,x0=px,y0=py,T=0,f=0;const hop=q=>{if(q.go)q.go();const d=Math.hypot(q.pts[0][0]-px,q.pts[0][1]-py);x0=px;y0=py;T=Math.min(.5,(pace<1?.07:.016)+d/(pace<1?1500:2300));if(q.go)T+=.4;u=0;ph0='hop';hopD=d};let hopD=0;if(js.length)hop(js[0]);
    while(i<js.length){const dt=await P.frame();P.chk(id);t+=dt;let b=dt*(wv?1.15:pace),lift=0;while(b>1e-5&&i<js.length){const q=js[i];if(ph0==='hop'){const n=Math.min(b,T*(1-u));u+=n/T;b-=n;const z=ease(Math.min(1,u));px=x0+(q.pts[0][0]-x0)*z;py=y0+(q.pts[0][1]-y0)*z;lift=Math.sin(z*3.14)*Math.min(1.3,hopD/150);if(u>=.999){ph0='ink';f=0;if(S.col!==q.col)P.colour(q.col);put(q,0)}}
        else{const sp=q.v/1.6,left=q.pts.length-1-f,n=Math.min(left,b*sp);for(let k=Math.floor(f)+1;k<=f+n;k++)put(q,k);f+=n;b-=n/sp;const p=q.pts[f|0];px=p[0];py=p[1];if(f>=q.pts.length-1.001){if(q.end)q.end();i++;if(i<js.length)hop(js[i])}}}
      draw();place(lift,wv)}}
  const put=(q,i)=>{if(q.skip)return;const p=q.pts[i];mark(q.l.g,p[0]-q.l.ox+wob(i)*.3,p[1]-q.l.oy+wob(i+50)*.3,q.w*(.88+.12*Math.min(1,i/9)),q.col.lead,q.shade?.5:1)};
  async function tween(T,fn){if(still){fn(1);return}let u=0;while(u<1){const dt=await P.frame();P.chk(id);t+=dt;u=Math.min(1,u+dt/T);fn(ease(u));draw();if(tail)tail(dt)}}
  let tail=null;const away=()=>{tail=dt=>{px+=(S.w+160-px)*(1-Math.exp(-5*dt));py+=(A.y-py)*(1-Math.exp(-2*dt));place(1.4);if(px>S.w+60){P.pencilShow(0);tail=null}}};
  const hold=async T=>{let q=0;while(!still&&q<T){const dt=await P.frame();P.chk(id);q+=dt;t+=dt;draw();if(tail)tail(dt)}};
  const step=n=>{if(o.onStep)o.onStep(n)};
  const starFill=(l,q)=>{const p=new Path2D();p.addPath(new Path2D(STAR5),new DOMMatrix().translate(q.x-l.ox,q.y-l.oy).scale(q.k));l.g.save();l.g.clip(p);for(let i=0;i<q.k*q.k*11;i++)mark(l.g,q.x-l.ox+(Math.random()*15-2.5)*q.k,q.y-l.oy+(Math.random()*14-2.5)*q.k,3.4,C.a.lead,.45);l.g.restore()};
  /* 1. the name */
  const rows=ph?[W1,W2]:[NAME],U=Math.max(...rows.map(unit)),pitch=25.5,tall=35+(rows.length-1)*pitch,sc=Math.min(S.w*(ph?.82:.78)/U,A.h/(tall+(ph?15:18))),es=Math.min(sc*.62,S.w*.84/(unit(REST)+14)),top=A.y+(A.h-tall*sc-24*es)/2+8*sc,lw=Math.max(4,sc*(K?1.5:1.35));
  rules=[];rows.forEach((_,i)=>{const y=top+i*pitch*sc;rules.push([y,0,2],[y+10*sc,1,2.2])});
  const words=[[W1,0],[W2,rows.length-1]].map(([w,r],i)=>{const rw=unit(rows[r])*sc,x=(ph?(S.w-U*sc)/2:(S.w-rw)/2)+(rows.length===1&&i?unit(W1+' ')*sc:0),y=top+r*pitch*sc,l=layer(x-2*sc,y-10*sc,unit(w)*sc+4*sc,30*sc);l.wv=1;return {l,ln:line(P,w,sc,x,y),w,x}});
  const last=words[1],ux0=last.x+UL0*sc,uw=(unit(ULE)-UL0)*sc,uy=top+(rows.length-1)*pitch*sc+ULY*sc,ul=layer(ux0-2*sc,uy-4*sc,uw+4*sc,11*sc);ul.wv=1;const dl=layer(0,A.y,S.w,A.h);dl.wv=1;
  const r1=ux0+uw,under=P.sample(`M${r1-sc} ${uy-1.5*sc}C${r1-uw*.3} ${uy-.2*sc} ${ux0+uw*.3} ${uy-1.6*sc} ${ux0+uw*.05} ${uy+1.2*sc}C${ux0-uw*.01} ${uy+3*sc} ${ux0+uw*.02} ${uy+4.6*sc} ${ux0+uw*.14} ${uy+3.8*sc}C${ux0+uw*.38} ${uy+1.8*sc} ${ux0+uw*.6} ${uy+3.6*sc} ${ux0+uw*.8} ${uy+3*sc}`,1,0,0,1.6);
  const ST='M0 -10L2.6 -3.4L9.8 -3.1L4.2 1.3L6.1 8.2L0 4.2L-6.1 8.2L-4.2 1.3L-9.8 -3.1L-2.6 -3.4Z',TW='M0 0C2 -2 4 1 2 3C-1 6 -6 2 -4 -3C-2 -9 7 -8 8 -1C9 8 -2 11 -8 6',TW2='M-13 5C-10 -6 -3 -7 -2 0C-1 6 -8 6 -6 0C-4 -7 4 -8 5 0C6 6 -1 6 1 0C3 -7 10 -7 13 1';
  const spots=ph?[[.09,.10,ST,C.a,1.15],[.90,.13,TW,C.c,1.15],[.07,.53,TW,C.o,.9],[.94,.52,ST,C.a,1]]:[[.945,.30,ST,C.a,3.1],[.90,.68,TW,C.c,2.5],[.055,.27,TW2,C.o,2.7],[.10,.70,ST,C.a,2.7]];
  const nameJobs=[];
  /* the rest of the line, smaller and under the name. It goes when the name flies up to be the logo */
  const ex=(S.w-(unit(REST)+14)*es)/2,ey=top+(rows.length-1)*pitch*sc+20*sc+7.5*es,rest=line(P,REST,es,ex,ey),restJobs=rest.st.map(q=>({l:dl,pts:q.pts,col:C.k,w:Math.max(3,es*(K?1.6:1.5)),v:Math.max(600,es*430)}));for(let i=0;i<3;i++){const x=ex+rest.w+(1.5+i*4.6)*es,y=ey+9.4*es;restJobs.push({l:dl,pts:P.sample(`M${x} ${y}L${x+.9*es} ${y+.5*es}L${x} ${y+.3*es}`,1,0,0,.5),col:[C.o,C.c,C.a][i],w:Math.max(4,es*2.2),v:160})}
 words.forEach(w=>w.ln.st.forEach(q=>nameJobs.push({l:w.l,pts:q.pts,col:q.star?C.a:w===words[0]?C.k:C.c,w:lw,v:sc*420,end:q.star?()=>starFill(w.l,q):null})));nameJobs.push({l:ul,pts:under,col:C.o,w:lw*.92,v:sc*340});nameJobs.push(...restJobs);spots.forEach(p=>nameJobs.push({l:dl,pts:P.sample(p[2],p[4],p[0]*S.w,A.y+p[1]*A.h,1.6),col:p[3],w:Math.max(3,lw*.42),v:1150}));
  /* each new letter pushes the ones after it to the right, then gets written in the gap */
  const grow=async()=>{const w=words[0],y=top,adv=i=>unit(W1[i])*sc,have=[];
    for(const i of GROW){const x0=w.x+have.filter(h=>h.i<i).reduce((n,h)=>n+adv(h.i),0),l=layer(Math.round(x0-3*sc),y-10*sc,adv(i)+6*sc,30*sc),st=line(P,W1[i],sc,x0,y,i).st,mv=have.filter(h=>h.i>i).map(h=>({h,a:h.l.ox,b:h.l.ox+adv(i)})),q0=st[0].pts[0],ax=px,ay=py;l.wv=1;let u=0;
      if(have.length)while(u<1){const dt=await P.frame();P.chk(id);t+=dt;u=Math.min(1,u+dt/(mv.length?.2:.12));const e=ease(u);mv.forEach(m=>{m.h.l.ox=m.a+(m.b-m.a)*e});px=ax+(q0[0]-ax)*e;py=ay+(q0[1]-ay)*e;draw();place(Math.sin(e*3.14)*.7,1)}
      have.push({i,l});have.sort((a,b)=>a.i-b.i);
      await run(st.map(q=>({l,pts:q.pts,col:q.star?C.a:C.k,w:lw,v:sc*(q.star?420:360),end:q.star?()=>starFill(l,q):null})),1);
      let z=0;while(z<.07){const dt=await P.frame();P.chk(id);z+=dt;t+=dt;draw();place(.25,1)}}
    /* settle the letters into one layer, ready to fly up to the header */
    let x=w.x;have.forEach(h=>{w.l.g.drawImage(h.l.cv,Math.round(x-3*sc)-w.l.ox,h.l.oy-w.l.oy,h.l.w,h.l.h);x+=adv(h.i)});layers=layers.filter(l=>!have.some(h=>h.l===l))};
  /* where the header's logo image puts its lettering, so the two line up */
  const toLogo=()=>{const k=LG.w/(unit(NAME)+2),gx=LG.x+1.5*k,gy=LG.y+8.5*k,s=k/sc,off=unit(W1+' ');return [words[0].l,words[1].l,ul].map((l,i)=>i<2?{x:gx+((i?off:0)-2)*k+l.w*s/2,y:gy+5*k,s,sx:1}:{x:gx+(off+UL0)*k+uw*s/2,y:gy+(ULY+1.5)*k,s,sx:1})};
  const fly=async T=>{const L=[words[0].l,words[1].l,ul],to=toLogo(),fr=L.map(l=>({x:l.x,y:l.y+wave(l.x),s:1,sx:1}));L.forEach(l=>l.wv=0);const a0=lineA;await tween(T,u=>{L.forEach((l,i)=>{const e=Math.min(1,Math.max(0,u*1.16-i*.05)),b=Math.sin(e*3.14)*A.h*.10;l.x=fr[i].x+(to[i].x-fr[i].x)*e;l.y=fr[i].y+(to[i].y-fr[i].y)*e+b;l.s=1+(to[i].s-1)*e;l.sx=1+(to[i].sx-1)*e;l.r=Math.sin(e*3.14)*-.10});lineA=a0*(1-Math.min(1,u*1.6));dl.a=1-Math.min(1,u*2)})};
  const land=async()=>{const L=[words[0].l,words[1].l,ul];if(o.onLogo)o.onLogo(true);if(from===0&&!still)await hold(.3);L.forEach(l=>{l.a=0})};const from=still?pick:startAt;if(o.onLogo)o.onLogo(from>0||still);const end=()=>{P.pencilShow(0);draw();if(o.onCollage)o.onCollage([])};if(o.onItem)o.onItem(0);
  if(from===0){step(0);px=words[0].x+S.w*.12;py=nameJobs[0].pts[0][1]-A.h*.2;if(still){await run(nameJobs,1);end();return}await grow();await run(nameJobs.filter(q=>q.l!==words[0].l),1);await hold(.8);away();await fly(1);await land()}
  else{nameJobs.slice(0,-spots.length).forEach(q=>{q.pts.forEach((p,i)=>put(q,i));if(q.end)q.end()});const L=[words[0].l,words[1].l,ul],to=toLogo();L.forEach((l,i)=>{Object.assign(l,to[i]);l.wv=0});lineA=0;dl.a=0;land();draw()}
  layers=layers.filter(l=>l!==dl);
  const slide=async(out,inn)=>{const x1=inn&&inn.x,x0=out&&out.x;if(inn){inn.x=x1+S.w;inn.a=1}await tween(.62,u=>{if(out){out.x=x0-S.w*u}if(inn)inn.x=x1+S.w*(1-u)});if(out)layers=layers.filter(l=>l!==out)};
  /* 2. word search */
  if(from<=1)await fonts();
  let cur=null;pace=.8;const block=()=>{const w=Math.min(1240,S.w-96);return {x:(S.w-w)/2,w}};
  if(from<=1){step(1);const [G,F]=ph?PUZ.wp:PUZ.wd,R=G.length,N=G[0].length,B=block(),cs=ph?Math.min((S.w-36)/N,(A.h*.77-72)/R):Math.min(B.w*2/3/N,A.h/R),gw=cs*N,gh=cs*R,gx=ph?(S.w-gw)/2:B.x+(B.w*2/3-gw)/2,gy=A.y+(ph?0:(A.h-gh)/2);cur=layer(0,A.y-10,S.w,A.h+20);const g=cur.g;g.fillStyle=INKT;g.textAlign='center';g.textBaseline='middle';g.font=`500 ${cs*.56}px Lexend, sans-serif`;for(let r=0;r<R;r++)for(let q=0;q<N;q++)g.fillText(G[r][q],gx+(q+.5)*cs,gy+(r+.53)*cs-cur.oy);
    const fs=ph?16:Math.min(19,B.w/66),LP=[];g.textAlign='left';g.font=`500 ${fs}px Lexend, sans-serif`;F.forEach((f,i)=>{let x,y;if(ph){x=gx+4+(i%2)*(gw/2);y=gy+gh+18+(i>>1)*27}else{const LB=box(o.els().list);x=LB.x+(i%3)*(LB.w/3);y=LB.y+16+Math.floor(i/3)*31}g.fillStyle=INKT;const a=f[0].slice(0,-4),w=g.measureText(a).width;g.fillText(a,x,y-cur.oy);g.fillStyle=C.o.lead;g.fillText('tion',x+w,y-cur.oy);LP.push([x,y,g.measureText(f[0]).width])});
    const js=[];F.forEach((f,i)=>{const ax=gx+(f[2]+.5)*cs,ay=gy+(f[1]+.5)*cs,bx=gx+(f[4]+.5)*cs,by=gy+(f[3]+.5)*cs,L=Math.hypot(bx-ax,by-ay)/2+cs*.52,Rr=cs*.43,an=Math.atan2(by-ay,bx-ax),mx=(ax+bx)/2,my=(ay+by)/2,raw=[];for(let k=0;k<=90;k++){const a=-2.5+k/90*6.6,ct=Math.cos(a),sn=Math.sin(a),X=Math.sign(ct)*Math.pow(Math.abs(ct),.6)*L,Y=Math.sign(sn)*Math.pow(Math.abs(sn),.8)*Rr;raw.push([mx+X*Math.cos(an)-Y*Math.sin(an),my+X*Math.sin(an)+Y*Math.cos(an)])}
      const e=[raw[0]];for(let k=1;k<raw.length;k++){const p=raw[k-1],q=raw[k],m=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/1.6));for(let j=1;j<=m;j++)e.push([p[0]+(q[0]-p[0])*j/m,p[1]+(q[1]-p[1])*j/m])}
      const col=[C.o,C.c,C.a][i%3];js.push({l:cur,pts:e,col,w:Math.max(2.8,cs*.09),v:ph?1300:2100});const [x,y,w]=LP[i];js.push({l:cur,pts:P.sample(`M${x-4} ${y+2}C${x+w*.3} ${y-3} ${x+w*.6} ${y+4} ${x+w+5} ${y-1}`,1,0,0,1.6),col,w:3.2,v:1300})});
    await slide(null,cur);if(tail){tail=null}px=Math.min(px,S.w+80);await run(js);if(still){end();return}await hold(.9);away()}
  /* 3. your own sheets: a list of words with one spelling rule, then three different sheets made from it */
  if(from<=2){step(2);const B=block(),n=layer(0,A.y-10,S.w,A.h+20),g=n.g,js=[],room=A.h-(ph?8.25*parseFloat(getComputedStyle(document.documentElement).fontSize):0),pen=ph?2.6:3.6;
    const WS=ph?['app','tab','bott','puzz']:['app','tab','bott','puzz','litt'],ws=ph?Math.min(1.6,S.w/230):Math.min(2.5,A.h/170),gap=ph?38*ws/1.6:A.h/5.1,wx=ph?S.w/2-unit('puzzle')*ws-12:B.x+6;
    WS.forEach((w,i)=>{const x=wx+(ph?(i%2)*(unit('puzzle')*ws+24):0),y=A.y+(ph?10*ws+(i>>1)*gap:9*ws+i*gap),a=line(P,w,ws,x,y),b=line(P,'le',ws,x+a.w,y,w.length);[[a,C.k],[b,C.o]].forEach(([l,col])=>l.st.forEach(q=>js.push({l:n,pts:q.pts,col,w:Math.max(3,ws*1.45),v:ph?850:1400})))});
    const sx0=ph?14:B.x+unit('puzzle')*ws+104,sw=ph?S.w-28:B.x+B.w*2/3-sx0,pw=Math.min(sw/3*(ph?.93:.97),(ph?room-2*gap-34:A.h*.72)/1.36),phh=pw*1.36,cy=ph?A.y+room-phh/2-10:A.y+A.h/2;
    if(!ph){const ax=sx0-62,ay=cy;js.push({l:n,pts:P.sample(`M${ax-22} ${ay+5}C${ax-8} ${ay-12} ${ax+10} ${ay-10} ${ax+30} ${ay}`,1,0,0,1.6),col:C.c,w:pen,v:700},{l:n,pts:P.sample(`M${ax+15} ${ay-15}L${ax+31} ${ay}L${ax+13} ${ay+11}`,1,0,0,1.6),col:C.c,w:pen,v:700})}
    const u=pw/100;
    [[-5,6],[2,-8],[6,7]].forEach(([deg,dy],i)=>{const r=deg*Math.PI/180,cx=sx0+sw*(i+.5)/3,yy=cy+dy*(ph?.5:1),at=q=>q.map(([x,y])=>{const X=(x-50)*u,Y=(y-68)*u;return [cx+X*Math.cos(r)-Y*Math.sin(r),yy+X*Math.sin(r)+Y*Math.cos(r)]}),draw1=(d,col,w,v)=>js.push({l:n,pts:at(P.sample(d,1,0,0,Math.max(.5,1.6/u))),col,w:w||pen,v:v||(ph?950:1700)});
      /* paper first, so each sheet hides what it lies on; then what is printed on it */
      const printed=()=>{g.save();g.translate(cx-n.ox,yy-n.oy);g.rotate(r);g.scale(u,u);g.translate(-50,-68);g.fillStyle=BG;g.fillRect(0,0,100,136);g.strokeStyle=INKT;g.lineCap=g.lineJoin='round';const ln=(d,w,al)=>{g.globalAlpha=al||1;g.lineWidth=w;g.stroke(new Path2D(d))},hw=(tx,k,x,y)=>{g.globalAlpha=.85;g.lineWidth=Math.max(1.1,1.25/u);line(P,tx,k,x,y).st.forEach(q=>{g.beginPath();q.pts.forEach((p,j)=>j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()})};
        ln('M12 15H56',2.4,.55);
        if(i===0)['otabl','klnrs','apple','mbiuo','tedsy'].forEach((w,y)=>[...w].forEach((ch,x)=>hw(ch,.62,15+x*15-(G[ch][0]-.8)*.31+5,36+y*18)));
        if(i===1){let d='';for(let q=0;q<5;q++)d+=`M${14+q*14.4} 40h14.4v14.4h-14.4z`;for(let q=1;q<6;q++)d+=`M${14+2*14.4} ${40+q*14.4}h14.4v14.4h-14.4z`;ln(d,1.3,.85)}
        if(i===2)['apple','table','puzzle'].forEach((w,y)=>{hw(w,.62,9,40+y*30);ln(`M68 ${41+y*30}H92M68 ${47+y*30}H85`,2,.5)});
        g.restore();g.globalAlpha=1};
      const mid=at([[50,2]])[0];js.push({l:n,pts:[mid],col:C.k,w:0,v:9999,skip:1,end:printed});
      draw1('M2 1H98L99 135H1L2 1',C.k);
      draw1(`M88 7C77 7 77 24 88 24C99 24 99 7 88 7`,[C.o,C.c,C.a][i],pen*.8);
      line(P,'ABC'[i],.72,88-CW['ABC'[i]]*.44,12.2).st.forEach(q=>js.push({l:n,pts:at(q.pts),col:C.k,w:pen*.72,v:500}));
      if(i===0)draw1('M14 70C14 62 90 62 92 76C92 87 14 88 12 76C12 72 13 70 18 67',C.o);
      if(i===1)[...'table'].forEach((ch,q)=>line(P,ch,.62,14+(q+.53)*14.4-(G[ch][0]-.8)*.31,44).st.forEach(z=>js.push({l:n,pts:at(z.pts),col:C.c,w:pen*.8,v:ph?560:900})));
      if(i===2)[['M43 44L64 104',C.o],['M43 74L64 44',C.c],['M46 104L64 74',C.k]].forEach(([d,col])=>draw1(d,col,pen*.85))});
    pace=.8;await slide(cur,n);cur=n;tail=null;px=Math.min(px,S.w+80);await run(js);if(still){end();return}await hold(2);away()}
  /* 4. montage, then collage */
  pace=1.5;if(from<=3){step(3);if(cur)await slide(cur,null);tail=null;
  const kids=[...o.els().grid.children];pace=still?1:1.15;
  for(let n=0;n<PICS.length;n++){if(o.onItem)o.onItem(n+1);const b=box(kids[n].querySelector('.ic')),k=Math.min(b.w,b.h)/164,l=layer(b.x-4,b.y-4,b.w+8,b.h+8),ox=b.x+(b.w-164*k)/2,oy=b.y+(b.h-164*k)/2,w=Math.max(ph?2.1:2.5,k*(K?4.6:4.2)),js=[];
    PICS[n].forEach(([kc,d])=>{if(kc==='w'){js.push({l,pts:[[ox+80*k,oy+80*k]],col:S.col||C.k,w:0,v:9999,skip:1,end:()=>{l.g.save();l.g.translate(ox-l.ox,oy-l.oy);l.g.scale(k,k);l.g.globalCompositeOperation='destination-out';l.g.fill(new Path2D(d));l.g.restore()}});return}
      if(kc[0]!=='f'){d.split(/(?=M)/).forEach(q=>js.push({l,pts:P.sample(q,k,ox,oy,1.6),col:C[kc],w,v:Math.max(330,620*k)}));return}
      const p2=new Path2D(d),pr=P.sample(d,1,0,0,4),xs=pr.map(p=>p[0]),ys=pr.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),H=y1-y0,sg=[];let z=0;l.g.save();l.g.setTransform(1,0,0,1,0,0);for(let x=x0-H*.7;x<x1;x+=5.6/Math.max(.8,k)){let cur=[];const m=Math.ceil(H*1.22*k/1.6);for(let i=0;i<=m;i++){const u=i/m,px=x+H*.7*u,py=y1-H*u;if(l.g.isPointInPath(p2,px,py))cur.push([ox+px*k,oy+py*k]);else if(cur.length){if(cur.length>3)sg.push(cur);cur=[]}}if(cur.length>3)sg.push(cur)}l.g.restore();
      const path=[];sg.forEach(q=>{path.push(...(z++%2?q.reverse():q))});if(path.length>3)js.push({l,pts:path,col:C[kc[1]],w:w*.95,v:Math.max(900,1900*k),shade:1})});
    await run(js);await hold(.3)}
  if(still){end();return}
  away();await hold(3.6);const ic=layers.filter(l=>![words[0].l,words[1].l,ul].includes(l));if(o.onItem)o.onItem(0);await tween(.45,u=>ic.forEach(l=>l.a=1-u));layers=layers.filter(l=>!ic.includes(l))}
  /* 5. the splash: everything at once, then stars and squiggles that never stop */
  step(4);tail=null;P.pencilShow(0);
  const sp=layer(0,A.y-14,S.w,A.h+28),lay=(q,w)=>q.pts.forEach((p,i)=>put({l:sp,pts:q.pts,col:q.star?C.a:q.col||C.k,w},i));
  const NU=unit(NAME),ns=ph?Math.min((S.w-44)/NU,A.h/100):Math.min(S.w*.6/NU,A.h/72),nx=(S.w-(NU-1)*ns)/2,ny=A.y+8*ns+(ph?6:2);[...line(P,W1,ns,nx,ny).st,...line(P,W2,ns,nx+unit(W1+' ')*ns,ny).st.map(q=>({...q,col:C.c}))].forEach(q=>{lay(q,Math.max(3.6,ns*(K?1.5:1.35)));if(!K&&!q.star)lay(q,Math.max(3.2,ns*1.1));if(q.star)starFill(sp,q)});
  const nx1=nx+(unit(W1+' ')+UL0)*ns,nw=(unit(ULE)-UL0)*ns,uy2=ny+ULY*ns;lay({pts:P.sample(`M${nx1+nw} ${uy2-1.4*ns}C${nx1+nw*.7} ${uy2} ${nx1+nw*.3} ${uy2-1.6*ns} ${nx1+nw*.05} ${uy2+1*ns}C${nx1-nw*.01} ${uy2+2.6*ns} ${nx1+nw*.02} ${uy2+4*ns} ${nx1+nw*.14} ${uy2+3.2*ns}C${nx1+nw*.38} ${uy2+1.6*ns} ${nx1+nw*.6} ${uy2+3*ns} ${nx1+nw*.8} ${uy2+2.6*ns}`,1,0,0,1.6),col:C.o},Math.max(3.2,ns*1.15));
  /* the picture: pencil lines first, then each part coloured in */
  const KC={...C,h:{...LEAD,lead:K?'#b98a63':'#7a4a2b'},s1:{...LEAD,lead:K?'#c98f63':'#a8683e'},s2:{...LEAD,lead:K?'#f0c3a0':'#eeb58e'},s3:{...LEAD,lead:K?'#9c6a48':'#7d4c2f'}};
  const y1=ny+(ph?23:21)*ns,RH=(A.y+A.h-y1)/(ph?2:1),bw=Math.min(1280,S.w-(ph?8:32)),cw=bw/(ph?2:4),cs=Math.min(ph?1.5:2.15,(cw-(ph?16:22))/Math.max(...REST_PICS.flatMap(q=>q.say).map(unit))),capH=39*cs,k=Math.min((cw-14)/200,(RH-capH-(ph?10:20))/150),sp1=Math.max(4,Math.min(30,(RH-150*k-capH)/(ph?2:3)));
  const figs=REST_PICS.map(({say,pic:items},i)=>{const col=ph?i%2:i,row=ph?i>>1:0,cx=(S.w-bw)/2+cw*(col+.5),ox=cx-100*k,oy=y1+row*RH+sp1,x0=cx-cw/2,mk=()=>layer(x0,oy-8,cw,150*k+capH+sp1+14),fl=mk(),l=mk(),lw=Math.max(2,k*2.9),ctx=fl.g;
    const shapes=items.map(q=>q.d&&new Path2D(q.d)),clear=(p,n)=>{const x=(p[0]-ox)/k,y=(p[1]-oy)/k;if(y>151)return false;ctx.save();ctx.setTransform(1,0,0,1,0,0);let ok=true;for(let m=n+1;m<shapes.length&&ok;m++)if(shapes[m]&&ctx.isPointInPath(shapes[m],x,y))ok=false;ctx.restore();return ok};
    const ink=[],wax=[];items.forEach((q,n)=>{const add=(to,pts,col,wd,ll)=>{const v=pts.filter(p=>clear(p,n));if(v.length)to.push({l:ll,pts:v,col,w:wd})};
      if(q.t){line(P,q.t,q.k*k,ox+q.x*k,oy+q.y*k).st.forEach(z=>add(ink,z.pts,q.f?KC[q.f]:C.k,Math.max(1.9,lw*.72),l));return}
      if(q.sc){q.sc.split(/(?=M)/).forEach(z=>add(wax,P.sample(z,k,ox,oy,1.4),KC[q.f],lw,fl));return}
      (q.d||q.s).split(/(?=M)/).forEach(z=>add(ink,P.sample(z,k,ox,oy,1.4),C.k,lw,l));
      if(q.f){const b=P.sample(q.d,k,ox,oy,4),xs=b.map(p=>p[0]),ys=b.map(p=>p[1]),xa=Math.min(...xs),xb=Math.max(...xs),ya=Math.min(...ys),yb=Math.max(...ys),H=yb-ya,st=Math.max(3.1,k*3),pts=[];let up=1;
        for(let x=xa-H*.6;x<xb;x+=st,up=!up){const row=P.sample(up?`M${x} ${yb}L${x+H*.6} ${ya}`:`M${x+H*.6} ${ya}L${x} ${yb}`,1,0,0,2.2);row.forEach(p=>{const u=(p[0]-ox)/k,v=(p[1]-oy)/k;ctx.save();ctx.setTransform(1,0,0,1,0,0);const inn=ctx.isPointInPath(shapes[n],u,v);ctx.restore();if(inn)pts.push(p)})}
        add(wax,pts,KC[q.f],Math.max(3.4,k*3.6),fl)}});
    say.forEach((tx,j)=>line(P,tx,cs,cx-(unit(tx)-.6)*cs/2,oy+150*k+sp1*.55+7*cs+j*18*cs,i*3+j).st.forEach(q=>{[1.5,1.2].forEach(m=>{if(m>1.3||!K)ink.push({l,pts:q.pts,col:C.k,w:Math.max(2.5,cs*m)})})}));
    return {i,l,fl,x:l.x,y:l.y,ink,wax}});
  const inker=list=>{const n=list.reduce((m,q)=>m+q.pts.length,0);let at=0,qi=0,pi=0;return {n,to:u=>{const end=Math.round(n*u);let q=null;while(at<end&&qi<list.length){q=list[qi];put(q,pi);at++;if(++pi>=q.pts.length){pi=0;qi++}}return q&&{p:q.pts[Math.max(0,pi-1)],col:q.col}}}};
  const WV='M-15 0C-11 -9 -7 -9 -4 0C-1 9 3 9 6 0C9 -9 13 -9 16 0',SHP=[ST,TW,WV,ST,TW2],CL=[C.a,C.c,C.o],pl=ph?[]:[[.055,.13,1.9],[.945,.13,1.9],[.14,.27,1.15],[.86,.27,1.15]];
  const dz=pl.map((p,i)=>{const k=p[2]*1.35,R=22*k;return {x:p[0]*S.w,y:A.y+p[1]*A.h,k,l:layer(p[0]*S.w-R,A.y+p[1]*A.h-R,R*2,R*2),n:i,u:-(i*1.7%4.4),f:0,pts:null}});
  const begin=d=>{d.pts=P.sample(SHP[d.n%5],d.k,d.x,d.y,1.3);d.col=CL[(d.n*2+(d.n>>2))%3];d.f=0;d.l.a=1;d.l.g.clearRect(0,0,d.l.w,d.l.h)},ink5=(d,to)=>{for(;d.f<to;d.f++)put({l:d.l,pts:d.pts,col:d.col,w:Math.max(2.6,d.k*1.7)},d.f)};
  if(still){[...figs.flatMap(f=>[...f.wax,...f.ink])].forEach(q=>q.pts.forEach((_,i)=>put(q,i)));dz.forEach(d=>{begin(d);ink5(d,d.pts.length)});end();return}
  sp.a=0;await tween(.55,u=>{sp.a=u});
  {const lines=figs.map(f=>inker(f.ink));await tween(3.2,u=>lines.forEach(q=>q.to(u)));
   const first=figs[0].wax[0].pts[0];px=first[0];py=first[1];P.pencilShow(1);
   for(const f of figs){const q=inker(f.wax);let last=null;await tween(1.7,u=>{const e=q.to(u);if(!e)return;if(e.col!==last){last=e.col;P.colour(last)}px+=(e.p[0]-px)*.45;py+=(e.p[1]-py)*.45;place(1)})}
   P.colour(C.k);away()}
  const rested=t;startAt=0;api.secs=t;
  for(;;){const dt=await P.frame();P.chk(id);t+=dt;if(tail)tail(dt);for(const f of figs){const e=Math.min(1,(t-rested)/1.5),u=(t-rested)*1.1+f.i*1.3;const h=(t-rested-1+(4-f.i)*1.5)%6,hop=t-rested>1+f.i*1.5&&h<.7?Math.sin(h/.7*Math.PI):0;[f.l,f.fl].forEach(l=>{l.r=Math.sin(u)*.012*e+Math.sin(h*18)*.035*hop;l.x=f.x+Math.sin(u)*1.5*e;l.y=f.y-hop*(ph?6:10)})}for(const d of dz){d.u+=dt;if(d.u<0)continue;if(!d.pts)begin(d);ink5(d,Math.min(d.pts.length,Math.floor(d.pts.length*Math.min(1,d.u/1.25))));d.l.r=Math.sin(d.u*1.1)*.09;if(d.u>3.6)d.l.a=Math.max(0,1-(d.u-3.6)/.8);if(d.u>4.9){d.u=0;d.n+=3;begin(d)}}draw()}
  }});
 api.go=n=>{startAt=n;pick=n;api.start()};api.replay=()=>api.go(0);
 /* moving, and all but a sliver of the drawing on screen below the site header */
 const me={hold:v=>{api.S.held=v},watched:()=>{if(api.S.paused||api.still()||!wide())return false;const b=o.els().stage.getBoundingClientRect();return Math.min(b.bottom,innerHeight)-Math.max(b.top,70)>b.height*.9}};
 desk.story=me;const stop=api.dispose;api.dispose=()=>{stop();if(desk.story===me)desk.story=null};return api}
export { title, story };
