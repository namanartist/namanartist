import players from './players.json'
export {players}
export const teams=['Mumbai','Chennai','Bengaluru','Kolkata','Hyderabad','Delhi','Rajasthan','Punjab','Gujarat','Lucknow']
export const colors=['#459fff','#ffce38','#ff535b','#b992ff','#ff8a36','#5582ff','#fa75c4','#eb485e','#55d7ca','#83cfff']
export const base=(i:number)=>i<24?200:i%3===0?100:50
export const money=(n:number)=>'₹'+(n/100).toFixed(2)+' Cr'
export function fresh(){
return {order:players.map((_,i)=>i),custom:[] as [string,string,number][],removed:[] as number[],kept:[] as number[][],revision:0,i:0,ends:0,bot:0,done:false, bids:[] as number[],sales:[] as number[][],purse:teams.map(()=>12000),members:[] as {name:string,t:number}[],keys:[] as string[]}
}
export type Game=ReturnType<typeof fresh>
export const price=(g:Game)=>cost(g,g.order[g.i])+Math.max(0,g.bids.length-1)*25
export const next=(g:Game)=>cost(g,g.order[g.i])+g.bids.length*25
export const count=(g:Game,t:number)=>g.sales.filter(s=>s[0]===t&&!s[2]).length+g.kept.filter(s=>s[1]===t).length
export function bid(g:Game,t:number,now:number){
 if(g.i>=g.order.length||g.done||g.bids[0]===t||next(g)>g.purse[t]||count(g,t)>=11||g.ends&&now>=g.ends)return false
 g.bids.unshift(t);g.ends=now+12000;g.bot=now+2000+Math.random()*1800;return true
}
export function tick(g:Game,now:number,solo=false){
 if(!g.ends||g.done)return
 if(solo&&g.bot&&now>=g.bot&&g.bot<g.ends){
 const options=teams.map((_,i)=>i).filter(i=>i!==0&&i!==g.bids[0]&&g.purse[i]>=next(g)&&count(g,i)<11)
 if(options.length&&(g.bids.length<2||g.bids.length<7&&Math.random()<.67))bid(g,options[Math.floor(Math.random()*options.length)],g.bot)
 else g.bot=0
 }
 if(now>=g.ends){
 const t=g.bids[0]??-1,v=t<0?0:price(g)
 if(t>=0)g.purse[t]-=v
 g.sales.push([t,v]);g.i++;g.bids=[];g.ends=g.bot=0
 g.done=g.i>=g.order.length||g.purse.every((p,i)=>p<1||count(g,i)>=11)
 }
}
export function info(g:Game,id:number){
 const c=g.custom[id-players.length]
 return players[id]??[c?.[0]||'Empty pool',c?.[1]||'','']
}
export function cost(g:Game,id:number){return g.custom[id-players.length]?.[2]??base(id)}
export type Edit={kind:string,pid:number,team:number,value:number,player:string,country:string}
export function edit(g:Game,e:Edit){
 if(g.done||g.ends)return 'Make changes between lots while the auction is open.'
 const {kind,pid,team,value}=e
 const available=g.order.indexOf(pid,g.i),removed=g.removed.indexOf(pid),kept=g.kept.findIndex(k=>k[0]===pid)
 const validPrice=Number.isInteger(value)&&value>=1&&value<=12000
 if(kind==='add'){
 const clean=(x:string)=>typeof x==='string'?x.trim().replace(/\s+/g,' '):''
 const n=clean(e.player),c=clean(e.country)
 if(!n||!c||n.length>32||c.length>24||!validPrice)return 'Enter a name, country and price from ₹0.01 to ₹120 Cr.'
 if(g.custom.length>=200)return 'This room already has 200 custom players.'
 if([...players,...g.custom].some(p=>p[0].toLowerCase()===n.toLowerCase()))return 'Player already exists. Check the Removed tab too.'
 g.order.splice(g.i,0,players.length+g.custom.length);g.custom.push([n,c,value])
 }else if(kind==='release'&&kept>=0){
 const [,t,v]=g.kept.splice(kept,1)[0];g.purse[t]+=v;g.removed.unshift(pid)
 }else if(kind==='restore'&&removed>=0){
 g.removed.splice(removed,1);g.order.splice(g.i,0,pid)
 }else if(kind==='remove'&&available>=0){
 g.order.splice(available,1);g.removed.unshift(pid)
 }else if(kind==='retain'&&(available>=0||removed>=0)){
 if(!Number.isInteger(team)||team<0||team>=teams.length||count(g,team)>=11)return 'Choose a team with a free squad slot.'
 if(!validPrice||value>g.purse[team])return 'Enter a positive price within the team purse.'
 if(removed>=0)g.removed.splice(removed,1)
 else g.order.splice(available,1)
 g.purse[team]-=value;g.kept.unshift([pid,team,value])
 }else return 'This player is no longer available for that action.'
 g.revision++
 return ''
}
