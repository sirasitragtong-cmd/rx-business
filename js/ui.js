(function(){
'use strict'
const main=document.querySelector('main'),D=window.RX_CONTENT,A=window.RX_ART
if(!D){main.textContent='ยังเปิดร้านไม่ได้ เพราะไม่พบข้อมูลสินค้าและเหตุการณ์ใน data/content.js เมื่อมีไฟล์แล้วให้รีเฟรชหน้านี้';return}
const G=RX_ENGINE.create(D),P=D.products,C=D.config,key='rx.game.1'
let s,warning
const fmt=n=>n.toLocaleString('th-TH',{maximumFractionDigits:2})
function el(parent,tag,text,cls){
 const node=document.createElement(tag)
 if(text!=null)node.textContent=text
 if(cls)node.className=cls
 parent.append(node)
 return node
}
const div=(p,cls,t)=>el(p,'div',t,cls)
function button(p,t,fn,cls){
 const b=el(p,'button',t,cls)
 b.type='button';b.onclick=fn
 return b
}
function input(p,t,type,value,props={}){
 const l=el(p,'label',t)
 const i=el(l,'input')
 return Object.assign(i,{type,value,...props})
}
function select(p,t,values){
 const i=el(el(p,'label',t),'select')
 for(const v of values)i.add(new Option(v,v))
 return i
}
function icon(p,name){
 if(!A)return
 const c=el(p,'canvas'),{w,h}=A.size(name)
 c.width=w*2;c.height=h*2
 A.draw(c.getContext('2d'),name,0,0,2,0)
}
function scene(p){
 if(!A){div(p,'note','✚ ร้านยาเปิดบริการ');return ()=>{}}
 const c=el(p,'canvas',null,'scene')
 c.width=160;c.height=90
 const ctx=c.getContext('2d')
 function draw(step){
  const put=(n,x,y)=>A.draw(ctx,n,x,y,1,step%2)
  put('shop_bg',0,0);put('shelf',118,16)
  put('pharmacist',75,29);put('counter',55,43)
  D.customers.slice(0,3).forEach((v,i)=>{
   const t=step-5*i
   if(t<0)return
   const x=21+Math.min(60-19*i,Math.max(0,t-5)*3)
   put(v.sprite,x,38+Math.min(27,Math.round(t*5.4)))
  })
 }
 draw(p.classList.contains('sign')?26:0);return draw
}
function clear(){
 main.replaceChildren();main.focus();window.scrollTo(0,0)
 warning=div(main,'warn');warning.role='alert'
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(s))}
 catch{warning.textContent='บันทึกไม่ได้ หากรีเฟรชจะเสียความคืบหน้า'}
}
window.RX_LEADERBOARD=window.RX_LEADERBOARD||{
 async top(days,limit){
  return JSON.parse(localStorage.getItem('rx.rank.'+days)||'[]').slice(0,limit)
 },
 async submit(entry){
  const list=await this.top(entry.days,100)
  const sorted=[entry,...list.filter(v=>v.id!==entry.id)].sort((a,b)=>b.total-a.total)
  localStorage.setItem('rx.rank.'+entry.days,JSON.stringify(sorted.slice(0,100)))
 }
}
let audio,sound=false
function tone(notes){
 if(!sound||!audio)return
 notes.forEach((hz,i)=>{
  const start=audio.currentTime+i*.095
  const osc=audio.createOscillator(),vol=audio.createGain()
  osc.type='square';osc.frequency.value=hz
  vol.gain.setValueAtTime(.028,start)
  vol.gain.exponentialRampToValueAtTime(.0001,start+.085)
  osc.connect(vol);vol.connect(audio.destination)
  osc.start(start);osc.stop(start+.09)
 })
}
function soundButton(parent){
 const b=button(parent,'',async()=>{
  if(sound){sound=false;sync();return}
  try{
   audio ||= new AudioContext()
   await audio.resume()
   sound=true;sync();tone([523,784])
  }catch{warning.textContent='เบราว์เซอร์นี้เปิดเสียงไม่ได้'}
 },'alt')
 function sync(){b.textContent=sound?'ปิดเสียง':'เปิดเสียง'}
 sync()
}
function home(){
 clear()
 const start=div(main,'start'),sign=div(start,'sign')
 el(sign,'h1','Rx Business')
 el(sign,'p','เกมบริหารร้านยา')
 scene(sign)
 const f=el(start,'form',null,'box register')
 el(f,'h2','เปิดร้านของคุณ')
 let old
 try{old=JSON.parse(localStorage.getItem(key))}catch{warning.textContent='อ่านเซฟไม่ได้'}
 if(old?.phase)button(f,'เล่นต่อ • '+old.name+' • วัน '+old.day+'/'+old.days,()=>{s=old;render()},'alt')
 const name=input(f,'ชื่อเล่นหรือชื่อทีม','text','',{maxLength:20,required:true,placeholder:'1–20 ตัวอักษร',pattern:'.*\\S.*'})
 const mode=select(f,'รูปแบบ',['เดี่ยว','ทีม (เล่นจอเดียวกัน)'])
 const days=select(f,'ระยะเวลา',['7 วัน','14 วัน','30 วัน','กำหนดเอง'])
 const custom=input(f,'จำนวนวัน (3–60)','number',10,{min:3,max:60,required:true})
 days.onchange=()=>custom.disabled=custom.parentNode.hidden=days.selectedIndex!==3
 days.onchange()
 const room=input(f,'รหัสห้อง (เว้นว่างเพื่อสุ่ม)','text','',{placeholder:'ใช้รหัสและจำนวนวันเดียวกันเพื่อแข่งกัน',maxLength:40})
 el(f,'button','เริ่มเกม ▶')
 if(old)el(f,'small','เริ่มเกมใหม่จะแทนที่เซฟเดิม')
 f.onsubmit=e=>{
  e.preventDefault()
  if(old?.phase&&old.phase!=='end'&&!confirm('เริ่มเกมใหม่และแทนที่เซฟเดิมหรือไม่? ความคืบหน้าเดิมจะหายไป'))return
  const id=Date.now().toString(36)+'-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
  s=G.start({name:name.value.trim(),mode:mode.value,days:parseInt(days.value)||+custom.value,room:room.value.trim()||id.slice(-6)})
  s.id=id;render()
 }
}
function render(){
 clear();save()
 const bar=div(main,'bar')
 for(const [id,v] of [['day','วัน '+s.day+'/'+s.days],['cash','฿'+fmt(s.cash)],['heart','พอใจ '+Math.round(s.satisfaction)],['ethics','จริยธรรม '+Math.round(s.ethics)]]){
  const cell=div(bar);icon(cell,'ic_'+id);el(cell,'span',' '+v)
 }
 const head=div(main,'row')
 el(head,'small',s.mode+' • '+s.name+' • ห้อง '+s.room+(s.debt?' • หนี้ ฿'+fmt(s.debt):''))
 const actions=div(head,'actions')
 soundButton(actions)
 button(actions,'หน้าแรก',home,'alt')
 ;({morning,event:showEvent,evening,end})[s.phase]()
}
function morning(){
 const f=el(main,'form'),box=div(f,'box inventory')
 const fixed=C.rentPerDay+C.wagePerDay
 el(box,'h2','เช้า • เตรียมสินค้า')
 if(s.day===1&&!s.skip){
  const tip=div(box,'note','แตะชื่อเพื่อตั้งราคาและดูล็อต ร้านขายล็อตที่หมดอายุก่อน แล้วทิ้งของหมดอายุช่วงเย็น')
  button(tip,'ข้ามคำแนะนำ',()=>{s.skip=true;tip.remove();save()},'alt')
 }
 const fields={}
 const tools=div(box,'stockTools')
 el(tools,'small','กันค่าเช่าและค่าแรง ฿'+fmt(fixed)+'/วัน')
 button(tools,'เติมให้พอขาย 1 วัน',()=>{
  let budget=Math.max(0,s.cash-fixed),count=0,short=false
  for(const p of P){
   const target=Math.max(0,Math.ceil(p.baseDemand)-G.qty(s,p.id))
   const amount=Math.min(target,Math.floor(budget/p.cost))
   fields[p.id].n.value=amount
   budget-=amount*p.cost
   short ||= amount<target
   count+=amount
  }
  update()
  status.textContent=short?'งบจำกัด เติมได้บางส่วน ตรวจจำนวนก่อนรับของ':count?'กรอกให้แล้ว แก้จำนวนได้ก่อนรับของ':'ของพอขายตามยอดปกติแล้ว'
 },'alt')
 const status=div(box,'status');status.role='status'
 const list=div(box,'stockList')
 for(const p of P){
  const id=p.id,row=div(list,'stock'),qty=G.qty(s,id)
  const d=el(row,'details'),summary=el(d,'summary')
  icon(summary,p.sprite)
  const name=div(summary)
  el(name,'b',p.name)
  el(name,'span',' × '+qty,'qty')
  const controls=div(row,'stepper')
  function adjust(amount){
   n.value=Math.max(0,Math.floor(+n.value)+amount)
   update()
  }
  button(controls,'−',()=>adjust(-1)).setAttribute('aria-label','ลด '+p.name)
  const n=el(controls,'input')
  Object.assign(n,{type:'number',min:0,required:true,value:s.cart?.[id]?.n??0,inputMode:'numeric'})
  n.setAttribute('aria-label',p.name+' สั่งเพิ่ม')
  button(controls,'+',()=>adjust(1)).setAttribute('aria-label','เพิ่ม '+p.name)
  const prev=s.history.at(-1)?.rows.find(v=>v.id===id)
  const hints=div(row,'hints')
  el(hints,'small',prev?'เมื่อวานขาย '+prev.sold+' / ต้องการ '+prev.demand:'ปกติขายราว '+fmt(p.baseDemand)+' '+p.unit+'/วัน')
  if(qty<p.baseDemand)el(hints,'small',qty?'ใกล้หมด':'หมด','warn')
  const soon=s.lots[id].filter(l=>l.end-s.day<=2)
  if(soon.length)el(hints,'small','หมดอายุวัน '+[...new Set(soon.map(l=>l.end))].join(', '),'warn')
  const price=input(d,'ราคาขาย (฿)','number',s.cart?.[id]?.price??s.prices[id],{required:true,min:p.refPrice/2,max:p.refPrice*2,step:.01})
  price.setAttribute('aria-label',p.name+' ราคาขาย')
  price.oninvalid=()=>{d.open=true}
  div(d,'','ทุน '+p.cost+' • ราคากลาง '+p.refPrice+' • ตั้งได้ '+price.min+' ถึง '+price.max+' บาท')
  div(d,'','หมดอายุ '+(s.lots[id].map(l=>'วัน '+l.end+' ('+l.n+' '+p.unit+')').join(', ')||'ไม่มีสินค้า')+' • ล็อตใหม่ '+p.shelfLifeDays+' วัน')
  if(p.tip)el(d,'small',p.tip)
  fields[id]={n,price}
 }
 const dock=div(f,'dock'),amount=div(dock),buttons=div(dock)
 const buy=button(buttons,'รับของ',()=>{if(f.reportValidity())commit(false)},'alt')
 const go=el(buttons,'button','เปิดร้าน ▶')
 function update(){
  status.textContent='';s.cart={};let total=0
  for(const p of P){
   const {n,price}=fields[p.id]
   s.cart[p.id]={n:+n.value,price:+price.value}
   total+=n.value*p.cost
  }
  amount.textContent='สั่ง ฿'+fmt(total)+' • เหลือ ฿'+fmt(s.cash-total)+(total>s.cash?' เงินไม่พอ':'')
  amount.className=total>s.cash?'warn':''
  go.disabled=total>s.cash;buy.disabled=!total||go.disabled
  save()
 }
 f.oninput=update;update()
 function commit(open){
  try{G.order(s,s.cart)}catch(e){amount.textContent=e.message;return}
  delete s.cart
  if(!open)return render()
  if(G.event(s)){tone([392,523,392]);s.phase='event';render()}else walk()
 }
 f.onsubmit=e=>{e.preventDefault();commit(true)}
}
function showEvent(){
 const e=G.event(s),box=div(main,'box narrow')
 icon(box,e.sprite);el(box,'h2','กลางวัน • '+e.title);el(box,'p',e.text)
 e.choices.forEach((c,i)=>button(box,c.label,()=>walk(i),'choice'))
}
function walk(i){
 const report=G.settle(s,i);clear();save()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  tone(report.sales?[784,1047,523,659,784]:[523,659,784]);return render()
 }
 if(report.sales)tone([784,1047])
 function closeDay(){
  tone([523,659,784])
  render()
 }

 const box=div(main,'box narrow')
 el(box,'h2','ลูกค้าเข้าร้านแล้ว')
 const draw=scene(box)
 let step=0
 const timer=setInterval(()=>{draw(++step);if(step>=26)finish()},78)
 function finish(){clearInterval(timer);closeDay()}
 button(box,'ข้าม',finish)
}
function line(p,k,v){
 const row=div(p,'line')
 el(row,'span',k);el(row,'b',typeof v==='number'?fmt(v):v,v<0?'warn':'')
}
function evening(){
 const r=s.history.at(-1)
 const grid=div(main,'grid'),box=div(grid,'box'),tips=div(grid,'box')
 el(box,'h2','เย็น • บัญชีวันนี้ (บาท)')
 for(const [k,v] of [['ยอดขาย',r.sales],['ต้นทุนขาย',-r.cost],['กำไรขั้นต้น',r.gross],['ค่าเช่าและค่าแรง',-r.fixed],['ของหมดอายุ',-r.expired],['สินค้าสูญเสีย',-r.loss],['ผลจากเหตุการณ์',r.adjustment],['ดอกเบี้ย',-r.interest],['กำไรสุทธิ',r.net]])line(box,k,v)
 div(box,'note','จ่ายค่าสินค้า ฿'+fmt(r.spent)+' • เงินสดปลายวัน ฿'+fmt(s.cash))
 if(r.loan)div(box,'warn','กู้ฉุกเฉิน ฿'+fmt(r.loan)+' รวมดอกเบี้ยเป็นหนี้ ฿'+fmt(s.debt)+' ถ้าเงินติดลบอีกต้องปิดร้าน')
 if(s.closed)div(box,'warn','เงินติดลบครั้งที่สอง ร้านต้องปิดกิจการ')
 el(tips,'h2','ของขาด '+r.missing+' หน่วย')
 const high=P.some(p=>s.prices[p.id]>p.refPrice)
 const customer=D.customers[(s.day-1)%D.customers.length]
 const quotes=customer[r.missing?'outOfStock':high?'priceComplaint':'happy']
 icon(tips,customer.sprite);el(tips,'span',' “'+quotes[s.day%quotes.length]+'”')
 if(r.feedback)div(tips,'note',r.feedback+' '+r.lesson)
 const lesson=G.lessonFor(s)
 if(lesson)div(tips,'note',lesson.title+' • '+lesson.text)
 el(tips,'small','ขายได้ / ต้องการ / หมดอายุ (หน่วย)')
 r.rows.forEach((v,i)=>line(tips,P[i].name,[v.sold,v.demand,v.expired].join(' / ')))
 button(main,s.closed||s.day===s.days?'สรุปผลเกม':'เช้าวันถัดไป ▶',()=>{G.next(s);render()})
}
async function end(){
 const result=G.score(s),ending=D.endings.find(v=>v.minScore<=result.total)
 const grid=div(main,'grid'),box=div(grid,'box'),rank=div(grid,'box')
 icon(box,'ic_trophy');el(box,'h2',s.closed?'ปิดกิจการก่อนกำหนด':ending.title)
 div(box,'score',fmt(result.total)+' / 1,250')
 line(box,'กำไร / 750',Math.round(result.business))
 line(box,'ความพอใจ / 250',Math.round(result.service))
 line(box,'จริยธรรม / 250',Math.round(result.ethics))
 div(box,'note','กำไรรวม ฿'+fmt(result.profit)+' • เฉลี่ย ฿'+fmt(result.profit/s.days)+'/วัน')
 el(box,'small','เงินสด ฿'+fmt(s.cash)+' + สต็อก ฿'+fmt(G.value(s))+' − หนี้ ฿'+fmt(s.debt)+' − ทุนรวมสินค้าเริ่มต้น ฿'+fmt(s.capital))
 el(box,'p',ending.text)
 const good=s.history.filter(r=>!r.missing).length
 el(box,'p','จุดเด่น • '+(good?'มีสินค้าครบตามความต้องการ '+good+' วัน':!s.history.some(r=>r.expired)?'ไม่มีของหมดอายุ':'ทำยอดขายได้สูงสุด ฿'+fmt(Math.max(...s.history.map(r=>r.sales)))))
 el(box,'p','ลองปรับ • '+(s.closed?'สำรองเงินค่าใช้จ่ายก่อนสั่งของ':s.ethics<70?'ดูผลต่อจริยธรรมก่อนเลือกวิธีแก้ปัญหา':good<s.day?'เติมสินค้าที่ขาดบ่อยตามยอดต้องการ':'เทียบกำไรต่อชิ้นก่อนปรับราคา'))
 el(rank,'h2','เงินสดรายวัน (บาท)')
 const vals=[C.startCash,...s.history.map(r=>r.cash)],lo=Math.min(0,...vals),hi=Math.max(...vals)
 const c=el(rank,'canvas');c.width=420;c.height=144
 const ctx=c.getContext('2d'),y=n=>134-124*(n-lo)/(hi-lo)
 ctx.fillStyle='#daf5e9';ctx.fillRect(0,0,420,144)
 ctx.fillStyle='#252e46';ctx.fillRect(0,y(0),420,2)
 ctx.strokeStyle='#17665a';ctx.lineWidth=3
 vals.forEach((v,i)=>ctx.lineTo(6+408*i/(vals.length-1),y(v)))
 ctx.stroke()
 const endpoints=div(rank,'row')
 el(endpoints,'small','เริ่ม ฿'+fmt(vals[0]))
 el(endpoints,'small','จบ ฿'+fmt(vals.at(-1)))
 const details=el(rank,'details')
 el(details,'summary','วัน 0 ถึง '+s.day+' • ดูตัวเลขรายวัน')
 vals.forEach((v,i)=>line(details,'วัน '+i,v))
 el(rank,'h2','อันดับในเครื่องนี้ • '+s.days+' วัน')
 button(main,'เล่นใหม่',home)
 try{
  await RX_LEADERBOARD.submit({id:s.id,name:s.name,days:s.days,total:result.total})
  const list=await RX_LEADERBOARD.top(s.days,10)
  list.forEach((v,i)=>line(rank,(i+1)+'. '+v.name,v.total))
 }catch{div(rank,'warn','บันทึกหรืออ่านอันดับไม่ได้')}
}
home()
})()
