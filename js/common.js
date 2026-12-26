// ชิ้นส่วนหน้าจอที่ใช้ร่วมกันทั้งเล่นเดี่ยวและเล่นในห้อง
(()=>{
'use strict'
const A=window.RX_ART,D=window.RX_CONTENT
const fmt=n=>Number(n).toLocaleString('th-TH',{maximumFractionDigits:2})
const baht=n=>(n<0?'−':'')+'฿'+fmt(Math.abs(n))
const signed=n=>(n>0?'+':'')+baht(n)
function el(parent,tag,text,cls){
 const node=document.createElement(tag)
 if(text!=null)node.textContent=text
 if(cls)node.className=cls
 parent.append(node);return node
}
function btn(parent,text,fn,cls){
 const b=el(parent,'button',text,cls)
 b.type='button';b.onclick=fn;return b
}
function icon(parent,name,scale=2){
 if(!A)return
 const c=el(parent,'canvas'),{w,h}=A.size(name)
 c.width=w*scale;c.height=h*scale;c.setAttribute('aria-hidden','true')
 A.draw(c.getContext('2d'),name,0,0,scale,0);return c
}
function hud(parent,{day,days,cash,satisfaction,ethics}){
 const bar=el(parent,'div',null,'hud')
 for(const [id,label,value] of [['day','วันที่',day+'/'+days],['cash','เงินสด',baht(Math.round(cash))],['heart','ความพอใจ',Math.round(satisfaction)],['ethics','จริยธรรม',Math.round(ethics)]]){
  const cell=el(bar,'div');cell.id='hud-'+id
  icon(cell,'ic_'+id)
  const text=el(cell,'div');el(text,'b',value);el(text,'small',label)
 }
 return bar
}
function steps(parent,now){
 // อยู่ในแถบสถานะเดียวกัน
 const list=el(parent,'ol',null,'steps')
 ;[['ic_sun','เช้า','เตรียมร้าน'],['ic_noon','กลางวัน','ขายของ'],['ic_moon','เย็น','ดูบัญชี']].forEach(([pic,text,what],i)=>{
  const li=el(list,'li',null,i<now?'done':'')
  icon(li,pic);el(li,'span',text);el(li,'span',what,'wide')
  if(i===now)li.setAttribute('aria-current','step')
 })
}
function note(parent,pic,title,text,cls=''){
 const n=el(parent,'div',null,'note '+cls)
 icon(n,pic)
 const body=el(n,'div')
 if(title)el(body,'b',title)
 if(text)el(body,'div',text)
 return n
}
function stepper(parent,cls,name,props,by){
 const box=el(parent,'div',null,'stepper '+cls)
 function move(sign){
  const min=+i.min||0,max=+i.max||Infinity
  const v=Math.min(max,Math.max(min,Math.round(((+i.value||0)+sign*by)*100)/100))
  if(String(v)===i.value)return
  i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))
 }
 function key(sign,text,word){
  const b=btn(box,text,()=>{if(!b.held)move(sign);b.held=false})
  let t
  const stop=()=>{clearTimeout(t);clearInterval(t)}
  b.setAttribute('aria-label',word+' '+name)
  b.onpointerdown=()=>{stop();b.held=false;t=setTimeout(()=>{b.held=true;t=setInterval(()=>{if(b.disabled||!b.isConnected)stop();else move(sign)},90)},450)}
  b.onpointerup=b.onpointerleave=b.onpointercancel=stop
  b.oncontextmenu=e=>e.preventDefault()
  return b
 }
 const less=key(-1,'−','ลด'),i=el(box,'input'),more=key(1,'+','เพิ่ม')
 Object.assign(i,{type:'number',required:true,...props})
 i.setAttribute('aria-label',name)
 i.onfocus=()=>i.select()
 i.lock=off=>{i.disabled=less.disabled=more.disabled=off}
 return i
}
const roomFor=(p,prev)=>prev?prev.demand:Math.ceil(p.baseDemand)
// แถวสินค้าหนึ่งแถว มีทั้งช่องสั่งของและช่องราคา แสดงทีละแท็บ
function item(parent,p,{lots,day,prev,cost,rival}){
 const qty=lots.reduce((n,l)=>n+l.n,0),need=roomFor(p,prev)
 const row=el(parent,'div',null,'item');row.dataset.id=p.id
 icon(row,p.sprite)
 const head=el(row,'div',null,'name'),name=btn(head,p.name,()=>{
  more.hidden=!more.hidden;name.setAttribute('aria-expanded',!more.hidden)
 })
 name.setAttribute('aria-expanded','false')
 const tagO=el(head,'span',null,'chip p-order'),tagP=el(head,'span',null,'chip p-price')
 const facts=el(row,'div',null,'facts'),fo=el(facts,'div',null,'p-order'),fp=el(facts,'div',null,'p-price')
 function fact(at,label,value,unit=''){
  const s=el(at,'span',label+' '),b=el(s,'b',value)
  if(unit)s.append(' '+unit)
  return b
 }
 fact(fo,'ในร้าน',fmt(qty),p.unit)
 if(prev)fact(fo,'เมื่อวานต้องการ',fmt(prev.demand))
 else fact(fo,'ขายวันละ',fmt(p.baseDemand))
 fact(fp,'ทุน',baht(cost))
 const gain=fact(fp,'กำไร','')
 if(rival){
  const f=el(fp,'span')
  for(const [t,v] of [['คู่แข่งเฉลี่ย ',Math.round(rival.avg)],['ถูกสุด ',rival.low]]){el(el(f,'i',t),'b',baht(v));f.append(' ')}
  f.title='ราคาที่ร้านอื่นขายเมื่อวาน เฉลี่ยและถูกที่สุด'
 }
 const order=stepper(row,'p-order','จำนวนที่สั่ง '+p.name,{min:0,max:1000000,step:1,inputMode:'numeric'},1)
 const price=stepper(row,'p-price','ราคาขาย '+p.name,{min:p.refPrice/2,max:p.refPrice*2,step:.01,inputMode:'decimal'},1)
 const soon=lots.filter(l=>l.end-day<=2)
 if(soon.length){
  const n=soon[0]
  el(row,'span',fmt(n.n)+' '+p.unit+' หมดอายุ'+(n.end===day?'เย็นนี้':n.end===day+1?'เย็นพรุ่งนี้':'เย็นวันที่ '+n.end),'chip bad expiry p-order')
 }
 const more=el(row,'div',null,'more');more.hidden=true
 if(p.tip)el(more,'div',p.tip)
 el(more,'div','ในร้านตอนนี้: '+(lots.map(l=>fmt(l.n)+' '+p.unit+' หมดอายุวันที่ '+l.end).join(', ')||'ไม่มีของ'))
 el(more,'div','ของที่สั่งใหม่เก็บได้ '+p.shelfLifeDays+' วัน ราคากลาง '+baht(p.refPrice)+' ตั้งได้ '+baht(p.refPrice/2)+' ถึง '+baht(p.refPrice*2))
 function update(){
  const have=qty+(+order.value||0),lack=need-have
  tagO.textContent=have===0?'ไม่มีของ':lack>0?'ขาดอีก '+lack:'พอขาย'
  tagO.className='chip p-order '+(lack>0?'bad':'good')
  const v=+price.value,diff=Math.round((v/p.refPrice-1)*100)
  tagP.textContent=v<cost?'ต่ำกว่าทุน':diff?(diff>0?'แพงกว่ากลาง ':'ถูกกว่ากลาง ')+Math.abs(diff)+'%':'เท่าราคากลาง'
  tagP.className='chip p-price '+(v<cost?'bad':diff?'':'good')
  gain.textContent=baht(Math.round((v-cost)*100)/100)
  gain.className=v<cost?'down':''
 }
 return {p,row,order,price,update,qty,need,cost}
}
function tabs(parent,list,names,onPick){
 const bar=el(parent,'div',null,'tabs'),keys={}
 function pick(id){
  list.dataset.tab=id
  for(const k in keys)keys[k].setAttribute('aria-pressed',k===id)
  onPick?.(id)
 }
 for(const [id,pic,text] of names){
  const b=keys[id]=btn(bar,null,()=>pick(id))
  icon(b,pic);el(b,'span',text)
 }
 return {bar,keys,pick}
}
function line(parent,label,value,cls=''){
 const row=el(parent,'div',null,'line '+cls)
 el(row,'span',label)
 return el(row,'b',value)
}
// สรุปบัญชีของหนึ่งวัน
function report(parent,r,{lesson,quote}={}){
 const grid=el(parent,'div',null,'cols'),left=el(grid,'section',null,'panel stack'),mid=el(grid,'section',null,'panel stack'),right=el(grid,'section',null,'panel stack')
 const top=el(left,'div');top.id='net'
 el(top,'h2',r.net<0?'วันนี้ขาดทุน':'วันนี้ได้กำไร')
 el(top,'div',signed(Math.round(r.net)),'big '+(r.net<0?'down':'up'))
 const tiles=el(left,'div',null,'tiles');tiles.id='tiles'
 for(const [label,value,bad] of [['ยอดขาย',baht(Math.round(r.sales))],['ของขาด',fmt(r.missing)+' ชิ้น',r.missing],['ทิ้งของหมดอายุ',baht(Math.round(r.expired)),r.expired]]){
  const t=el(tiles,'div',null,bad?'bad':'');el(t,'small',label);el(t,'b',value)
 }
 el(mid,'h3','บัญชีของวันนี้')
 const book=el(mid,'div');book.id='book'
 const out=(k,v)=>{if(v)line(book,k,baht(-v))}
 line(book,'ยอดขาย',baht(r.sales))
 out('ต้นทุนของที่ขายได้',r.cost)
 line(book,'กำไรขั้นต้น',baht(r.gross),'sum')
 out('ค่าเช่าและค่าแรง',r.fixed)
 out('ของหมดอายุ',r.expired)
 out('ของเสียหาย',r.loss)
 if(r.adjustment)line(book,'ผลจากเหตุการณ์',signed(r.adjustment))
 out('ดอกเบี้ย',r.interest)
 line(book,'กำไรสุทธิ',signed(r.net),'total')
 const cash=el(mid,'div')
 line(cash,'จ่ายค่าของเข้าร้าน',baht(-r.spent))
 line(cash,'เงินสดเย็นนี้',baht(r.cash))
 if(quote){
  const q=el(left,'div',null,'row');q.style.justifyContent='start'
  icon(q,quote.sprite);el(q,'p','“'+quote.text+'”')
 }
 if(r.feedback)note(left,'ic_noon',r.feedback,r.lesson)
 if(lesson)note(left,'ic_bulb',lesson.title,lesson.text).id='lesson'
 const box=el(right,'div');box.id='sold'
 el(box,'h3','ขายได้เท่าไร')
 const table=el(box,'table'),head=el(el(table,'thead'),'tr'),body=el(table,'tbody')
 for(const t of ['สินค้า','ต้องการ','ขายได้','ขาด'])el(head,'th',t).scope='col'
 for(const v of r.rows){
  const tr=el(body,'tr'),lack=v.demand-v.sold
  const th=el(tr,'td',D.products.find(p=>p.id===v.id).name)
  if(v.expired)el(th,'div','ทิ้ง '+v.expired+' เพราะหมดอายุ','small down')
  if(v.walk)el(th,'div','ลูกค้าจากร้านที่ของหมด '+v.walk,'small')
  el(tr,'td',fmt(v.demand));el(tr,'td',fmt(v.sold));el(tr,'td',lack?fmt(lack):'0',lack?'warn':'soft')
 }
}
function scores(parent,q){
 for(const [label,v,max] of [['กำไร',q.business,750],['ความพอใจลูกค้า',q.service,250],['จริยธรรม',q.ethics,250]]){
  const d=el(parent,'div')
  line(d,label,fmt(Math.round(v))+' / '+max).parentNode.style.border=0
  const m=el(d,'div',null,'meter');el(m,'i').style.width=Math.round(v/max*100)+'%'
 }
}
function help(online,compete){
 const d=el(document.body,'dialog',null,'help');d.setAttribute('aria-label','วิธีเล่น')
 const box=el(d,'div',null,'stack')
 el(box,'h2','วิธีเล่น')
 const list=el(box,'ol',null,'how')
 const all=[
  ['ic_cart','เช้า: สั่งของให้พอขาย','ดูว่าในร้านมีเท่าไรและขายราววันละเท่าไร สั่งน้อยไปของขาด สั่งมากไปเงินจมและอาจหมดอายุ'],
  ['ic_tag','เช้า: ตั้งราคา','ราคาแพงขึ้นได้กำไรต่อชิ้นมากขึ้น แต่คนซื้อน้อยลง'],
  ['ic_noon','กลางวัน: ตัดสินใจ','บางวันมีเหตุการณ์ให้เลือกวิธีรับมือ แต่ละทางมีผลต่อเงิน ความพอใจ และจริยธรรม'],
  ['ic_moon','เย็น: อ่านบัญชี','ดูว่ากำไรหรือขาดทุนเพราะอะไร แล้วใช้วางแผนวันถัดไป'],
  ['ic_trophy','คะแนนเต็ม 1,250','กำไร 750 ความพอใจ 250 จริยธรรม 250 เงินติดลบครั้งแรกจะได้กู้ฉุกเฉิน ติดลบครั้งที่สองร้านปิด']]
 if(online)all.splice(4,0,['ic_clock','ในห้องแข่งมีเวลาจำกัด','กดส่งเมื่อพร้อม ถ้าหมดเวลา เกมใช้ค่าที่กรอกไว้ล่าสุด แข่งเป็นทีมจะแบ่งหน้าที่กันในร้านเดียว'])
 if(compete)all.splice(2,0,['ic_flag','ทุกร้านแย่งลูกค้ากัน','ลูกค้า 7 ใน 10 คนเลือกร้านที่ถูกกว่าและลูกค้าพอใจกว่า ของหมดเมื่อไรเขาไปร้านอื่น ตอนเช้าดูราคาที่คู่แข่งขายเมื่อวานได้'])
 for(const [pic,title,text] of all){
  const li=el(list,'li');icon(li,pic)
  const t=el(li,'div');el(t,'b',title);el(t,'span',text)
 }
 btn(box,'เข้าใจแล้ว',()=>d.close())
 d.onclose=()=>d.remove()
 d.onclick=e=>{if(e.target===d)d.close()}
 d.showModal()
}
// ชื่อแต่ละช่วงของวัน ใช้ทั้งหน้าคุมเกมและจอฉาย
const phases={lobby:'รอผู้เล่น',plan:'สั่งของและตั้งราคา',event:'ตอบเหตุการณ์',result:'ดูผลของวัน',finished:'จบการแข่งขัน'}
window.RX_UI={phases,fmt,baht,signed,el,btn,icon,hud,steps,note,stepper,item,tabs,line,report,scores,help}
})()
