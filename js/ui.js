(function(){
'use strict'
const main=document.querySelector('main'),D=window.RX_CONTENT,A=window.RX_ART
if(!D){main.textContent='ยังเปิดร้านไม่ได้ เพราะไม่พบข้อมูลสินค้าและเหตุการณ์ใน data/content.js เมื่อมีไฟล์แล้วให้รีเฟรชหน้านี้';return}
const U=window.RX_UI,{fmt,baht,el,btn,icon,note,line}=U
const G=RX_ENGINE.create(D),P=D.products,C=D.config,key='rx.game.1',learned='rx.tutorial.done'
let s,warning,coach
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function scene(p){
 if(!A)return ()=>{}
 const c=el(p,'canvas',null,'scene')
 c.width=160;c.height=90;c.setAttribute('role','img');c.setAttribute('aria-label','ร้านยาและลูกค้า')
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
 warning=el(main,'div',null,'error');warning.role='alert'
}
function save(){
 if(s.tutorial)return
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
function home(){
 coach?.stop();coach=null;clear()
 const page=el(main,'div',null,'home'),sign=el(page,'div',null,'sign'),ways=el(page,'nav',null,'ways')
 el(sign,'h1','Rx Business')
 el(sign,'p','คุณเป็นเจ้าของร้านยา สั่งของ ตั้งราคา และรับมือเรื่องที่เกิดขึ้นในแต่ละวัน ให้ร้านมีกำไรและลูกค้าไว้ใจ')
 scene(sign)
 ways.setAttribute('aria-label','เลือกวิธีเล่น')
 const old=read(key),going=old?.phase&&old.phase!=='end',fresh=!localStorage.getItem(learned)&&!old?.phase
 function way(pic,title,text,fn,go){
  const b=btn(ways,null,fn,'way'+(go?' go':''))
  icon(b,pic)
  const t=el(b,'span');el(t,'b',title);el(t,'small',text)
  return b
 }
 if(going)way('ic_day','เล่นต่อ','ร้าน '+old.name+' วันที่ '+old.day+' จาก '+old.days,()=>{s=old;render()},true)
 const learn=()=>way('ic_book','ฝึกเล่น','ลองบริหารร้าน 1 วันพร้อมคนสอน ราว 3 นาที',tutorial,fresh)
 if(fresh)learn()
 way('ic_cart','เล่นเดี่ยว','เล่นตามจังหวะตัวเอง ไม่จับเวลา',()=>setup(old),!going&&!fresh)
 if(!fresh)learn()
 el(ways,'h2','แข่งกับเพื่อน')
 const rooms=[way('ic_door','เข้าห้อง','มีรหัสห้อง 6 ตัวจากคนจัดแล้ว',()=>{location.href='room.html'}),
  way('ic_flag','สร้างห้อง','สำหรับอาจารย์หรือคนจัดการแข่งขัน',()=>{location.href='host.html'})]
 if(!window.RX_NET?.available){
  rooms.forEach(b=>b.disabled=true)
  el(ways,'small','ห้องออนไลน์ยังไม่พร้อม เล่นเดี่ยวได้ตามปกติ')
 }
}
function setup(old){
 clear()
 const f=el(main,'form',null,'panel stack narrow')
 el(f,'h2','เปิดร้านของคุณ')
 function field(label,hint,props){
  const l=el(f,'label',null,'field');el(l,'span',label)
  const i=el(l,'input');Object.assign(i,props)
  if(hint)el(l,'small',hint)
  return i
 }
 function choose(at,label,name,values){
  const set=el(at,'div',null,'field');el(set,'b',label)
  const seg=el(set,'div',null,'seg');seg.role='radiogroup';seg.setAttribute('aria-label',label)
  return values.map(([v,t],i)=>{
   const l=el(seg,'label'),r=el(l,'input')
   Object.assign(r,{type:'radio',name,value:v,checked:!i});el(l,'span',t);return r
  })
 }
 const name=field('ชื่อเล่นหรือชื่อร้าน','ใช้แสดงในอันดับ ไม่เกิน 20 ตัวอักษร',{maxLength:20,required:true,autocomplete:'nickname',value:old?.name||''})
 choose(f,'เล่นกี่วัน','days',[[7,'7 วัน'],[14,'14 วัน'],[30,'30 วัน'],['x','เลือกเอง']])
 const custom=field('จำนวนวัน','3 ถึง 60 วัน',{type:'number',value:10,min:3,max:60,required:true,inputMode:'numeric'})
 const sync=()=>custom.disabled=custom.parentNode.hidden=f.elements.days.value!=='x'
 f.onchange=sync;sync()
 const more=el(f,'details');el(more,'summary','ตัวเลือกเพิ่มเติม')
 const extra=el(more,'div',null,'stack')
 choose(extra,'ใครเล่นบ้าง','mode',[['เดี่ยว','คนเดียว'],['ทีม','หลายคนช่วยกันจอเดียว']])
 const l=el(extra,'label',null,'field');el(l,'span','รหัสตลาด')
 const room=el(l,'input');Object.assign(room,{maxLength:40,autocomplete:'off'})
 el(l,'small','ใช้รหัสและจำนวนวันเดียวกับเพื่อน จะเจอตลาดเหมือนกัน เว้นว่างได้')
 if(old?.phase&&old.phase!=='end')note(f,'ic_warn','มีเกมที่เล่นค้างอยู่','เริ่มเกมใหม่จะแทนที่ร้าน '+old.name+' วันที่ '+old.day,'bad')
 const go=el(f,'button','เปิดร้านวันแรก')
 go.type='submit'
 btn(f,'กลับหน้าแรก',home,'link')
 f.onsubmit=e=>{
  e.preventDefault()
  if(!name.value.trim()){warning.textContent='ใส่ชื่อร้านก่อนเริ่ม';name.focus();return}
  const id=Date.now().toString(36)+'-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
  s=G.start({name:name.value.trim(),mode:f.elements.mode.value,days:+f.elements.days.value||+custom.value,room:room.value.trim()||id.slice(-6)})
  s.id=id;render()
 }
 if(matchMedia('(hover:hover)').matches)name.focus()
}
function render(){
 clear();save()
 const view=el(main,'div',null,'stack')
 if(s.phase!=='end'){
  const bar=U.hud(view,s)
  btn(bar,'เมนู',menu)
  U.steps(view,{morning:0,event:1,evening:2}[s.phase])
 }
 ;({morning,event:showEvent,evening,end})[s.phase](view)
}
function menu(){
 const d=el(document.body,'dialog'),box=el(d,'div',null,'stack')
 d.setAttribute('aria-label','เมนู')
 el(box,'h2','ร้าน '+s.name)
 const info=el(box,'div')
 line(info,'รหัสตลาด',s.room);line(info,'หนี้',baht(s.debt))
 btn(box,'เล่นต่อ',()=>d.close())
 btn(box,'วิธีเล่น',()=>{d.close();U.help()},'alt')
 btn(box,'กลับหน้าแรก',()=>{d.close();home()},'alt')
 el(box,'small','เกมบันทึกให้เองในเครื่องนี้ กลับมาเล่นต่อได้')
 d.onclose=()=>d.remove()
 d.onclick=e=>{if(e.target===d)d.close()}
 d.showModal()
}
function morning(view){
 const fixed=C.rentPerDay+C.wagePerDay,prev=s.history.at(-1)
 const page=el(view,'div',null,'layout'),box=el(page,'section',null,'panel stack'),side=el(page,'aside',null,'side')
 const head=el(box,'div',null,'row'),title=el(head,'h2')
 const auto=btn(head,'เติมให้พอขาย',()=>{
  const {values,text}=U.fill(rows,s.cash-fixed)
  rows.forEach((r,i)=>r.order.value=values[i])
  update();status.textContent=text
 },'alt')
 auto.id='fill'
 const status=el(box,'p',null,'small up');status.role='status'
 const list=el(document.createDocumentFragment(),'div',null,'items')
 const tab=U.tabs(box,list,[['order','ic_cart','สั่งของ'],['price','ic_tag','ตั้งราคา']],id=>{
  title.textContent=id==='order'?'วันนี้จะสั่งอะไรเพิ่ม':'วันนี้จะขายราคาเท่าไร'
  auto.hidden=id!=='order'
  status.textContent=''
 })
 status.before(tab.bar);box.append(list)
 const rows=P.map(p=>U.item(list,p,{lots:s.lots[p.id],day:s.day,prev:prev?.rows.find(v=>v.id===p.id),cost:G.unitCost(s,p)}))
 for(const r of rows){
  r.order.value=s.cart?.[r.p.id]?.n??0
  r.price.value=s.cart?.[r.p.id]?.price??s.prices[r.p.id]
 }
 el(side,'h3','เงินของร้านวันนี้','wide')
 const sums=el(side,'div',null,'wide')
 line(sums,'เงินสดตอนนี้',baht(s.cash))
 const spend=line(sums,'ค่าของที่สั่ง','')
 line(sums,'ค่าเช่าและค่าแรงเย็นนี้',baht(-fixed))
 if(s.debt)line(sums,'หนี้เงินกู้',baht(-s.debt))
 const left=el(side,'div',null,'left');el(left,'small','เหลือหลังสั่งของ')
 const amount=el(left,'b')
 const go=btn(side,'เปิดร้าน',commit);go.id='open'
 const alert=el(side,'div',null,'warn');alert.role='status'
 function update(){
  status.textContent='';s.cart={};let total=0
  for(const r of rows){
   s.cart[r.p.id]={n:+r.order.value,price:+r.price.value}
   total+=r.order.value*r.cost;r.update()
  }
  const rest=s.cash-total
  amount.textContent=baht(rest);amount.className=rest<0?'down':''
  spend.textContent=baht(-total)
  alert.textContent=rest<0?'เงินไม่พอ ลดจำนวนที่สั่งลง':rest<fixed?'เหลือไม่ถึงค่าเช่าและค่าแรง '+baht(fixed)+' ต้องขายให้ได้ก่อนเย็น':''
  go.disabled=rest<0
  save()
 }
 list.oninput=update;tab.pick('order');update()
 function commit(){
  const bad=rows.find(r=>!r.order.validity.valid||!r.price.validity.valid)
  if(bad){
   const which=bad.order.validity.valid?'price':'order'
   tab.pick(which);bad[which].reportValidity();return
  }
  try{G.order(s,s.cart)}catch(e){alert.textContent=e.message;return}
  delete s.cart
  if(G.event(s)){s.phase='event';render()}else walk()
 }
}
function showEvent(view){
 const e=G.event(s),box=el(view,'section',null,'panel stack narrow')
 box.id='event'
 const top=el(box,'div',null,'event');icon(top,e.sprite,3)
 const t=el(top,'div',null,'head');el(t,'h2',e.title);el(t,'p',e.text)
 el(box,'b','คุณจะทำอย่างไร')
 e.choices.forEach((c,i)=>btn(box,c.label,()=>walk(i),'choice'))
}
function walk(i){
 G.settle(s,i);clear();save()
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return render()
 const box=el(main,'div',null,'panel stack narrow')
 el(box,'h2','ร้านเปิดแล้ว ลูกค้ากำลังเข้ามา')
 const draw=scene(box)
 let step=0
 const timer=setInterval(()=>{draw(++step);if(step>=26)finish()},78)
 function finish(){clearInterval(timer);render()}
 btn(box,'ดูบัญชีเลย',finish,'alt')
}
function evening(view){
 const r=s.history.at(-1)
 if(s.closed)note(view,'ic_warn','ร้านต้องปิดกิจการ','เงินสดติดลบเป็นครั้งที่สอง','bad')
 else if(r.loan)note(view,'ic_warn','เงินสดติดลบ ร้านกู้ฉุกเฉิน '+baht(r.loan),'รวมดอกเบี้ยเป็นหนี้ '+baht(s.debt)+' ถ้าติดลบอีกครั้งร้านต้องปิด','bad')
 const high=P.some(p=>s.prices[p.id]>p.refPrice)
 const customer=D.customers[(s.day-1)%D.customers.length]
 const quotes=customer[r.missing?'outOfStock':high?'priceComplaint':'happy']
 U.report(view,r,{lesson:G.lessonFor(s),quote:{sprite:customer.sprite,text:quotes[s.day%quotes.length]}})
 const last=s.closed||s.day===s.days
 const go=btn(view,last?'ดูผลทั้งเกม':'ไปวันที่ '+(s.day+1),()=>{G.next(s);render()});go.id='next'
}
async function end(view){
 const result=G.score(s),ending=D.endings.find(v=>v.minScore<=result.total)
 const grid=el(view,'div',null,'grid'),box=el(grid,'section',null,'panel stack'),rank=el(grid,'section',null,'panel stack')
 const top=el(box,'div',null,'event');icon(top,'ic_trophy',5)
 const t=el(top,'div');el(t,'h2',s.closed?'ปิดกิจการก่อนกำหนด':ending.title)
 el(t,'div',fmt(result.total)+' คะแนน','big');el(t,'small','จากเต็ม 1,250')
 U.scores(box,result)
 el(box,'p',ending.text)
 const good=s.history.filter(r=>!r.missing).length
 note(box,'ic_heart','ทำได้ดี',good?'มีของครบตามที่ลูกค้าต้องการ '+good+' วัน':!s.history.some(r=>r.expired)?'ไม่มีของหมดอายุเลย':'ยอดขายสูงสุดในหนึ่งวัน '+baht(Math.max(...s.history.map(r=>r.sales))))
 note(box,'ic_bulb','รอบหน้าลอง',s.closed?'กันเงินค่าเช่าและค่าแรงไว้ก่อนสั่งของ':s.ethics<70?'ดูผลต่อจริยธรรมก่อนเลือกวิธีแก้ปัญหา':good<s.day?'เติมสินค้าที่ขาดบ่อยตามจำนวนที่ลูกค้าต้องการ':'เทียบกำไรต่อชิ้นก่อนปรับราคา')
 const sums=el(box,'div')
 line(sums,'กำไรรวม',baht(result.profit));line(sums,'เฉลี่ยต่อวัน',baht(result.profit/s.days))
 const how=el(box,'details');el(how,'summary','กำไรรวมคิดอย่างไร')
 line(how,'เงินสด',baht(s.cash));line(how,'มูลค่าของในร้าน',baht(G.value(s)));line(how,'หนี้',baht(-s.debt));line(how,'ทุนตอนเริ่ม',baht(-s.capital))
 el(rank,'h2','เงินสดรายวัน')
 const vals=[C.startCash,...s.history.map(r=>r.cash)],lo=Math.min(0,...vals),hi=Math.max(...vals)
 const c=el(rank,'canvas');c.width=420;c.height=144
 c.setAttribute('role','img');c.setAttribute('aria-label','กราฟเงินสด เริ่ม '+baht(vals[0])+' จบ '+baht(vals.at(-1)))
 const ctx=c.getContext('2d'),y=n=>134-124*(n-lo)/(hi-lo)
 ctx.fillStyle='#e6f6ef';ctx.fillRect(0,0,420,144)
 ctx.fillStyle='#252e46';ctx.fillRect(0,y(0),420,2)
 ctx.strokeStyle='#17665a';ctx.lineWidth=4
 vals.forEach((v,i)=>ctx.lineTo(6+408*i/(vals.length-1),y(v)))
 ctx.stroke()
 const ends=el(rank,'div',null,'row')
 el(ends,'small','เริ่ม '+baht(vals[0]));el(ends,'small','จบ '+baht(vals.at(-1)))
 const details=el(rank,'details')
 el(details,'summary','ดูตัวเลขทุกวัน')
 vals.forEach((v,i)=>line(details,i?'วันที่ '+i:'เริ่มเกม',baht(v)))
 el(rank,'h2','อันดับในเครื่องนี้')
 const board=el(rank,'div',null,'rank');el(board,'small','เกม '+s.days+' วัน')
 btn(view,'เล่นอีกครั้ง',()=>setup(s))
 btn(view,'กลับหน้าแรก',home,'alt')
 try{
  await RX_LEADERBOARD.submit({id:s.id,name:s.name,days:s.days,total:result.total})
  const list=await RX_LEADERBOARD.top(s.days,10)
  list.forEach((v,i)=>line(board,(i+1)+'. '+v.name,fmt(v.total),v.id===s.id?'me':''))
 }catch{el(rank,'div','บันทึกหรืออ่านอันดับไม่ได้','warn')}
}
// บทฝึก: ร้านชั่วคราว ใช้กติกาจริง ไม่แตะเกมที่บันทึกไว้
function tutorial(){
 s=G.start({days:3,name:'ฝึกหัด',mode:'เดี่ยว',room:'tutorial'})
 s.tutorial=true;s.cond={event:'rush'}
 s.lots.mask[0].n=3;s.lots.wound[0].n=1
 s.capital=s.cash+G.value(s)
 render()
 const cart=id=>s.cart?.[id],q=x=>document.querySelector(x)
 coach?.stop()
 coach=RX_COACH([
  {title:'มาลองเปิดร้านกัน',text:'บทฝึกนี้ให้คุณบริหารร้านจริง 1 วัน กดตามกรอบสีเหลืองไปทีละขั้น เกมที่เล่นค้างไว้จะไม่เปลี่ยน',button:'เริ่มฝึก'},
  {at:'.hud',title:'สามอย่างที่ต้องดูแล',text:'เงินสดใช้ซื้อของและจ่ายค่าเช่า ลูกค้าพอใจมากจะซื้อมากขึ้น ส่วนจริยธรรมขึ้นลงตามการตัดสินใจของคุณ'},
  {at:'[data-id=mask]',title:'หน้ากากใกล้หมด',text:'ในร้านมี 3 แพ็ก แต่ขายวันละราว 11 ถ้าของขาด ลูกค้าจะกลับไปมือเปล่า',task:'กด + จนป้ายขึ้นว่า "พอขาย" กดค้างไว้ก็ได้',done:()=>cart('mask')?.n>=8,pause:700},
  {at:'#fill',title:'เติมที่เหลือในครั้งเดียว',text:'ปุ่มนี้เติมทุกอย่างให้พอขายหนึ่งวัน โดยกันค่าเช่าและค่าแรงไว้ให้ แล้วคุณค่อยแก้จำนวนเอง',task:'กด "เติมให้พอขาย"',done:()=>cart('wound')?.n>=3,pause:500},
  {at:'[data-id=vitamin]',title:'ดูวันหมดอายุด้วย',text:'วิตามินมี 11 ขวด ขายวันละราว 3 และหมดอายุเย็นวันที่ 3 น่าจะขายไม่ทัน ของที่เหลือต้องทิ้งเต็มราคาทุน แบบนี้อย่าเพิ่งสั่งเพิ่ม'},
  {at:'.tabs',title:'ต่อไปตั้งราคา',text:'การสั่งของกับการตั้งราคาอยู่คนละแท็บ',task:'กดแท็บ "ตั้งราคา"',done:()=>q('.items')?.dataset.tab==='price'},
  {at:'[data-id=pain]',title:'ลองขึ้นราคายาแก้ปวด',text:'ทุนกล่องละ ฿18 ราคากลาง ฿30 ดูตัวเลขกำไรที่เปลี่ยนไปด้วย',task:'กด + ให้ราคาเป็น 32 บาท',done:()=>cart('pain')?.price>=32,pause:900},
  {at:'[data-id=pain]',title:'แพงขึ้น คนซื้อน้อยลง',text:'กำไรต่อกล่องเพิ่มแล้ว แต่ลูกค้าบางคนจะไม่ซื้อ และความพอใจลดลงเล็กน้อย กำไรรวมจะดีขึ้นหรือไม่ รอดูเย็นนี้'},
  {at:'.side',title:'เช็กเงินแล้วเปิดร้าน',text:'เย็นนี้ต้องจ่ายค่าเช่าและค่าแรง ฿400 อย่าซื้อของจนเงินหมด เงินติดลบสองครั้งร้านต้องปิด',task:'กด "เปิดร้าน"',done:()=>s.phase!=='morning'},
  {at:'#event',title:'มีเรื่องให้ตัดสินใจ',text:'ไม่มีข้อที่ถูกเสมอ เทียบเงินที่จ่ายกับลูกค้าที่จะได้เพิ่ม',task:'เลือก 1 ทาง',done:()=>!!q('#net')},
  {at:'#net',title:'ผลของวันนี้',text:'กำไรสุทธิคือเงินที่ร้านหาได้จริง หลังหักค่าของที่ขายไปและค่าใช้จ่ายทั้งหมด'},
  {at:'#book',title:'อ่านจากบนลงล่าง',text:'ยอดขายลบต้นทุนของที่ขายได้ เท่ากับกำไรขั้นต้น แล้วลบค่าเช่า ค่าแรง และของที่ทิ้ง เหลือเป็นกำไรสุทธิ'},
  {at:'#sold',title:'ตารางนี้ใช้วางแผนพรุ่งนี้',text:'ช่อง "ต้องการ" บอกว่าลูกค้าอยากได้กี่ชิ้น ช่อง "ขาด" คือยอดขายที่พลาดไป พรุ่งนี้สั่งตามตัวเลขนี้ได้เลย'},
  {title:'พร้อมเปิดร้านจริงแล้ว',text:'ทุกวันทำแบบเดิม: สั่งของ ตั้งราคา ตัดสินใจ แล้วอ่านบัญชี',button:'จบบทฝึก'}
 ],{onExit:home,onDone:graduate})
}
function graduate(){
 coach=null
 try{localStorage.setItem(learned,'1')}catch{}
 clear()
 const box=el(main,'section',null,'panel stack narrow')
 const top=el(box,'div',null,'event');icon(top,'ic_trophy',5)
 const t=el(top,'div');el(t,'h2','จบบทฝึกแล้ว');el(t,'p','จำสี่ข้อนี้ไว้ก็เล่นได้เลย')
 note(box,'ic_cart','สั่งให้พอขาย','น้อยไปของขาด มากไปเงินจมและเสี่ยงหมดอายุ')
 note(box,'ic_tag','ราคามีสองด้าน','กำไรต่อชิ้นมากขึ้น แลกกับคนซื้อน้อยลง')
 note(box,'ic_cash','กันเงินไว้จ่ายทุกเย็น','ค่าเช่าและค่าแรง '+baht(C.rentPerDay+C.wagePerDay)+' ต่อวัน')
 note(box,'ic_clock','ถ้าแข่งในห้อง','มีเวลาจำกัด กดส่งเมื่อพร้อม ถ้าหมดเวลา เกมใช้ค่าที่กรอกไว้ล่าสุด')
 btn(box,'เล่นเดี่ยว',()=>setup(read(key)))
 btn(box,'เข้าห้องแข่ง',()=>{location.href='room.html'},'alt').disabled=!window.RX_NET?.available
 btn(box,'กลับหน้าแรก',home,'link')
}
if(location.hash==='#tutorial'){history.replaceState(null,'',location.pathname);tutorial()}
else home()
})()
