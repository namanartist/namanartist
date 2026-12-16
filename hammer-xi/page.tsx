'use client'
import {useEffect,useState,useRef} from 'react'
import {Gavel,Users,History,Shirt,Plus,DoorOpen,Timer,Gamepad2,Copy,X,Search,ChevronsRight,Flame,Zap,Crown,Bird,Sun,Mountain,Star,Swords,Gem,Waves,Info,RotateCcw,Radio} from 'lucide-react'
import {teams,colors,edit,info,cost,type Edit,money,next,price,count,bid,tick,fresh,type Game} from './game'
const icons=[Zap,Crown,Flame,Bird,Sun,Mountain,Star,Swords,Gem,Waves]
const flags:Record<string,string>={India:'🇮🇳',Australia:'🇦🇺',England:'🏴󠁧󠁢󠁥󠁮󠁧󠁿',Afghanistan:'🇦🇫','South Africa':'🇿🇦','New Zealand':'🇳🇿','Sri Lanka':'🇱🇰',Pakistan:'🇵🇰',USA:'🇺🇸',Canada:'🇨🇦',Italy:'🇮🇹',Ireland:'🇮🇪',Nepal:'🇳🇵',Zimbabwe:'🇿🇼',UAE:'🇦🇪',Oman:'🇴🇲',Namibia:'🇳🇦',Netherlands:'🇳🇱'}
const nums=[18,93,62,19,7,63,45,30,33,77,17,74]
const roles=['Batter','Bowler','Batter','Bowler','Wicketkeeper','Wicketkeeper','Batter','Bowler','All-rounder','Batter','Wicketkeeper','All-rounder','Bowler','Wicketkeeper','Bowler','Batter','Wicketkeeper','Batter','Wicketkeeper','All-rounder','Wicketkeeper','Bowler','All-rounder','Batter']
function Badge({t}:{t:number}){const Icon=icons[t];return <span className="badge" style={{background:colors[t]}}><Icon size={17} strokeWidth={2.6}/></span>}
export default function Page(){
const [g,set]=useState<Game>(fresh),[room,R]=useState(''),[id,I]=useState(0),[modal,M]=useState(''),[name,N]=useState(''),[team,T]=useState(0),[code,C]=useState(''),[query,Q]=useState(''),[err,E]=useState(''),[now,D]=useState(0),[filter,F]=useState(-1)
const offset=useRef(0),busy=useRef(false),epoch=useRef(0)
const [view,V]=useState('Available'),[pid,P]=useState(-1),[target,H]=useState(0),[notice,B]=useState('')
const players=g.order.map(k=>info(g,k)),empty=g.i>=players.length&&!g.done
const me=g.members[id]?.t??0, live=!!g.ends, lead=g.bids[0], i=Math.min(g.i,players.length-1),[player,country,club]=players[i]??info(g,-1),part=player.split(' '),seconds=live?Math.max(0,Math.ceil((g.ends-now)/1000)):room?20:12
function open(m:string){V("Available");B("");M(m);E('');Q('');F(-1)}
const channel=useRef<WebSocket|null>(null),reconnect=useRef<number>(0),[delay,L]=useState<number|null>(null),[ready,A]=useState(false)
function disconnect(){clearTimeout(reconnect.current);const ws=channel.current;channel.current=null;ws?.close();busy.current=false;A(false);L(null)}
function send(action:string,invite=room||code,change?:Edit){
 const key=sessionStorage.hammerKey ||= crypto.randomUUID()
 const request=++epoch.current
 const packet=JSON.stringify({action,key,code:invite,request,name,t:team,i:g.i,revision:g.revision,amount:next(g),edit:change})
 if(!['create','join','resume'].includes(action)){
 const ws=channel.current
 if(!ws||ws.readyState!==1||!ready)return E('Reconnecting…')
 if(busy.current)return
 busy.current=true
 const ack=(e:MessageEvent)=>{
 const d=JSON.parse(e.data)
 if(d.request!==request)return
 ws.removeEventListener('message',ack);busy.current=false
 if(d.error)return E(d.error)
 E('');if(change)after(change);if(action==='finish')open('')
 }
 ws.addEventListener('message',ack);ws.send(packet);return
 }
 disconnect()
 let current=action==='resume'?invite:''
 const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
 channel.current=ws
 const ping=()=>{if(ws.readyState===1)ws.send(JSON.stringify({action:'ping',time:Date.now()}))}
 const pulse=setInterval(ping,15000)
 ws.onopen=()=>{ws.send(packet);ping()}
 ws.onmessage=e=>{
 if(ws!==channel.current)return
 const d=JSON.parse(e.data)
 if(d.pong){const rtt=Date.now()-d.pong;offset.current=d.now-Date.now()+rtt/2;L(rtt);return}
 if(d.error&&d.request===request){disconnect();E(d.error);if(action==='resume'){R('');I(0);set(fresh());C('');sessionStorage.removeItem('lastRoom');history.replaceState(null,'',location.pathname);M('Join room')}return}
 if(d.id!==undefined){
 current=d.code;I(d.id);R(current);A(true);E('')
 sessionStorage.lastRoom=current;history.replaceState(null,'','?room='+current)
 if(action!=='resume')open('')
 }
 if(d.state){D(Date.now()+offset.current);set({...d.state,keys:[]})}
 }
 ws.onclose=()=>{clearInterval(pulse);if(ws!==channel.current)return
 A(false);busy.current=false;L(null)
 if(!current){E('Could not connect. Try again.');return}
 E('Reconnecting…');reconnect.current=window.setTimeout(()=>send('resume',current),1200)}
}
useEffect(()=>()=>disconnect(),[])
useEffect(()=>{let c=new URLSearchParams(location.search).get('room');if(c){C(c);if(sessionStorage.hammerKey&&sessionStorage.lastRoom===c)send('resume',c);else open('Join room')}},[])
useEffect(()=>{
 const timer=setInterval(()=>{const n=Date.now()+offset.current;D(n)
 if(!room&&live)set(old=>{if(!old.ends||n<old.ends&&(!old.bot||n<old.bot))return old;let x=structuredClone(old);tick(x,n,true);return x})},200)
 return ()=>clearInterval(timer)
},[room,live])
function reset(){disconnect();sessionStorage.removeItem("lastRoom");epoch.current++;busy.current=false;offset.current=0;set(fresh());I(0);R('');C('');open('');history.replaceState(null,'',location.pathname)}
function after(e:Edit){
 M('Player pool');E('');Q('')
 V(e.kind==='retain'?'Retained':['release','remove'].includes(e.kind)?'Removed':'Available')
 B(({add:'Player added as the next lot.',restore:'Restored as the next lot.',retain:'Retained for '+teams[e.team]+'.',remove:'Moved to Removed.',release:'Purse refunded. Player moved to Removed.'} as Record<string,string>)[e.kind])
}
function update(kind:string,k:number,form?:FormData){
 const e={kind,pid:k,team:target,player:String(form?.get('player')||''),country:String(form?.get('country')||''),value:Math.round(Number(form?.get('price'))*100)}
 if(room){send('edit',room,e);return}
 const x=structuredClone(g),error=edit(x,e)
 if(error){E(error);return}
 set(x);after(e)
}
const manage=id===0&&!live&&!g.done
const list=(view==='Removed'?g.removed:view==='Retained'?g.kept.map(a=>a[0]):view==='Sold / unsold'?g.order.slice(0,g.i):g.order.slice(g.i)).filter(k=>info(g,k).join(' ').toLowerCase().includes(query.toLowerCase().trim()))
function act(pass=false){
 if(room){send(live?'bid':'start');return}
 let x=structuredClone(g),n=Date.now()
 if(pass){if(!live)bid(x,1+Math.floor(Math.random()*9),n);x.ends=n;tick(x,n)}
 else bid(x,0,n)
 D(n);set(x)
}
const sold=(j:number)=>g.sales[j]?.[0]===-1?'Unsold':teams[g.sales[j]?.[0]]+' · '+money(g.sales[j]?.[1])
const last=g.sales.length-1
const start=room&&!live
const blocked=room&&!ready?true:start?id!==0:lead===me||g.purse[me]<next(g)||count(g,me)>=11
const names=['Auction room','Player pool','Squads','History']
return <>
<header><div className="wrap bar"><div className="brand"><img src="/favicon.svg" width="34" alt=""/>HAMMER <em>XI</em></div>
<nav>{[Gavel,Shirt,Users,History].map((Icon,k)=><button key={k} className={(modal===names[k]||!k&&!names.includes(modal))?'active':''} onClick={()=>open(k?names[k]:'')}><Icon/>{names[k]}</button>)}</nav>
<button className="help" onClick={()=>open('How to play')}><Info/>How to play</button></div></header>
<main className="wrap">
<div className="row top"><div className="row"><h1>Auction room</h1><button className="mode" onClick={()=>open(room?'Room details':'How to play')}>{room?<Radio/>:<Gamepad2/>}{room?room+(delay===null?'':' · '+delay+' ms'):'Practice'}</button></div>
<div className="row">{room?<><button onClick={()=>open('Room details')}><Users/>{g.members.length} joined</button><button className="primary" onClick={()=>open('Room details')}><Copy/>Invite friends</button></>:<><button onClick={()=>{C('');open('Join room')}}><DoorOpen/>Join room</button><button className="primary" onClick={()=>open('Create room')}><Plus/>Create room</button></>}</div></div>
{err&&!modal&&<p role="alert">{err}</p>}
<div className="layout"><section>
<article>
<div className="arena" hidden={empty}><div className="hero">
<div className="lot"><b>{g.done?'FINISHED':live?'LIVE':'ON THE BLOCK'}</b> LOT {String(i+1).padStart(3,'0')} / {players.length}</div>
<h2 style={{fontSize:Math.min(10,62/Math.max(1,part[0].length,part.slice(1).join(' ').length))+'cqw'}}>{part[0]}<br/>{part.slice(1).join(' ')}</h2>
<div className="meta"><span>{flags[country]} {country}</span>{roles[g.order[i]]&&<span>{roles[g.order[i]]}</span>}{club&&<span>{club}</span>}</div>
<div className="base">Base price <strong>{money(cost(g,g.order[i]))}</strong></div>
<div className="print"><div style={{fontSize:Math.min(3.65,25/part.at(-1)!.length)+'cqw'}}>{part.at(-1)}</div>{nums[g.order[i]]??(i*31%99+1)}</div>
</div></div>
<div className="controls">{empty?<><h1>No players left</h1><button onClick={()=>open('Player pool')}>Open player pool</button></>:g.done?<><h1>Auction complete</h1><button className="primary" onClick={()=>open('Squads')}>View squads</button></>:<>
<div className="row bidline"><div><small>{live&&lead!==undefined?'CURRENT BID':'OPENING BID'}</small><h3>{money(price(g))}</h3></div>
<div className="leader">{lead!==undefined?<><Badge t={lead}/>{teams[lead]} leading</>:room?start?'Waiting for host':'Bidding open':'No bids yet'}</div>
<div className="clock"><Timer/>{String(seconds).padStart(2,'0')}s</div></div>
<div className="track"><div style={{width:(seconds/(room&&!g.bids.length?20:12)*100)+'%',background:seconds<5?'#ff795f':''}}/></div>
<div className="row actions"><button className="primary" disabled={blocked} onClick={()=>act()}><Gavel/>{start?id===0?'Start bidding':'Waiting for host':lead===me?'Your team leads':blocked?'Limit reached':'Bid '+money(next(g))}</button>
{!room&&<button onClick={()=>act(true)}><ChevronsRight/>{live?'Close lot':'Pass'}</button>}</div>
{last>=0&&<button className="result" onClick={()=>open('History')}>{players[last][0]} · {sold(last)}</button>}
</>}</div></article>
</section>
<article className="teams"><div className="row title"><h4><Users/>Teams</h4><span>{room?new Set(g.members.map(m=>m.t)).size:10} playing</span></div>
<div className="tr label"><small>TEAM</small><small>SQUAD</small><small>PURSE LEFT</small></div>
{teams.map((n,t)=><button key={n} className={'tr '+(me===t?'mine':'')} onClick={()=>{open('Squads');F(t)}}><span><Badge t={t}/>{n}{me===t&&<em>YOU</em>}</span><span>{count(g,t)}/11</span><strong>{money(g.purse[t])}</strong></button>)}</article>
</div>
<article className="queue"><div className="row title"><h4>Up next</h4><button onClick={()=>open('Player pool')}>View player pool</button></div>
<div className="cards">{players.slice(i+1,i+6).map(([n,c],k)=><button key={n} onClick={()=>{open('Player pool');Q(n)}}><Shirt style={{color:['#6faaff','#ffd451','#65d1fd','#719eff','#fc747c'][k]}}/><div>{n}<span>{c}</span></div></button>)}</div></article>
<footer>Virtual purses only · Cricket auction simulator<button onClick={()=>open('Reset')}><RotateCcw/>{room?'Leave room':'Reset practice'}</button></footer>
</main>
{modal&&<div className="shade" onMouseDown={e=>{if(e.target===e.currentTarget)open('')}}><div className={modal==="Player pool"?"dialog pool":"dialog"} role="dialog" aria-label={modal}>
<div className="row title"><h1>{modal}</h1><button aria-label="Close" onClick={()=>open('')}><X/></button></div>
{err&&<p role="alert">{err}</p>}
{['Join room','Create room'].includes(modal)&&<form onSubmit={e=>{e.preventDefault();send(modal==='Join room'?'join':'create')}}>
{modal==='Join room'&&<input required placeholder="7-character room code" value={code} onChange={e=>C(e.target.value.toUpperCase().trim())}/>}
<input required placeholder="Your name" maxLength={20} value={name} onChange={e=>N(e.target.value)}/>
<p>Live rooms reset on server restart. Pick a team. Friends who choose the same city share its purse and squad.</p>
<div className="picks">{teams.map((n,t)=><button type="button" key={t} className={team===t?'chosen':''} onClick={()=>T(t)}><Badge t={t}/>{n}</button>)}</div><button className="primary">{modal}</button></form>}
{modal==='Room details'&&<><p>{delay!==null&&<span>Server round trip {delay} ms · </span>}Room code <strong>{room}</strong> · Invite people with site access.</p><button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);E('Invite link copied')}catch{E(location.href)}}}><Copy/>Copy invite link</button>
{id===0&&!live&&!g.done&&g.i>0&&<button style={{marginTop:12}} onClick={()=>open('Finish auction')}>Finish auction</button>}
{g.members.map((m,k)=><div className="item" key={k}>{m.name}{k===0?' (Host)':''}{id===k?' · You':''}<span>{teams[m.t]}</span></div>)}</>}
{modal==='Finish auction'&&<><p>End bidding for everyone? Final squads and sale prices will stay available.</p><button className="primary" onClick={()=>send('finish')}>End bidding</button></>}
 {modal==='Player pool'&&<>
{manage?<button className="primary add" onClick={()=>open('Add player')}><Plus/>Add player</button>:<p>{g.done?'Auction complete':live?'Player changes unlock between lots.':'Only the host can edit this pool.'}</p>}
<div className="tabs">{['Available','Removed','Retained','Sold / unsold'].map((v,j)=><button key={v} className={view===v?'chosen':''} onClick={()=>{V(v);B('');Q('');E('')}}>{v} · {[g.order.length-g.i,g.removed.length,g.kept.length,g.i][j]}</button>)}</div>
<label><Search/><input placeholder="Search player, country or IPL code" value={query} onChange={e=>Q(e.target.value)}/></label>
{notice&&<div className="notice" role="status">{notice}</div>}
<div className="scroll" key={view+query+g.revision}>{list.map(k=>{
 const [n,c,a]=info(g,k),r=g.kept.find(x=>x[0]===k),j=g.order.indexOf(k)
 return <div className="poolrow" key={k}><div className="item"><div>{n}<span>{c} {a} {j>=0?'· Lot '+(j+1):''}</span></div><strong>{r?teams[r[1]]+' · '+money(r[2]):j>=0&&j<g.i?sold(j):money(cost(g,k))}</strong></div>
 {manage&&view!=='Sold / unsold'&&<div className="tools">{r?<button onClick={()=>{P(k);M('Release player');E('')}}>Release & refund</button>:<>
 {view==='Removed'?<button onClick={()=>update('restore',k)}>Restore to auction</button>:<button onClick={()=>update('remove',k)}>Remove</button>}
 <button className="retain" onClick={()=>{P(k);H(me);M('Retain player');E('')}}>Retain</button></>}</div>}</div>})}
 {!list.length&&<p>{query?'No matches in this tab.':'No players here yet.'}</p>}</div></>}
{['Add player','Retain player','Release player'].includes(modal)&&<form className="edit" onSubmit={e=>{e.preventDefault();update(modal==='Add player'?'add':modal==='Retain player'?'retain':'release',pid,new FormData(e.currentTarget))}}>
{modal==='Add player'?<><p>The new player will be up next in this auction.</p><label>Player name<input required name="player" maxLength={32} placeholder="Full name"/></label><label>Country<input required name="country" defaultValue="India" maxLength={24}/></label></>:<h4>{info(g,pid)[0]}</h4>}
{modal==='Retain player'&&<><p>Sign directly to a squad and deduct the retention price from its purse.</p><label>Team<select value={target} onChange={e=>H(+e.target.value)}>{teams.map((n,k)=><option key={n} value={k}>{n} · {count(g,k)}/11 · {money(g.purse[k])}</option>)}</select></label></>}
{modal==='Release player'?<p>Refund the full retention price and move this player to Removed. You can restore or retain them again.</p>:<label>{modal==='Add player'?'Base':'Retention'} price (₹ Cr)<input type="number" inputMode="decimal" required name="price" min="0.01" step="0.01" max={modal==='Add player'?120:g.purse[target]/100} defaultValue={modal==='Add player'?1:cost(g,pid)/100}/></label>}
<button className="primary" disabled={!manage}>{modal}</button><button type="button" onClick={()=>{M('Player pool');E('')}}>Back to pool</button></form>}
{modal==='Squads'&&<><select value={filter} onChange={e=>F(+e.target.value)}><option value={-1}>All teams</option>{teams.map((n,k)=><option key={k} value={k}>{n}</option>)}</select>
{teams.map((n,t)=>(filter===-1||filter===t)&&<div key={n}><h4><Badge t={t}/>{n} · {count(g,t)}/11 · {money(g.purse[t])}</h4>{!count(g,t)&&<p>No signings yet</p>}{g.kept.map(([k,w,v])=>w===t&&<div key={'r'+k} className="item">{info(g,k)[0]}<span>Retained · {money(v)}</span></div>)}{g.sales.map(([w,v],j)=>w===t&&<div key={j} className="item">{players[j][0]}<span>{money(v)}</span></div>)}</div>)}</>}
{modal==='History'&&<>{g.bids.map((t,k)=><div className="item" key={k}>{teams[t]} bid on {player}<span>{money(price(g)-25*k)}</span></div>)}{!g.bids.length&&!g.sales.length&&<p>Your bids and completed lots will appear here.</p>}{g.sales.map((_,j)=><div key={j} className="item">{players[last-j][0]}<span>{sold(last-j)}</span></div>)}</>}
{modal==='How to play'&&<><p>Build an XI with ₹120 Cr in virtual funds. In practice you control Mumbai against nine bots. Bid to start or pass to give the player to a rival. Close lot settles the current bid immediately.</p><p>Create a room to host friends. Share the code, choose cities and start each lot when everyone is ready. Anyone on a team can bid from its shared purse. Only human teams bid in rooms. Open Player pool between lots to add, remove or retain players. Restore a removed player to put them up next. Retained players can be released for a full refund. Completed lots are final. Each new room starts with the original pool. Between lots, the host can tap the room code to finish early.</p><p>Each raise adds ₹0.25 Cr and resets the clock to 12 seconds. Highest bid wins. A multiplayer lot with no bids closes unsold after 20 seconds.</p><p>The pool combines IPL and 2026 Men’s T20 World Cup squad lists. Prices and jersey numbers are for gameplay.</p></>}
{modal==='Reset'&&<><p>{room?'Save the room code to rejoin from this tab. Host controls stay with the original tab. Rooms expire on server restart.':'Clear your practice squad and return to the first lot?'}</p><button className="primary" onClick={reset}>{room?'Leave room':'Reset practice'}</button></>}
</div></div>}
</>}
