// The first and last ink rows separate the silhouette from its engraved base.
const designs = [
  ['jubilee','Jubilee Ribbon',79,1190,225,941,'DEEMED UNIVERSITY','1957 — 2027'],
  ['facade','Heritage Hall',72,1196,225,968,'1957 — 2027'],
  ['sunrise','First Light',132,1125,157,916,'MITS GWALIOR','1957 – 2027   ◆   NAAC A++'],
  ['ribbon','Golden Arc',77,1192,225,941,'1957 — 2027'],
  ['honours','Academic Honours',78,1192,165,872,'NAAC A++','1957 — 2027'],
  ['lettering','The Insignia',62,1195,163,955,'1957 — 2027'],
  ['book','Open Book',79,1191,166,862,'MITS GWALIOR','1957 — 2027'],
  ['jali','The Lattice',101,1157,170,887,'MITS GWALIOR','1957 — 2027'],
  ['petals','Seven Petals',102,1156,169,887,'MITS GWALIOR','1957 — 2027'],
  ['orbit','Solar Orbit',102,1155,171,871,'MITS GWALIOR','1957 — 2027'],
  ['seal','Anniversary Seal',78,1193,227,941,'DEEMED UNIVERSITY']
];
// Geometry in each 768 × 512 photographic plate. Center, width, top surface, fascia limits.
const locations = [
 ['main','Main Building',386,434,423,429,479],
 ['entrance','Main Gate',386,434,423,429,479],
 ['knowledge','Knowledge Centre',385,434,423,429,479],
 ['fountain','Fountain Courtyard',386,434,423,429,479],
 ['lrc','Learning Resource Centre',387,397,415,421,475],
 ['management','Management Block',386,396,415,421,475],
 ['garden','Courtyard Garden',387,401,396,403,460],
 ['avenue','Palm Avenue',387,401,396,403,460],
 ['hostel','Boys’ Hostel',384,408,418,424,475],
 ['block-v','Block V Hostel',385,406,419,425,476],
 ['residence','Residential Courtyard',384,408,419,425,476],
 ['north','White Gate',385,406,419,425,476],
 ['statue','Statue Lawn',384,482,391,398,464],
 ['canteen','Campus Canteen',384,482,391,398,464],
 ['football','Football Ground',384,482,391,398,464],
 ['basketball','Basketball Court',384,482,391,398,464],
 ['workshop','Central Workshop',384,403,419,427,484],
 ['library','Library Atrium',384,403,419,427,484],
 ['lab','AI Laboratory',382,406,418,426,483],
 ['jubilee-gate','Jubilee Gate at Dusk',383,403,418,426,483]
];
const artPath = d => d ? 'art/'+designs[d][0]+'.webp' : 'art/MITS-70.svg';
const sitePath = k => 'campus/quad-'+(1+Math.floor(k/4))+'.webp';
const images = new Map(), faces = new Map();
function source(path) {
  if(!images.has(path)) {
    const i = new Image();
    const ready = new Promise((resolve,reject)=>{
      i.onload=()=>resolve(i);
      i.onerror=()=>{images.delete(path);reject(new Error('Image unavailable'))};
      i.src=path;
    });
    images.set(path,ready);
  }
  return images.get(path);
}
function surface(w,h) {
  const e=document.createElement('canvas');
  e.width=w;e.height=h;
  return e.getContext('2d');
}
function ramp(c,x,y,w,h,stops) {
  const g=c.createLinearGradient(x,y,w,h);
  stops.forEach(([at,tone])=>g.addColorStop(at,tone));return g;
}
// Make a shallow metal extrusion of the selected mark. Exterior whites are
// open space, enclosed whites are enamel inlays with the original crest.
function metal(d,art) {
  const [name,,l,r,t,b]=designs[d], w=r-l+9,h=b-t+9, n=w*h;
  const ctx=surface(w,h);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
  ctx.drawImage(art,0,0,1254,1254,4-l,4-t,1254,1254);
  const pixels=ctx.getImageData(0,0,w,h), p=pixels.data;
  const open=new Uint8Array(n), q=new Int32Array(n);
  let end=0;
  function check(i){
    if(open[i]||Math.min(p[i*4],p[i*4+1],p[i*4+2])<155)return;
    open[i]=1;q[end++]=i;
  }
  for(let i=0;i<w;i++){check(i);check(n-1-i)}
  for(let i=0;i<n;i+=w){check(i);check(i+w-1)}
  for(let a=0;a<end;a++){
    const i=q[a];
    if(i%w)check(i-1); if(i%w<w-1)check(i+1);
    if(i>=w)check(i-w); if(i<n-w)check(i+w);
  }
  const needBadge=[0,1,3,10].includes(d);
  // Gold brushed highlights follow the broad strokes. The fine crest details remain flat.
  for(let j=0;j<n;j++){
    const i=j*4,x=j%w,y=(j/w)|0,rr=p[i],gg=p[i+1],bb=p[i+2];
    const a=Math.min(rr,gg,bb), u=x/w, v=y/h;
    const light=.92+.10*Math.sin(u*19+v*5)+.16*Math.cos(v*9-u*8)+.05*Math.cos(u*57+v*14);
    const spec=28*Math.pow(Math.max(0,Math.cos(u*24+v*12)),10);
    if(open[j]){p[i+3]=Math.max(0,(195-a)*5);continue}
    if(a>190) {
      const m=.99+.018*Math.sin(u*8+v*1.8)-.038*v;
      p[i]=rr*m;p[i+1]=gg*m-4;p[i+2]=bb*m-13;
    } else if(rr>gg && gg>bb+32 && rr>110){
      p[i]=rr*light+26+spec;p[i+1]=gg*light+21+spec;p[i+2]=bb+34+spec*1.7;
    } else if(rr>gg*1.6&&rr>bb*1.5){
      p[i]=rr*light+5+spec;p[i+1]=gg+spec*.60;p[i+2]=bb+spec*.66;
    }
    if(a<168 && (!open[j-w]&&!open[j-1]) && (open[j+w]||open[j+1])) {
      p[i]*=.62;p[i+1]*=.60;p[i+2]*=.55;
    }
    if(a<168 && (open[j-w]||open[j-1])){
      p[i]=p[i]*.60+100;p[i+1]=p[i+1]*.6+91;p[i+2]=p[i+2]*.6+78;
    }
  }
  ctx.putImageData(pixels,0,0);
  const side=surface(w,h);
  side.drawImage(ctx.canvas,0,0);side.globalCompositeOperation='source-atop';
  side.fillStyle=ramp(side,0,0,0,h,[[0,'#29130788'],[.28,'#411601a0'],[.48,'#905b1855'],[.66,'#1f0f0bbb'],[.89,'#48210c66'],[1,'#311406dd']]);
  side.fillRect(0,0,w,h);
  const out=surface(w+34,h+18);
  for(let j=18;j>0;j-=2)out.drawImage(side.canvas,4+j,9-j*.30);
  const insert=[
    [786,592,257,274],[785,605,267,285],null,[786,592,257,274],
    [797,516,256,269],[782,561,314,346],[797,516,256,269],null,null,[790,520,236,251],[786,592,257,274]
  ][d];
  if(insert){
    const [x,y,rx,ry]=insert;
    out.save();out.translate(x-l+8,y-t+13);
    out.fillStyle=ramp(out,-rx,0,rx,ry,[[0,'#dcbe94'],[.15,'#faf0d8'],[.48,'#fff9e9'],[.95,'#e8d5b7']]);
    out.beginPath();out.ellipse(0,0,rx,ry,-.08,0,7);out.fill();out.restore();
  }
  if(needBadge){
    const [cx,cy,rad]=d===1?[237,474,118]:d===10?[239,468,121]:[243,456,100];
    out.save();out.translate(cx-l+8,cy-t+13);
    out.fillStyle='#422811';out.beginPath();out.arc(7,0,rad+5,0,7);out.fill();
    out.fillStyle=ramp(out,0,-rad,0,rad,[[0,'#ffefbb'],[.28,'#ab731e'],[.65,'#d7ac55'],[1,'#ffedaa']]);
    out.beginPath();out.arc(0,0,rad+4,0,7);out.fill();
    out.fillStyle='#fff6e3';out.beginPath();out.arc(0,0,rad-3,0,7);out.fill();out.restore();
  }
  out.drawImage(ctx.canvas,4,9);
  return out.canvas;
}
async function model(d){
  if(!faces.has(d)){
    const im=await source(artPath(d));
    if(!faces.has(d)){
      if(faces.size>=3)faces.delete(faces.keys().next().value);
      faces.set(d,metal(d,im));
    }
  }
  return faces.get(d);
}
function engraving(g,s,cx,w,a,b) {
  const height=b-a;
  const rows=s.slice(6);
  const size=Math.min(23,height*(rows.length===2?.345:.47));
  g.font='bold '+size+'px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
  const line=(str,y)=>{
    const spacing=size*.18;
    const width=g.measureText(str).width+spacing*(str.length-1);
    g.save();g.translate(cx,y);
    if(width>w*.89)g.scale(w*.89/width,1);
    let x=-width/2;
    for(const ch of str){
      const cw=g.measureText(ch).width;
      g.fillStyle='#fff7dd';g.fillText(ch,x+cw/2-.3,.9);
      g.fillStyle='#361900';g.fillText(ch,x+cw/2+.8,.3);
      g.fillStyle='#5e3217';g.fillText(ch,x+cw/2,0);
      x+=cw+spacing;
    }
    g.restore();
  };
  rows.forEach((r,i)=>line(r,a+height*(rows.length===1?.54:i===0?.31:.755)));
}
let localImage=null, placement={x:384,y:437,w:385};
async function renderScene(k,d,px=1536){
  const g=surface(px,Math.round(px*2/3));
  g.scale(px/768,px/768);g.imageSmoothingQuality='high';
  if(!k&&!d) {
    g.drawImage(await source('campus/lawn.webp'),0,0,768,512);
    return g.canvas;
  }
  const local=k===locations.length;
  const [bg,face]=await Promise.all([local?localImage:source(sitePath(k)),model(d)]);
  let center,width,top,start,end;
  if(!local) {
    const sx=(k%2)*768,sy=(Math.floor(k/2)%2)*512;
    // Avoid showing any part of the neighboring frame.
    g.drawImage(bg,sx+3,sy+4,762,504,0,0,768,512);
    [,,center,width,top,start,end]=locations[k];
    center=(center-3)*768/762;width*=768/762;
    [top,start,end]=[top,start,end].map(y=>(y-4)*512/504);
  } else {
    const {width:bw,height:bh}=bg, ratio=Math.max(768/bw,512/bh);
    g.drawImage(bg,(768-bw*ratio)/2,(512-bh*ratio)/2,bw*ratio,bh*ratio);
    center=placement.x;width=placement.w;top=placement.y;
    start=top+width*.016;end=start+width*.135;
    g.save();g.shadowColor='#24170898';g.shadowBlur=12;g.shadowOffsetX=13;g.shadowOffsetY=6;
    g.fillStyle=ramp(g,0,start,0,end,[[0,'#eddbc0'],[1,'#c4ab91']]);
    g.fillRect(center-width/2,start,width,end-start);
    g.restore();g.fillStyle='#f5e9d4';g.beginPath();
    g.moveTo(center-width/2,start);g.lineTo(center-width*.45,top-width*.016);
    g.lineTo(center+width*.45,top-width*.016);g.lineTo(center+width/2,start);g.fill();
  }
  const fw=width*.90,fh=fw*face.height/face.width;
  g.save();g.translate(center,top);
  g.scale(fw*.54,width*.019);
  const shadow=g.createRadialGradient(0,0,.1,0,0,1);
  shadow.addColorStop(0,'#331705b0');shadow.addColorStop(.83,'#30130555');shadow.addColorStop(1,'#23100000');
  g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
  g.save();
  if(k===19){g.shadowColor='#ffdda866';g.shadowBlur=26;}
  g.drawImage(face,center-fw/2,top-fh+fh*.014,fw,fh);
  g.restore();
  engraving(g,designs[d],center,width,start,end);
  return g.canvas;
}
