(function(){
'use strict'
function random(key){
  let x=2166136261
  for(const c of key) x=Math.imul(x^c.codePointAt(0),16777619)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return ((x^(x>>>16))>>>0)/4294967296
}
const clamp=x=>Math.min(100,Math.max(0,x))
function create({products:P,config:C,events,lessons=[]}){
  const qty=(s,id)=>s.lots[id].reduce((a,b)=>a+b.n,0)
  const factor=(map,id)=>(map?.all??1)*(map?.[id]??1)
  const unitCost=(s,p)=>Math.round(p.cost*factor(s.cond?.cost,p.id)*100)/100
  const worth=(lots,p)=>lots.reduce((sum,l)=>sum+l.n*(l.cost??p.cost),0)
  const value=s=>P.reduce((a,p)=>a+worth(s.lots[p.id],p),0)
  const roll=(s,key)=>random(JSON.stringify([s.room,s.days,s.day,key]))
  function start({days,room='',name='',mode='เดี่ยว'}){
    if(!Number.isInteger(days)||days<3||days>60) throw Error('จำนวนวันไม่ถูกต้อง')
    const s={days,room,name,mode,day:1,cash:C.startCash,satisfaction:C.startSatisfaction,
      ethics:C.startEthics,debt:0,closed:false,phase:'morning',prices:{},lots:{},mods:[],history:[],spent:0}
    for(const p of P){
      s.prices[p.id]=p.refPrice
      s.lots[p.id]=p.startStock?[{n:p.startStock,end:Math.min(p.startShelfLifeDays??p.shelfLifeDays,p.shelfLifeDays)}]:[]
    }
    s.capital=s.cash+value(s)
    return s
  }
  function order(s,items){
    if(s.phase!=='morning') throw Error('สั่งได้เฉพาะตอนเช้า')
    let total=0
    for(const p of P){
      const {n,price}=items[p.id]
      if(!Number.isSafeInteger(n)||n<0||!Number.isFinite(price)||price<p.refPrice/2||price>2*p.refPrice)
        throw Error('ตรวจจำนวนและราคาขายอีกครั้ง')
      total+=n*unitCost(s,p)
    }
    if(total>s.cash+1e-8&&total>0) throw Error('เงินสดไม่พอ ลดจำนวนที่สั่งลง')
    for(const p of P){
      const {n,price}=items[p.id]
      s.prices[p.id]=price
      if(n) s.lots[p.id].push({n,end:s.day+p.shelfLifeDays-1,...(unitCost(s,p)!==p.cost?{cost:unitCost(s,p)}:{})})
    }
    s.cash-=total
    s.spent+=total
  }
  function event(s){
    if(s.cond?.event&&s.cond.event!=='random')return events.find(e=>e.id===s.cond.event)
    if(roll(s,'chance')>=C.eventChance) return
    const pool=events.filter(e=>e.minDay<=s.day)
    let r=roll(s,'event')*pool.reduce((a,e)=>a+e.weight,0)
    return pool.find(e=>(r-=e.weight)<0)
  }
  function take(s,id,n){
    const lots=s.lots[id]
    while(n>0&&lots.length){
      const used=Math.min(n,lots[0].n)
      lots[0].n-=used
      n-=used
      if(!lots[0].n) lots.shift()
    }
  }
  function settle(s,index){
    if(!['morning','event'].includes(s.phase)) throw Error('ปิดบัญชีวันนี้แล้ว')
    const e=event(s), choice=e&&index===-1?{effects:{demand:{all:.9},satisfaction:-3},feedback:'ร้านตัดสินใจไม่ทัน'}:e?.choices[index]
    if(e&&!choice) throw Error('เลือกคำตอบก่อน')
    const f=choice?.effects||{}
    s.cash+=f.cash||0
    s.satisfaction=clamp(s.satisfaction+(f.satisfaction||0))
    s.ethics=clamp(s.ethics+(f.ethics||0))
    if(f.demand) s.mods.push({end:s.day+(f.durationDays||1)-1,d:f.demand})
    s.mods=s.mods.filter(m=>m.end>=s.day)
    const r={sales:0,cost:0,expired:0,loss:0,missing:0,fixed:C.rentPerDay*(s.cond?.rentMult??1)+C.wagePerDay*(s.cond?.wageMult??1),
      adjustment:f.cash||0,interest:0,loan:0,spent:s.spent,rows:[],feedback:choice?.feedback,lesson:choice?.lesson}
    let premium=0,total=0
    for(const p of P){
      const id=p.id,ratio=s.prices[id]/p.refPrice
      const lost=Math.round(qty(s,id)*(f.stockLoss?.[id]||0))
      const initial=worth(s.lots[id],p)
      take(s,id,lost)
      const afterLoss=worth(s.lots[id],p)
      const mult=factor(s.cond?.demand,id)*s.mods.reduce((a,{d})=>a*(d.all??1)*(d[id]??1),1)
      const demand=Math.round(p.baseDemand*ratio**(-p.elasticity)*(.6+s.satisfaction/125)*mult*(.85+.3*roll(s,'market/'+id)))
      const sold=Math.min(demand,qty(s,id))
      take(s,id,sold)
      const before=qty(s,id),afterSale=worth(s.lots[id],p)
      s.lots[id]=s.lots[id].filter(l=>l.end>s.day)
      const expired=before-qty(s,id)
      r.rows.push({id,demand,sold,expired,lost})
      r.expired+=afterSale-worth(s.lots[id],p)
      r.loss+=initial-afterLoss
      r.sales+=sold*s.prices[id]
      r.cost+=afterLoss-afterSale
      r.missing+=demand-sold
      total+=demand
      premium+=Math.max(0,ratio-1)/P.length
    }
    s.satisfaction=clamp(s.satisfaction+(r.missing? -1-12*r.missing/total:2)-20*premium)
    s.cash+=r.sales-r.fixed
    if(s.cash<0){
      if(s.debt) s.closed=true
      else{
        r.loan=C.loanAmount
        r.interest=r.loan*C.loanInterestRate
        s.cash+=r.loan
        s.debt=r.loan+r.interest
      }
    }
    r.gross=r.sales-r.cost
    r.net=r.gross-r.fixed-r.expired-r.loss+r.adjustment-r.interest
    r.cash=s.cash
    const high=P.some(p=>s.prices[p.id]>p.refPrice)
    const trigger=r.expired?'expired':r.missing?'stockout':high?'overpriced':s.cash<r.fixed?'lowCash':
     P.some(p=>s.prices[p.id]<p.cost)?'underpriced':P.some(p=>qty(s,p.id)>p.baseDemand*p.shelfLifeDays)?'overstock':
     r.net<0?'lossDay':r.spent>r.cost?'cashVsProfit':'goodDay'
    r.trigger=trigger
    s.history.push(r)
    s.phase='evening'
    return r
  }
  function next(s){
    if(s.phase!=='evening') throw Error('ยังไม่ปิดบัญชี')
    if(s.closed||s.day===s.days) s.phase='end'
    else {s.day++;s.spent=0;s.phase='morning'}
  }
  function score(s){
    const profit=s.cash+value(s)-s.debt-s.capital
    const business=s.closed?0:500*Math.max(0,Math.min(1.5,profit/s.days/C.targetProfitPerDay))
    const service=s.satisfaction*2.5,ethics=s.ethics*2.5
    return {profit,business,service,ethics,total:Math.round(business+service+ethics)}
  }
  function lessonFor(s){
    const trigger=s.history.at(-1)?.trigger
    const pool=lessons.filter(l=>l.trigger===trigger)
    if(!pool.length)return
    const count=s.history.filter(r=>r.trigger===trigger).length
    const start=Math.floor(random(JSON.stringify([s.room,s.days,trigger]))*pool.length)
    return pool[(start+count-1)%pool.length]
  }
  return {unitCost,lessonFor,start,order,event,settle,next,score,qty,value,roll}
}
if(typeof window!=='undefined') window.RX_ENGINE={create}
if(typeof module!=='undefined') module.exports={create}
})()
