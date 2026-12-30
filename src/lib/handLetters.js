/* The handwriting's letters, and the child's wobble that goes on them. Used by
   the pencil engine (pencil.js) and by the still, one-colour handwriting used for
   praise, badges and the 404 (components/HandText.jsx).
   G holds lower case and punctuation: [width, stroke, stroke...] with the letter's
   body from 0 to 10. CAP holds capitals and figures, 0 to 14, widths in CW. */
/* eslint-disable */
const G={a:[10.8,'M8 2.6C6.8-.4 .8-.6 .8 5C.8 10.6 6.8 10.6 8 7.2','M8 .2V7.6C8 9.4 8.8 10.2 10 9.8'],b:[10,'M1-7V10','M1 5.2C1.6-1.2 8.6-1 8.6 5C8.6 11 1.6 11.2 1 5.6'],c:[9.2,'M8 2C6.4-.6 .8-.8 .8 5C.8 10.8 6.4 10.8 8.2 8'],d:[10.8,'M8 5.2C7.6-1 .8-1 .8 5C.8 11 7.4 11 8 5.6','M8-7V7.6C8 9.4 8.8 10.2 10 9.8'],e:[9.6,'M1 5.2H8.2C8.4-1.4 .8-1.6 .8 5C.8 11 6.6 11 8.2 8'],f:[7,'M6.8-6.2C4.2-8.2 2.8-6.4 2.8-4V10','M.4 .4H6'],g:[10,'M8 4.8C7.4-1 .8-1 .8 4.8C.8 10.4 7.4 10.4 8 5.2','M8 .2V12.4C8 17.6 2.6 17.6 1 14.8'],h:[9.8,'M1-7V10','M1 4.4C2.4-1 8-1.2 8 4V10'],i:[4.6,'M1.2 .2V7.8C1.2 9.6 2 10.2 3.2 9.8','M1.1-3.7L1.4-3.3'],l:[4.6,'M1.2-7V7.6C1.2 9.6 2 10.2 3.2 9.8'],k:[8.8,'M1-7V10','M7.2 .4L1.2 5.6L7.6 10'],m:[14,'M1 .2V10','M1 4C2-.8 6.6-1 6.6 4V10','M6.6 4C7.6-.8 12.2-1 12.2 4V10'],n:[9.8,'M1 .2V10','M1 4.4C2.4-1 8-1.2 8 4V10'],o:[10,'M4.8 0C-.8 0-.8 10 4.8 10C10.4 10 10.4 0 4.8 0'],p:[10,'M1 .2V17','M1 5.2C1.6-1.2 8.6-1 8.6 5C8.6 11 1.6 11.2 1 5.6'],r:[6.8,'M1 .2V10','M1 4.6C1.8 .8 4-.4 6 .4'],s:[8.4,'M6.8 1.6C5.4-.6 1.2-.4 1.2 2.4C1.2 5.4 7 4.6 7 7.6C7 10.8 1.8 10.8 .6 8.4'],t:[6.8,'M2.6-4.4V7.4C2.6 9.8 4 10.4 5.8 9.6','M.2 .4H5.4'],u:[10.8,'M1 .2V6C1 11 7 11 8 6','M8 .2V7.6C8 9.4 8.8 10.2 10 9.8'],v:[9,'M.6 .2L4.4 10L8.2 .2'],y:[9.4,'M.8 .2L4.8 9.4','M8.6 .2L3.4 14C2.6 16.6 1.4 17 .2 16.6']};
/* Points along a path at even spacing. The browser's getPointAtLength does the
   same job but took a full second here, so curves are flattened once per path
   and walked by hand. Same rule for moves: a jump adds no length. */
const FLAT=new Map();
function flatten(d){let f=FLAT.get(d);if(f)return f;const t=d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g),P=[],A=[];let i=0,c='',x=0,y=0,mx=0,my=0,len=0;
  const to=(a,b)=>{len+=Math.hypot(a-x,b-y);x=a;y=b;P.push([x,y]);A.push(len)},num=()=>+t[i++];
  while(i<t.length){if(/[a-zA-Z]/.test(t[i]))c=t[i++];const r=c===c.toLowerCase(),ox=r?x:0,oy=r?y:0;
    switch(c.toUpperCase()){
      case 'M':x=ox+num();y=oy+num();mx=x;my=y;P.push([x,y]);A.push(len);c=r?'l':'L';break;
      case 'L':{const a=ox+num();to(a,oy+num());break}
      case 'H':to(ox+num(),y);break;
      case 'V':to(x,oy+num());break;
      case 'Z':to(mx,my);break;
      case 'C':case 'Q':{const q=c.toUpperCase()==='Q',a=ox+num(),b=oy+num(),e=q?0:ox+num(),g=q?0:oy+num(),h=ox+num(),k=oy+num(),x0=x,y0=y;for(let n=1;n<=24;n++){const u=n/24,v=1-u;q?to(v*v*x0+2*v*u*a+u*u*h,v*v*y0+2*v*u*b+u*u*k):to(v*v*v*x0+3*v*v*u*a+3*v*u*u*e+u*u*u*h,v*v*v*y0+3*v*v*u*b+3*v*u*u*g+u*u*u*k)}break}
      default:throw new Error('pencil: path command '+c)}}
  f={P,A,len};FLAT.set(d,f);return f}
