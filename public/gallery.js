const $=id=>document.getElementById(id);
const N=locations.length, M=designs.length;
const two=i=>String(i).padStart(2,'0');
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
const icons='<svg aria-hidden="true"><use href="#check"/></svg>';
let k=0,d=0,version=0,thumbVersion=0,tour,notice,dragging,activeTab=0;
const isOwn=()=>k===N;
const getLocation=()=>isOwn()?'Your photo':locations[k][1];
const token=()=>[locations[k]?.[0]||'main',designs[d][0]].join('/');
const filename=()=> 'MITS-70-'+designs[d][0]+'-'+(locations[k]?.[0]||'personal');
function note(str){
  clearTimeout(notice);$('note').textContent=str;$('note').hidden=false;
  notice=setTimeout(()=>$('note').hidden=true,3600);
}
function paint(target,c) {
 const g=target.getContext('2d');
 g.drawImage(c,0,0,target.width,target.height);
}
function selectTab(m) {
 activeTab=m;
 $('sites').setAttribute('aria-pressed',!m);$('marks').setAttribute('aria-pressed',!!m);
 $('siteList').hidden=!!m;$('markList').hidden=!m;
 $('list').scrollTop=0;reveal();
}
function reveal(){
 const child=(activeTab?$('markList'):$('siteList')).children[activeTab?d:k];
 if(!child)return;
 const list=$('list'), rect=list.getBoundingClientRect(), selected=child.getBoundingClientRect();
 if(selected.top<rect.top+3)list.scrollTop+=selected.top-rect.top-6;
 else if(selected.bottom>rect.bottom-4)list.scrollTop+=selected.bottom-rect.bottom+6;
}
function makeChoice(m,index){
 const b=document.createElement('button');
 const art=document.createElement(m?'img':'canvas');
 if(m){art.alt='';art.src=artPath(index);art.loading='lazy'}
 else {art.width=360;art.height=240;art.setAttribute('aria-hidden','true')}
 b.append(art);b.insertAdjacentHTML('beforeend',icons);
 b.append(document.createTextNode((m?designs:locations)[index][1]));
 b.onclick=()=>{stop();draw(m?k:index,m?index:d)};
 $(m?'markList':'siteList').append(b);
}
locations.forEach((_,i)=>makeChoice(0,i));designs.forEach((_,i)=>makeChoice(1,i));
async function thumbs(d0){
 const run=++thumbVersion,originIndex=isOwn()?0:k;
 for(let a=0;a<N;a++){
  if(run!==thumbVersion)return;
  const i=(a+originIndex)%N;
  try{
   const c=await renderScene(i,d0,360);
   if(run!==thumbVersion)return;
   paint($('siteList').children[i].firstElementChild,c);
   if(a%2)await nextFrame();
  }catch(e){console.warn('Thumbnail unavailable',i)}
 }
}
function stop() {
 clearInterval(tour);tour=null;
 $('playTour').innerHTML='<svg><use href="#play"/></svg><span>Slideshow</span>';
 $('playTour').setAttribute('aria-label','Play campus slideshow');
}
function step(by){draw(((isOwn()?by<0?0:-1:k)+by+N)%N,d)}
function header(){
 $('place').textContent=getLocation();
 $('sceneTitle').textContent=getLocation()+'  ·  '+designs[d][1];
 $('counter').textContent=isOwn()?'':two(k+1)+' / '+N;
 $('name').textContent=designs[d][1];$('chosen').src=artPath(d);
 $('tag').textContent=d?'Design '+two(d+1)+' of '+M:'Featured design';
 $('hero').setAttribute('aria-label',designs[d][1]+' logo at '+getLocation());
 $('hero').classList.toggle('local',isOwn());
 $('position').hidden=!isOwn();$('copy').hidden=isOwn();
 $('playTour').hidden=isOwn();
 [$('siteList'),$('markList')].forEach((l,m)=>[...l.children].forEach((c,i)=>c.setAttribute('aria-pressed',i===(m?d:k))));
 if(!isOwn()&&location.hash.slice(1)!==token()) history.replaceState(null,'','#'+token());
 if(isOwn())history.replaceState(null,'',location.pathname);
 reveal();
}
async function draw(site,design,first=false,move=false){
 const changed=first||design!==d;
 const id=++version;
 k=site;d=design;
 if(!move)header();
 $('save').disabled=$('save2').disabled=$('expand').disabled=true;
 const slow=setTimeout(()=>{if(version===id){$('load').textContent='Loading preview…';$('load').hidden=false}},375);
 try{
  const c=await renderScene(site,design);
  if(version!==id)return;
  paint($('hero'),c);
  if($('wide').open)paint($('zoom'),c);
  $('load').hidden=true;$('save').disabled=$('save2').disabled=$('expand').disabled=false;
  if(changed||!thumbVersion||lastThumb!==design) {lastThumb=design;thumbs(design)}
 }catch(err){
  if(version===id){stop();$('load').hidden=false;$('load').textContent='Preview unavailable. Try again.'}
  console.error(err);
 }finally{clearTimeout(slow)}
}
let lastThumb=-1;
function readHash(){
 const [s,m]=location.hash.slice(1).split('/');
 stop();draw(Math.max(0,locations.findIndex(x=>x[0]===s)),Math.max(0,designs.findIndex(x=>x[0]===m)),true);
 if(s==="logo")showMark(0);
}
$('prev').onclick=$('back2').onclick=()=>{stop();step(-1)};
$('nextPlace').onclick=$('forward2').onclick=()=>{stop();step(1)};
$('sites').onclick=()=>selectTab(0);
$('marks').onclick=$('switch').onclick=()=>selectTab(1);
$('playTour').onclick=()=>{
 if(tour){stop();return}
 $('playTour').innerHTML='<svg><use href="#pause"/></svg><span>Pause</span>';
 $('playTour').setAttribute('aria-label','Pause slideshow');
 step(1);tour=setInterval(()=>step(1),4200);
};
$('copy').onclick=async()=>{
 stop();
 try{await navigator.clipboard.writeText(location.href);note('Preview link copied')}
 catch{window.prompt('Copy this preview link',location.href)}
};
function showMark(which) {
 stop();$('largeMark').src=artPath(which);$('markTitle').textContent=designs[which][1];
 $('idea').hidden=$('vector').hidden=!!which;$('final').hidden=!which;
 $('png').href=which?artPath(which):'art/MITS-70-Gwalior.png';
 $('png').lastChild.textContent=which?'Download WebP':'Download PNG';
 if(!$('logoModal').open)$('logoModal').showModal();
}
$('logo').onclick=()=>showMark(d);$('final').onclick=()=>showMark(0);
$('expand').onclick=()=>{stop();paint($('zoom'),$('hero'));$('wide').showModal()};
$('hero').onclick=()=>{if(!isOwn())$('expand').click()};
document.querySelectorAll('dialog').forEach(x=>{
 x.querySelector('.dismiss').onclick=()=>x.close();
 x.onclick=e=>{if(e.target===x&&(e.offsetX<0||e.offsetY<0||e.offsetX>x.clientWidth||e.offsetY>x.clientHeight))x.close()};
});
document.addEventListener('keydown',e=>{
 if($('logoModal').open||e.target.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();stop();step(e.key==='ArrowLeft'?-1:1)}
});
$('custom').onclick=()=>{stop();$('pick').click()};
$('pick').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 e.target.value='';
 if(!/^image\/(jpeg|png|webp|avif)$/.test(f.type)){note('Choose a JPEG, PNG, WebP or AVIF photo');return}
 const temp=URL.createObjectURL(f);
 try{
  const img=new Image();img.src=temp;await img.decode();localImage=img;
  placement={x:384,y:437,w:385};$('size').value=385;draw(N,d);
  note('Your photo stays on this device');
 }catch{note('Could not open this photo. Try a JPEG or PNG.')}
 finally{URL.revokeObjectURL(temp)}
};
function moveLogo(x,y,w){
 const half=w*.5;
 placement={x:Math.max(half+4,Math.min(764-half,x)),y:Math.max(w*.72,Math.min(506-w*.155,y)),w};
 draw(N,d,false,true);
}
$('size').oninput=e=>moveLogo(placement.x,placement.y,Number(e.target.value));
$('hero').onpointerdown=e=>{
 if(!isOwn())return;
 e.target.setPointerCapture(e.pointerId);
 dragging={x:e.clientX,y:e.clientY,start:placement};
};
$('hero').onpointermove=e=>{
 if(!dragging||!isOwn())return;
 const delta=768/e.target.clientWidth;
 moveLogo(dragging.start.x+(e.clientX-dragging.x)*delta,dragging.start.y+(e.clientY-dragging.y)*delta,placement.w);
};
$('hero').onlostpointercapture=()=>dragging=null;
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
const jpg=canvas=>new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(new Error('Image encoding failed')),'image/jpeg',.95));
$('save').onclick=$('save2').onclick=async()=>{
 stop();const name=filename();
 try{download(await jpg($('hero')),name+'.jpg')}catch{note('Image download failed. Try again.')}
};
// A ZIP with stored JPEG entries keeps the entire export on the visitor's device.
const crcTable=Uint32Array.from({length:256},(_,n)=>{
 for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n;
});
function archive(files){
 let offset=0,centralSize=0;const contents=[],dirs=[];
 for(const [name,data] of files){
  let crc=-1;for(const byte of data)crc=crcTable[(crc^byte)&255]^(crc>>>8);crc=~crc;
  const fn=new TextEncoder().encode(name),len=data.length;
  const local=new Uint8Array(30+fn.length),cen=new Uint8Array(46+fn.length);
  const h=new DataView(local.buffer);h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);
  h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,len,true);h.setUint32(22,len,true);
  h.setUint16(26,fn.length,true);local.set(fn,30);
  const c=new DataView(cen.buffer);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);
  cen.set(local.subarray(4,30),6);c.setUint32(42,offset,true);cen.set(fn,46);
  contents.push(local,data);dirs.push(cen);centralSize+=cen.length;offset+=local.length+len;
 }
 const end=new DataView(new ArrayBuffer(22));end.setUint32(0,0x06054b50,true);
 end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);
 end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
 return new Blob([...contents,...dirs,end.buffer],{type:'application/zip'});
}
$('all').onclick=async()=>{
 stop();const design=d,files=[],button=$('all'),label=button.querySelector('span');button.disabled=true;
 try{
  for(let i=0;i<N;i++){
   label.textContent='Preparing '+(i+1)+' of '+N;
   const c=await renderScene(i,design);
   const bytes=new Uint8Array(await (await jpg(c)).arrayBuffer());
   files.push([two(i+1)+'-'+locations[i][0]+'.jpg',bytes]);c.width=1;await nextFrame();
  }
  download(archive(files),'MITS-70-'+designs[design][0]+'-campus.zip');note('Your 20 campus previews are ready');
 }catch{note('Could not make the ZIP. Try saving a single preview.')}
 finally{label.textContent='Save all 20 locations';button.disabled=false}
};
window.addEventListener('hashchange',readHash);
readHash();
