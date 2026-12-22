const test=require('node:test'), a=require('node:assert/strict')
const {create}=require('../js/engine')
function mock(config={},product={},events=[]){
 return create({config:{startCash:100,startSatisfaction:50,startEthics:80,rentPerDay:0,wagePerDay:0,
 loanAmount:50,loanInterestRate:.1,targetProfitPerDay:4,eventChance:1,...config},
 products:[{id:'x',refPrice:10,cost:6,shelfLifeDays:2,startStock:2,baseDemand:1,elasticity:2,...product}],events})
}
test('cash vs profit, FEFO, expiry and scoring',()=>{
 const g=mock(),s=g.start({days:3})
 a.equal(g.score(s).profit,0)
 g.settle(s);g.next(s)
 g.order(s,{x:{n:3,price:10}})
 a.equal(s.cash,92);a.equal(g.score(s).profit,4)
 a.equal(g.settle(s).expired,0)
 a.deepEqual(s.lots.x,[{n:3,end:3}])
 g.next(s)
 a.equal(g.settle(s).expired,12)
 a.deepEqual(g.score(s),{profit:0,business:0,service:140,ethics:200,total:340})
 s.cash+=100;s.ethics=s.satisfaction=100
 a.equal(g.score(s).total,1250)
})
test('loan, interest, closure, score penalty',()=>{
 const g=mock({rentPerDay:120}),s=g.start({days:7})
 a.equal(g.settle(s).interest,5);a.equal(s.cash,40);a.equal(s.debt,55)
 a.equal(g.score(s).profit,-121)
 g.next(s);g.settle(s);g.next(s)
 a.ok(s.closed);a.equal(s.phase,'end')
 s.cash=1000;a.equal(g.score(s).business,0)
})
test('order validation and timed event',()=>{
 const g=mock({},{startStock:10,shelfLifeDays:6},[{minDay:1,weight:1,choices:[{effects:{demand:{all:2},durationDays:2,stockLoss:{x:.2}}},{effects:{}}]}])
 const s=g.start({days:3})
 for(const [n,price] of [[-1,5],[100,10],[1,21],[1,4]]) a.throws(()=>g.order(s,{x:{n,price}}))
 a.equal(g.settle(s,0).loss,12);g.next(s)
 a.equal(g.settle(s,1).rows[0].sold,2);g.next(s)
 a.equal(g.settle(s,1).rows[0].sold,1)
})
if(require('node:fs').existsSync(__dirname+'/../data/content.js')){
 const data=require('../data/content'),g=create(data)
 function play(days,room,strategy){
  let s=g.start({days,room})
  while(s.phase!=='end'){
   let budget=s.cash,items={}
   for(const p of data.products){
    const n=strategy==='empty'?0:Math.max(0,Math.min(Math.floor(budget/p.cost),Math.ceil(p.baseDemand*1.65)-g.qty(s,p.id)))
    items[p.id]={n,price:p.refPrice*(strategy==='high'?2:1)}
    budget-=n*p.cost
   }
   g.order(s,items);g.settle(s,0);g.next(s)
   s=JSON.parse(JSON.stringify(s))
  }
  a.ok(Math.abs(g.score(s).profit-s.history.reduce((v,r)=>v+r.net,0))<.01)
  return s
 }
 for(const days of [7,14,30]) test('seed and strategies '+days,()=>{
  const s=play(days,'RX','normal')
  a.deepEqual(s,play(days,'RX','normal'))
  a.notDeepEqual(s.history,play(days,'AB','normal').history)
  const results=['normal','high','empty'].map(k=>{
   const runs=Array.from({length:30},(_,i)=>g.score(play(days,'room'+i,k)))
   const mean=f=>Math.round(runs.reduce((v,x)=>v+x[f],0)/runs.length)
   return [mean('profit'),mean('total')]
  })
  console.log(days,results)
  a.ok(results[0][0]>0&&results.slice(1).every(x=>results[0][1]>x[1]+100))
 })
}
test('initial shelf life is separate and capped, new lots use full life',()=>{
 for(const [initial,end] of [[1,1],[undefined,4],[6,4]]){
  const g=mock({},{startShelfLifeDays:initial,shelfLifeDays:4}),s=g.start({days:3})
  g.order(s,{x:{n:2,price:10}})
  a.deepEqual(s.lots.x.map(l=>l.end),[end,4])
  a.equal(g.settle(s).expired,end===1?6:0)
  a.equal(s.lots.x.at(-1).n,2)
 }
})
test('seeded lessons rotate by occurrence, stable after reload',()=>{
 const g=create({config:{startCash:1},products:[],lessons:[1,2].map(id=>({id,trigger:'expired'}))})
 function run(){
  const s=g.start({room:'RX',days:7})
  return ['expired','other','expired','expired'].map(trigger=>{
   s.history.push({trigger})
   const id=g.lessonFor(s)?.id
   a.equal(g.lessonFor(JSON.parse(JSON.stringify(s)))?.id,id)
   return id
  })
 }
 const ids=run()
 a.deepEqual(ids,run());a.notEqual(ids[0],ids[2]);a.equal(ids[0],ids[3])
})