function sample(d,sc,ox,oy,gap){const {P,A,len}=flatten(d),n=Math.max(2,Math.ceil(len*sc/gap)),o=[];let k=0;for(let i=0;i<=n;i++){const at=len*i/n;while(k<P.length-2&&A[k+1]<at)k++;const a=P[k],b=P[k+1]||a,L=A[k+1]-A[k],u=L>0?Math.min(1,Math.max(0,(at-A[k])/L)):1;o.push([ox+(a[0]+(b[0]-a[0])*u)*sc,oy+(a[1]+(b[1]-a[1])*u)*sc])}return o}
const CAP={S:['M8.6 2.4C7-.6 1-.4 1 3.6C1 7.6 9 6.2 9 10.4C9 14.8 1.8 14.8 .8 11.4'],P:['M1.4 0V14','M1.4 .6C11-1.4 11 8.4 1.4 7.4'],E:['M1.4 0V14','M1.4 .2H8.6','M1.4 6.8H7.6','M1.4 13.8H8.8'],L:['M1.4 0V13.8H8.6'],T:['M5 .2V14','M.4 .2H9.6'],A:['M5 0L.4 14','M5 0L9.6 14','M2 9H8'],R:['M1.4 0V14','M1.4 .6C10.6-1.4 10.6 8.2 1.4 7.2','M5 7.2L9.4 14']};
const CW={C:10.6,W:15,U:11.4,P:9.6,S:10,H:11,E:9.8,L:9.6,T:10,A:10,R:10.4};
Object.assign(CAP,{Y:['M.6 0L5.2 6.6L9.8 0','M5.2 6.6V14'],1:['M1 3L5 0V14'],2:['M1 3.4C1.6-1 9-1 8.6 4C8.2 7.4 3 10.6 .8 14H9.2'],3:['M1 1.8C3.4-1.2 8.6-.2 8.2 3.4C8 6 5.6 6.6 4 6.6C6.4 6.6 9.2 7.8 9 10.4C8.6 15 2.4 15 .6 11.6'],4:['M6.4 0L.6 9.6H9.6','M7 5.4V14'],5:['M8.4 0H2.2L1.4 6C4 4.2 9.2 5.2 9 9.6C8.8 14.8 2.4 15.2 .6 11.8'],6:['M7.6 .2C3.4 2.2 .8 6 .8 9.6C.8 15.4 9.2 15.4 9 10C8.8 5.4 2 5.2 1 9.4']});
Object.assign(CW,{Y:10.4,1:7,2:10,3:10,4:10.4,5:10,6:10});
Object.assign(G,{w:[12.8,'M.6 .2L3.5 10L6.4 .8L9.3 10L12.2 .2'],',':[4,'M1.6 9.2L.6 13'],'.':[4,'M1.2 9.5L1.5 9.9']});
Object.assign(CAP,{C:['M9.4 2.6C7-1 .8-.4 .8 7C.8 14.4 7 15 9.6 11.2'],W:['M.4 0L4 14L7.4 2.4L10.8 14L14.4 0'],U:['M1.2 0V8.6C1.2 15.8 9.8 15.8 9.8 8.6V0']});
Object.assign(G,{j:[5.4,'M3 .2V13C3 17.2 .8 17.4-.8 16','M2.9-3.7L3.2-3.3'],q:[10.8,'M8 4.8C7.4-1 .8-1 .8 4.8C.8 10.4 7.4 10.4 8 5.2','M8 .2V16.6L10.2 14.8'],x:[8.8,'M.8 .2L7.6 10','M7.8 .2L.6 10'],z:[9,'M.8 .4H7.6L.8 9.8H8'],"'":[3.4,'M1.8-7L1.2-4'],'-':[6.8,'M.8 5H5.4'],'!':[4.6,'M1.9-7L1.5 5.6','M1.3 9.4L1.6 9.9'],'?':[8.8,'M.8-4.4C1.6-8.4 7.8-8 7.4-4C7.2-1 3.8 .4 3.8 5.4','M3.6 9.4L3.9 9.9'],'×':[8.6,'M1.2 1.8L6.6 8.2','M6.6 1.6L1 8.4'],'/':[7.6,'M6.4-6L.8 11'],'_':[9,'M.6 11H8']});
Object.assign(CAP,{B:['M1.4 0V14','M1.4 .4C10-1 10 6.4 1.6 6.6C11.4 6.2 11.4 14.4 1.4 13.8'],D:['M1.4 0V14','M1.4 .2C13.4-.4 13.4 14.4 1.4 13.8'],F:['M1.4 0V14','M1.4 .2H8.8','M1.4 6.8H7.4'],G:['M9.6 2.6C7-1 .8-.4 .8 7C.8 14.8 10.4 15.4 10.2 8.6H6'],H:['M1.4 0V14','M9.4 0V14','M1.4 7H9.4'],I:['M1.6 0V14'],J:['M7 0V9.6C7 15 1.2 15 .6 10.8'],K:['M1.4 0V14','M9 .2L1.6 7.8','M4 5.6L9.4 14'],M:['M1.2 14V0L6.6 9L12 0V14'],N:['M1.4 14V0L9.8 14V0'],O:['M6 0C-1 0-1 14 6 14C13 14 13 0 6 0'],Q:['M6 0C-1 0-1 14 6 14C13 14 13 0 6 0','M7.6 10.4L11.2 14.8'],V:['M.4 0L5 14L9.6 0'],X:['M.6 0L9.4 14','M9 0L.8 14'],Z:['M.8 .2H9L.8 13.8H9.4'],0:['M5 0C-.6 0-.6 14 5 14C10.6 14 10.6 0 5 0'],7:['M.8 .2H8.8L3.4 14'],8:['M8 2.6C6.6-1 1.4-.6 1.6 3C1.8 6.8 9 7 8.8 10.8C8.6 15 .8 15 .8 10.8C.8 7.2 8.2 6.8 8 2.6'],9:['M8.6 4.4C8.2-1 .8-1 .8 4.4C.8 9.4 8 9.4 8.6 4.6','M8.6 .6C9 6 8.4 11 7.2 14']});
Object.assign(CW,{B:11,D:12.2,F:9.6,G:11.6,I:3.6,J:8.4,K:10.4,M:13.6,N:11.6,O:12.4,Q:12.6,V:10.4,X:10.4,Z:10.4,0:10.4,7:9.8,8:10,9:10.2});
const isCap=c=>/[A-Z0-9]/.test(c),advOf=c=>c===' '?6.6:(isCap(c)?CW[c]*1.214:G[c][0])+.6;
/* A child's hand: every letter leans, floats and swells by its own amount, its
   lines wobble, and its strokes don't quite meet. The amounts come from the letter
   and its place in the word (n), so the same word always looks the same and the
   drawn name matches the logo images. KID turns the whole effect up or down.
   pts are already placed: x,y is the letter's origin, w its width, sc the scale. */
