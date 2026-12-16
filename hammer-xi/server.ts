import {createServer} from 'node:http'
import {readFileSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {randomBytes} from 'node:crypto'
import {WebSocketServer,WebSocket} from 'ws'
import {fresh,tick,bid,next,edit,type Game} from './game'
const types={js:'text/javascript',html:'text/html',css:'text/css',svg:'image/svg+xml',woff2:'font/woff2',webp:'image/webp'}
const files=new Map()
for(const name of readdirSync('public')){
 const buf=readFileSync('public/'+name),type=types[name.split('.').pop()]||'text/plain'
 files.set('/'+name,{buf,type,zip:/text|svg/.test(type)?gzipSync(buf):null})
}
const server=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/healthz')return res.end('ok')
 const asset=files.get(path==='/'?'/index.html':path)
 if(!asset){res.writeHead(404);res.end();return}
 const compressed=asset.zip&&req.headers['accept-encoding']?.includes('gzip')
 if(compressed)res.setHeader('Content-Encoding','gzip')
 res.writeHead(200,{'Content-Type':asset.type,'Cache-Control':/woff2|webp/.test(asset.type)?'public,max-age=86400':'no-cache','Vary':'Accept-Encoding','Referrer-Policy':'no-referrer'})
 res.end(compressed?asset.zip:asset.buf)
})
const sockets=new WebSocketServer({server,path:'/live',maxPayload:4096,perMessageDeflate:false})
type Room={g:Game,code:string,clients:Map<WebSocket,number>,timer?:NodeJS.Timeout,used:number}
const rooms=new Map<string,Room>()
function broadcast(r:Room){
 const {keys,...state}=r.g
 const msg=JSON.stringify({state,code:r.code,now:Date.now()})
 for(const ws of r.clients.keys())if(ws.readyState===1) ws.send(msg)
}
function schedule(r:Room){
 clearTimeout(r.timer)
 if(!r.g.ends)return
 r.timer=setTimeout(()=>{tick(r.g,Date.now());broadcast(r);schedule(r)},Math.max(1,r.g.ends-Date.now()))
}
sockets.on('connection',(ws,req)=>{
 req.socket.setNoDelay(true)
 let room:Room|undefined,alive=true,tokens=25,since=Date.now()
 ws.on('pong',()=>alive=true)
 const interval=setInterval(()=>{if(!alive)return ws.terminate();alive=false;ws.ping()},25000)
 ws.on('close',()=>{clearInterval(interval);if(room){room.clients.delete(ws);room.used=Date.now()}})
 ws.on('error',()=>ws.terminate())
 ws.on('message',raw=>{
 const now=Date.now()
 tokens=Math.min(25,tokens+(now-since)/150);since=now
 if(--tokens<0)return ws.close(1008)
 let b
 try{b=JSON.parse(raw.toString())}catch{return ws.close(1007)}
 if(!b||typeof b!=='object')return ws.close(1007)
 const send=(data:any)=>ws.send(JSON.stringify({request:b.request,now:Date.now(),...data}))
 const fail=(error:string)=>send({error})
 if(b.action==='ping')return send({pong:b.time})
 if(!room){
 if(!['create','join','resume'].includes(b.action)||typeof b.key!=='string'||b.key.length!==36)return fail('Join a room first.')
 let r=rooms.get(b.code)
 if(b.action==='create'){
 if(rooms.size>=3000)return fail('Room limit reached.')
 const code=randomBytes(4).toString('hex').slice(0,7).toUpperCase()
 if(rooms.has(code))return fail('Please retry.')
 r={g:fresh(),code,clients:new Map(),used:now}
 }
 if(!r)return fail('Room expired or code incorrect. Create or join another room.')
 let id=r.g.keys.indexOf(b.key)
 if(id<0){
 if(b.action==='resume'||!Number.isInteger(b.t)||b.t<0||b.t>=10||typeof b.name!=='string'||!b.name.trim()||r.g.keys.length>=60)return fail('Enter a name and select an available room.')
 id=r.g.keys.length;r.g.keys.push(b.key);r.g.members.push({name:b.name.trim().slice(0,20),t:b.t})
 }
 room=r;rooms.set(r.code,r);r.clients.set(ws,id);tick(r.g,now);send({id,code:r.code});broadcast(r);return
 }
 const g=room.g,id=room.clients.get(ws)!
 room.used=now
 if(g.ends&&g.ends<=now){tick(g,now);broadcast(room);return fail('Lot closed.')}
 if(b.i!==g.i||b.revision!==g.revision)return fail('Pool changed. Please try again.')
 if(b.action==='bid'){
 if(!g.ends||b.amount!==next(g)||!bid(g,g.members[id].t,now))return fail('Bid changed. Check the latest price.')
 }else{
 if(id!==0||g.ends||g.done)return fail('Only the host can change the auction between lots.')
 if(b.action==='start'&&g.i<g.order.length)g.ends=now+20000
 else if(b.action==='finish'&&g.i)g.done=true
 else if(b.action==='edit'&&b.edit){const error=edit(g,b.edit);if(error)return fail(error)}
 else return fail('Action unavailable.')
 }
 schedule(room);send({ok:true});broadcast(room)
 })
})
setInterval(()=>{for(const [code,r] of rooms)if(!r.clients.size&&Date.now()-r.used>86400000)rooms.delete(code)},60000).unref()
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>console.log('Hammer XI ready'))
