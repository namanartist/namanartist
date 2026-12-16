import WebSocket from 'ws'
import assert from 'node:assert/strict'
const connect=async(key=crypto.randomUUID())=>{
 const s=new WebSocket('ws://127.0.0.1:18202/live')
 let data=[]
 s.on('message',m=>data.push(JSON.parse(m)))
 await new Promise((ok,no)=>{s.once('open',ok);s.once('error',no)})
 return {key,s,send:(action,o={})=>s.send(JSON.stringify({key,action,t:0,name:'Tester',i:0,revision:0,...o})),read:async(fn)=>{for(let i=0;i<300;i++){const ix=data.findIndex(fn);if(ix>=0)return data.splice(ix,1)[0];await new Promise(ok=>setTimeout(ok,5))}throw Error('Timeout')}}
}
let a=await connect(),b=await connect(),c=await connect()
a.send('create')
const {code}=await a.read(d=>d.code)
b.send('join',{code,t:1});c.send('join',{code})
await a.read(d=>d.state?.members.length===3)
b.send('start');assert.ok((await b.read(d=>d.error)).error)
a.send('start');await b.read(d=>d.state?.ends)
b.send('bid',{amount:200});await a.read(d=>d.state?.bids[0]===1)
c.send('bid',{amount:225});await a.read(d=>d.state?.bids[0]===0)
a.send('bid',{amount:250});await a.read(d=>d.error)
a.s.close();a=await connect(a.key);a.send('resume',{code});assert.equal((await a.read(d=>d.id!==undefined)).id,0)
assert.deepEqual((await a.read(d=>d.state)).state.bids,[0,1])
console.log('Passed: room join, host restriction, bidding, teammate sync, reconnect')
process.exit()