const KID=1.2,SEED=55;
const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7+SEED*74.7)*43758.5453;return (v-Math.floor(v))*2-1};
function kid(pts,c,n,j,sc,x,y,w){const id=c.charCodeAt(0)+n*19.3,h=k=>hash(id,k)*KID,cx=w/2,sx=1+.06*h(1),sy=1+.10*h(2),rot=.075*h(3),lean=.09*h(4),dy=.95*h(5),dx=.35*h(6),ox=.38*h(10+j),oy=.38*h(20+j),p1=3*h(30+j),p2=3*h(40+j),A=.27*KID,cs=Math.cos(rot),sn=Math.sin(rot);let d=0,px=0,py=0;
  return pts.map((p,i)=>{let a=(p[0]-x)/sc,b=(p[1]-y)/sc;if(i)d+=Math.hypot(a-px,b-py);px=a;py=b;a=(a-cx)*sx;b=(b-10)*sy;const u=a*cs-b*sn-b*lean,v=a*sn+b*cs;
    return [x+(u+cx+dx+ox+A*(Math.sin(d*.42+p1)+.55*Math.sin(d*.93+p2)))*sc,y+(v+10+dy+oy+A*(Math.cos(d*.37+p2)+.55*Math.sin(d*.81+p1)))*sc]})}
/* true when every letter of the text has been drawn */
const canWrite=t=>[...t].every(c=>c===' '||(isCap(c)?c in CAP:c in G));
/* One word as SVG paths, in units where the letter bodies are 10 tall and sit on
   y=10. Returns { w, d: [path, ...] } with a path for each stroke of the pen. */
function word(t){let x=0;const S=6,d=[],f=v=>(v/S).toFixed(2);[...t].forEach((c,n)=>{const w=advOf(c),up=isCap(c);(up?CAP[c]:G[c].slice(1)).forEach((q,j)=>{
    const p=kid(sample(q,up?S*17/14:S,x*S,up?-7*S:0,4),c,n,j,S,x*S,0,w);let s=`M${f(p[0][0])} ${f(p[0][1])}`;
    for(let i=1;i<p.length-1;i++){const e=i===p.length-2?p[i+1]:[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2];s+=`Q${f(p[i][0])} ${f(p[i][1])} ${f(e[0])} ${f(e[1])}`}
    if(p.length<3)s+=`L${f(p[p.length-1][0])} ${f(p[p.length-1][1])}`;d.push(s)});x+=w+.7});return {w:x,d}}

export { G, CAP, CW, sample, kid, isCap, advOf, canWrite, word };
