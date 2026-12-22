(()=>{
'use strict'
const $=id=>document.getElementById(id),stage=$('stage'),err=$('error'),welcome=$('welcome')
const U=window.RX_UI,{fmt,baht,el,btn,icon,note,line}=U,C=window.RX_CONDITIONS,net=window.RX_NET
const key='rx.host.v2',phases={lobby:'รอผู้เล่น',plan:'สั่งของและตั้งราคา',event:'ตอบเหตุการณ์',result:'ดูผลของวัน',finished:'จบการแข่งขัน'}
const nextWord={plan:'ปิดรับแผน',event:'ปิดรับคำตอบ',result:'ไปวันถัดไป'}
const roles={order:'สั่งของ',price:'ตั้งราคา',event:'ตอบเหตุการณ์'}
const paces={fast:['เร็ว',{planSec:60,eventSec:20,resultSec:20}],normal:['ปกติ',{planSec:120,eventSec:30,resultSec:30}],slow:['สบาย',{planSec:240,eventSec:60,resultSec:60}]}
const reveals={announce:['บอกเลย','ผู้เล่นรู้ตั้งแต่เช้าว่าวันนี้เกิดอะไร'],hint:['ใบ้เป็นข่าว','ผู้เล่นเห็นแค่ข่าวลือ ต้องเดาเอง'],surprise:['เซอร์ไพรส์','ผู้เล่นรู้หลังส่งแผนแล้ว']}
let s,conn,online=false,deadline=0,held=false,late=false,stamp='',ui={}
let big,open=false,day=1,reveal={},saving=null,query='',tab='shops',edits={},editTimer

// ส่งข้อความเว้นจังหวะ ไม่ให้เกินที่เซิร์ฟเวอร์รับได้
const queue=[];let pump
function send(t,extra={}){
 if(!online){err.textContent='เน็ตหลุดอยู่ รอต่อใหม่แล้วกดอีกครั้ง';return false}
 err.textContent='';queue.push({t,...extra});step();return true
}
function step(){
 if(pump||!queue.length)return
 if(!online){queue.length=0;return}
 conn.send(queue.shift());pump=setTimeout(()=>{pump=null;step()},150)
}
function ask(title,text,yes,fn,cls=''){
 const d=el(document.body,'dialog'),box=el(d,'div',null,'stack')
 d.setAttribute('aria-label',title)
 el(box,'h2',title);el(box,'p',text)
 btn(box,yes,()=>{d.close();fn()},cls);btn(box,'ยกเลิก',()=>d.close(),'alt')
 d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()}
 d.showModal()
}
function link(){const u=new URL('room.html',location.href);u.hash=s.code;return u.href}
function qr(parent){
 const q=qrcode(0,'M');q.addData(link());q.make()
 const n=q.getModuleCount(),c=el(parent,'canvas',null,'qr'),x=c.getContext('2d')
 c.setAttribute('role','img');c.setAttribute('aria-label','คิวอาร์โค้ดเข้าห้อง '+s.code)
 c.width=c.height=(n+8)*8
 x.fillStyle='#fff';x.fillRect(0,0,c.width,c.width);x.fillStyle='#151928'
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect(32+j*8,32+i*8,8,8)
}
function seg(parent,name,label,options,value,fn){
 const f=el(parent,'div',null,'seg');f.setAttribute('role','radiogroup');f.setAttribute('aria-label',label)
 for(const [v,text] of options){
  const l=el(f,'label'),i=el(l,'input');el(l,'span',text)
  Object.assign(i,{type:'radio',name,value:v,checked:String(v)===String(value)});i.onchange=()=>fn(i.value)
 }
 return f
}
function head(parent,n,text){const t=el(parent,'div',null,'title');if(n)el(t,'span',n,'no');el(t,'h2',text);return t}
const mins=n=>n<60?n+' วินาที':fmt(Math.round(n/6)/10)+' นาที'

// 1 ชวนเข้าห้อง
function invite(parent){
 const box=el(parent,'section',null,'panel stack');head(box,1,'ชวนผู้เล่นเข้าห้อง')
 const row=el(box,'div',null,'invite');qr(row)
 const t=el(row,'div',null,'stack');t.style.gap='10px'
 const c=el(t,'div');el(c,'small','รหัสห้อง');el(c,'strong',s.code,'code')
 const a=el(t,'a',link());a.href=link();a.target='_blank'
 const two=el(t,'div',null,'two')
 const copy=btn(two,'คัดลอกลิงก์',async()=>{
  try{await navigator.clipboard.writeText(link());copy.textContent='คัดลอกแล้ว ✓'}
  catch{getSelection().selectAllChildren(a);copy.textContent='เลือกลิงก์ให้แล้ว กดคัดลอก'}
  setTimeout(()=>copy.textContent='คัดลอกลิงก์',2500)
 },'alt')
 btn(two,'ขยายขึ้นจอ',()=>{
  const d=el(document.body,'dialog',null,'wide'),b=el(d,'div',null,'stack big-code')
  d.setAttribute('aria-label','รหัสห้องขนาดใหญ่')
  el(b,'h2','สแกนเพื่อเข้าห้อง');qr(b);el(b,'strong',s.code,'code');el(b,'a',link()).href=link()
  btn(b,'ปิด',()=>d.close(),'alt');d.onclose=()=>d.remove();d.showModal()
 },'alt')
}

// 2 กติกา: เปลี่ยนแล้วบันทึกให้เอง
function change(values){
 Object.assign(edits,values);clearTimeout(editTimer);editTimer=setTimeout(flush,450);saved('กำลังบันทึก')
}
function flush(){
 clearTimeout(editTimer)
 if(!Object.keys(edits).length)return
 const value=edits;edits={};send('settings',{value})
}
const settingOf=k=>edits[k]??s.settings[k]
function saved(t){if(ui.saved)ui.saved.textContent=t}
function rules(parent){
 const box=el(parent,'section',null,'panel stack'),top=el(box,'div',null,'row');head(top,2,'เลือกกติกา')
 ui.saved=el(top,'small','บันทึกให้เอง');ui.saved.setAttribute('role','status')
 const wrap=el(box,'div',null,'stack'),more=el(box,'details');el(more,'summary','ตั้งค่าละเอียด')
 const fine=el(more,'div',null,'grid')
 ui.rules={wrap,fine,num:{}}
 const set=(label,hint)=>{const r=el(wrap,'div',null,'set');el(r,'b',label);return [r,()=>hint&&el(r,'small',hint)]}
 const [a]=set('แข่งแบบ')
 seg(a,'mode','แข่งแบบ',[['solo','เดี่ยว'],['team','ทีม']],s.settings.mode,v=>{
  const go=()=>change({mode:v})
  if(v==='solo'&&s.shops.length)ask('เปลี่ยนเป็นแข่งเดี่ยว?','ทีมที่ตั้งไว้จะถูกยกเลิก ทุกคนได้ร้านของตัวเอง','เปลี่ยนเป็นเดี่ยว',go)
  else go()
  if(v==='solo')syncRules()
 })
 ui.modeHint=el(a,'small')
 const [b]=set('คนต่อทีม');ui.rules.size=b
 seg(b,'teamSize','คนต่อทีม',[2,3,4,5].map(n=>[n,n]),s.settings.teamSize,v=>change({teamSize:+v}))
 el(b,'small','แต่ละทีมดูแลร้านเดียวกัน แบ่งหน้าที่กันเอง')
 const [c]=set('เล่นกี่วัน')
 number(c,'rounds','จำนวนวัน',3,30,1)
 ui.length=el(c,'small')
 const [d]=set('จังหวะเกม')
 seg(d,'pace','จังหวะเกม',Object.entries(paces).map(([k,[t]])=>[k,t]),'',v=>{change(paces[v][1]);syncRules()})
 ui.pace=el(d,'small')
 const field=(k,label,min,max,by,hint)=>{const l=el(fine,'div',null,'field');el(l,'b',label);number(l,k,label,min,max,by);if(hint)el(l,'small',hint)}
 field('planSec','เวลาสั่งของและตั้งราคา (วินาที)',30,600,10)
 field('eventSec','เวลาตอบเหตุการณ์ (วินาที)',15,180,5)
 field('resultSec','เวลาดูผล (วินาที)',10,180,5)
 field('startCash','เงินเริ่มต้น (บาท)',2000,10000,500)
 field('rentPerDay','ค่าเช่าต่อวัน (บาท)',0,1000,20)
 field('wagePerDay','ค่าแรงต่อวัน (บาท)',0,1000,20)
 field('eventChance','โอกาสเกิดเหตุการณ์ (%)',0,100,10,'ใช้กับวันที่ไม่ได้เลือกเหตุการณ์ไว้')
 const e=el(fine,'div',null,'field');el(e,'b','แสดงอันดับ')
 seg(e,'boardVisible','แสดงอันดับ',[['every','ทุกวัน'],['end','ตอนจบ']],s.settings.boardVisible,v=>change({boardVisible:v}))
 const f=el(fine,'div',null,'field');el(f,'b','เมื่อทุกร้านส่งครบ')
 seg(f,'earlyAdvance','เมื่อทุกร้านส่งครบ',[[true,'ไปต่อเลย'],[false,'รอหมดเวลา']],s.settings.earlyAdvance,v=>change({earlyAdvance:v==='true'}))
 syncRules()
}
function number(parent,k,label,min,max,by){
 const i=ui.rules.num[k]=U.stepper(parent,'p-price',label,{min,max,step:1,inputMode:'numeric'},by);i.id=k
 i.addEventListener('input',()=>{
  if(!i.validity.valid){saved('ใส่ '+fmt(min)+' ถึง '+fmt(max));return}
  change({[k]:k==='eventChance'?+i.value/100:+i.value});syncRules()
 })
 i.onblur=()=>{if(!i.validity.valid){syncRules();saved('บันทึกให้เอง')}}
 return i
}
function syncRules(){
 if(!ui.rules)return
 for(const [k,i] of Object.entries(ui.rules.num)){
  const v=String(k==='eventChance'?Math.round(settingOf(k)*100):settingOf(k))
  if(i!==document.activeElement&&i.value!==v)i.value=v
 }
 const team=settingOf('mode')==='team',plan=settingOf('planSec'),event=settingOf('eventSec'),result=settingOf('resultSec')
 ui.rules.size.hidden=!team
 ui.modeHint.textContent=team?'ผู้เล่นเลือกทีมและหน้าที่เองตอนรอเริ่ม':'ทุกคนมีร้านของตัวเอง'
 for(const k of ['mode','teamSize','boardVisible','earlyAdvance'])for(const i of document.getElementsByName(k))i.checked=i.value===String(settingOf(k))
 for(const i of document.getElementsByName('pace'))i.checked=Object.entries(paces[i.value][1]).every(([k,v])=>settingOf(k)===v)
 ui.pace.textContent='คิดแผน '+mins(plan)+' ตอบเหตุการณ์ '+mins(event)+' ดูผล '+mins(result)
 ui.length.textContent='ทั้งเกมไม่เกิน '+fmt(Math.ceil(settingOf('rounds')*(plan+event+result)/60))+' นาที ส่งครบก่อนก็เร็วขึ้น'
}

// 3 แผนลับ
const normal=C.presets.find(p=>p.id==='normal')
const planned=n=>s.conditions?.[n]
function pack(p,how){
 return {presetId:p.id,reveal:how,title:p.title,news:how==='hint'&&p.hint?p.hint:p.news,event:p.event||'random',rentMult:p.rentMult??1,wageMult:p.wageMult??1,demand:{...p.demand},cost:{...p.cost}}
}
function save(n,value){
 if(send('condition',{round:n,value})){saving={n,value};if(ui.say)ui.say.textContent='กำลังบันทึก'}
}
function secret(parent){
 ui.secret=el(parent,'section',null,'panel stack');drawSecret()
}
function drawSecret(){
 const box=ui.secret,lobby=s.phase==='lobby',last=s.settings.rounds
 if(!box)return
 box.replaceChildren();ui.strip=ui.cards=ui.say=null
 const top=el(box,'div',null,'row');head(top,lobby?3:0,lobby?'วางแผนแต่ละวัน (ไม่ทำก็ได้)':'แผนลับของคนจัด')
 if(!open){
  el(box,'p',lobby?'กำหนดได้ว่าวันไหนหวัดระบาด คู่แข่งลดราคา หรือฝนตก ถ้าไม่ตั้ง เกมสุ่มเหตุการณ์ให้':'ดูเหตุการณ์ของวันนี้และเปลี่ยนแผนวันที่ยังมาไม่ถึง')
  btn(box,'เปิดแผนลับ',()=>{open=true;day=Math.min(s.round+1,last);drawSecret();people(true);if(s.phase!=='lobby')box.scrollIntoView({block:'start'})},'alt')
  el(box,'small','แผนนี้เป็นความลับ ถ้ากำลังฉายจออยู่ ให้หยุดฉายก่อนเปิด')
  return
 }
 btn(top,'ปิดแผนลับ',()=>{open=false;drawSecret();people(true)},'alt')
 if(!lobby)note(box,'ic_flag','วันนี้: '+(planned(s.round)?.title||'วันปกติ'),'เหตุการณ์กลางวัน: '+(s.plannedEvent||'ไม่มี'))
 if(s.round>=last){el(box,'p','ถึงวันสุดท้ายแล้ว ไม่มีวันให้วางแผนต่อ');return}
 day=Math.min(last,Math.max(day,s.round+1))
 const strip=ui.strip=el(box,'div',null,'days');strip.setAttribute('role','group');strip.setAttribute('aria-label','เลือกวัน')
 for(let n=s.round+1;n<=last;n++){
  const b=btn(strip,null,()=>{day=n;drawDay();marks()});b.dataset.n=n;el(b,'b','วันที่ '+n);el(b,'small')
 }
 const row=el(box,'div',null,'row wrap')
 ui.say=el(row,'small','แตะเลือกแล้วบันทึกให้เอง');ui.say.setAttribute('role','status')
 btn(row,'สุ่มแผนทุกวันที่เหลือ',()=>{
  const go=()=>{
   const deck=C.presets.filter(p=>p!==normal).map(p=>[Math.random(),p]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),how=Object.keys(reveals)
   for(let n=s.round+1,i=0;n<=s.settings.rounds;n++,i++)save(n,i%3===0?null:pack(deck[i%deck.length],how[Math.floor(Math.random()*3)]))
  }
  const any=Object.keys(s.conditions||{}).some(n=>+n>s.round)
  if(any)ask('สุ่มแผนใหม่ทั้งหมด?','แผนของวันที่ยังมาไม่ถึงจะถูกแทนที่','สุ่มใหม่',go);else go()
 },'link')
 ui.day=el(box,'div',null,'stack');drawDay();marks()
}
function marks(){
 if(!ui.strip)return
 for(const b of ui.strip.children){
  const n=+b.dataset.n,t=planned(n)?.title||'วันปกติ'
  b.setAttribute('aria-pressed',n===day);b.lastChild.textContent=t;b.title=t
 }
 const c=planned(day),id=c?c.presetId:'normal'
 for(const b of ui.cards?.children||[])b.setAttribute('aria-pressed',b.dataset.id===id)
 if(ui.preview){
  const how=c?.reveal||reveal[day]||'announce'
  ui.preview.textContent=!c?'วันปกติไม่มีข่าวตอนเช้า เลือกวันพิเศษด้านล่างได้':how==='surprise'?'ผู้เล่นจะยังไม่เห็นอะไรในตอนเช้า ทุนของสินค้าเป็นราคาใหม่ตั้งแต่เช้าเสมอ':'ผู้เล่นจะเห็นตอนเช้า: “'+(how==='announce'?c.title+' ':'')+c.news+'”'
  for(const i of document.getElementsByName('reveal'))i.checked=i.value===how
 }
}
function drawDay(){
 const at=ui.day,n=day,current=planned(n);at.replaceChildren()
 el(at,'h3','วันที่ '+n+' ให้เป็นวันแบบไหน')
 const r=ui.reveal=el(at,'div',null,'set');el(r,'b','บอกผู้เล่นอย่างไร')
 seg(r,'reveal','บอกผู้เล่นอย่างไร',Object.entries(reveals).map(([k,[t]])=>[k,t]),current?.reveal,v=>{
  reveal[n]=v
  const c=planned(n);if(!c)return marks()
  const p=C.presets.find(x=>x.id===c.presetId),own=!p||![p.news,p.hint].includes(c.news)
  save(n,{...c,reveal:v,news:own?c.news:v==='hint'?p.hint:p.news})
 })
 ui.preview=el(at,'p',null,'small soft')
 ui.cards=el(at,'div',null,'cards')
 for(const p of C.presets){
  const b=btn(ui.cards,null,()=>{
   const how=reveal[n]||planned(n)?.reveal||'announce'
   save(n,p===normal?null:pack(p,how))
  },'card')
  b.dataset.id=p.id;icon(b,p.sprite)
  const t=el(b,'span');el(t,'b',p.title);el(t,'small',p.summary)
 }
 const more=el(at,'details');el(more,'summary','ปรับตัวเลขเอง')
 more.ontoggle=()=>{if(more.open&&more.children.length===1)custom(more,n)}
}
function custom(parent,n){
 const c=planned(n)||{...pack(normal,'announce')},f=el(parent,'form',null,'stack'),num={}
 const text=(label,v,max)=>{const l=el(f,'label',label),i=el(l,'input');Object.assign(i,{value:v||'',maxLength:max,required:true});return i}
 const title=text('ชื่อวัน',c.title,60),news=text('ข่าวที่ผู้เล่นเห็น',c.news,180)
 const l=el(f,'label','เหตุการณ์กลางวัน'),pick=el(l,'select')
 for(const [v,t] of [['random','สุ่มให้'],['none','ไม่มี'],...Object.entries(C.eventNames)])pick.add(new Option(t,v))
 pick.value=c.event||'random'
 el(f,'p','ใส่เป็นเท่าของวันปกติ: 1 เท่าเดิม, 2 สองเท่า, 0.5 ครึ่งเดียว','small soft')
 const table=el(f,'table'),tr=el(el(table,'thead'),'tr'),body=el(table,'tbody')
 for(const t of ['รายการ','คนซื้อ','ทุน'])el(tr,'th',t).scope='col'
 const cell=(r,k,label,v,min,max)=>{const i=num[k]=el(el(r,'td'),'input');Object.assign(i,{type:'number',min,max,step:'any',required:true,value:v??1,inputMode:'decimal'});i.setAttribute('aria-label',label)}
 for(const p of [{id:'all',name:'ทุกสินค้า'},...RX_CONTENT.products]){
  const r=el(body,'tr');el(r,'td',p.name)
  cell(r,'demand.'+p.id,'คนซื้อ '+p.name,c.demand?.[p.id],.3,3);cell(r,'cost.'+p.id,'ทุน '+p.name,c.cost?.[p.id],.5,2)
 }
 const pair=el(f,'div',null,'pair')
 for(const [k,t] of [['rentMult','ค่าเช่า (เท่า)'],['wageMult','ค่าแรง (เท่า)']]){
  const i=num[k]=el(el(pair,'label',t),'input');Object.assign(i,{type:'number',min:0,max:3,step:'any',required:true,value:c[k]??1,inputMode:'decimal'})
 }
 el(f,'button','บันทึกวันที่ '+n,'alt')
 f.onsubmit=e=>{
  e.preventDefault()
  const v={presetId:null,reveal:planned(n)?.reveal||reveal[n]||'announce',title:title.value.trim(),news:news.value.trim(),event:pick.value,rentMult:+num.rentMult.value,wageMult:+num.wageMult.value,demand:{},cost:{}}
  for(const [k,i] of Object.entries(num)){const [a,id]=k.split('.');if(id&&+i.value!==1)v[a][id]=+i.value}
  save(n,v)
 }
}

// ผู้เล่นและร้าน
const ranked=()=>[...s.shops].sort((a,b)=>b.total-a.total||b.profit-a.profit).map((x,i)=>({...x,rank:i+1}))
const sentIn=x=>s.phase==='plan'?x.submitted.order&&x.submitted.price:x.submitted.event
function crowd(parent){
 const box=el(parent,'section',null,'panel stack'),lobby=s.phase==='lobby'
 if(lobby){tab='players';ui.crowd=el(box,'h2')}
 else{
  const bar=el(box,'div',null,'tabs')
  ui.tabs=Object.fromEntries([['shops','ร้าน'],['players','ผู้เล่น']].map(([k,t])=>[k,btn(bar,t,()=>{tab=k;people(true)})]))
 }
 ui.search=el(box,'input');Object.assign(ui.search,{type:'search',placeholder:'ค้นหาชื่อ',value:query})
 ui.search.setAttribute('aria-label','ค้นหาชื่อ')
 ui.search.oninput=()=>{query=ui.search.value.trim().toLowerCase();people(true)}
 ui.people=el(box,'div',null,'people'+(lobby?'':' shops'));ui.people.tabIndex=0
}
function people(force){
 if(!ui.people)return
 const players=tab==='players',names=new Map(s.shops.map(x=>[x.id,x.name])),end=s.phase==='finished'
 const hide=!open&&s.settings.boardVisible==='end'&&!end,list=players?s.players:hide?s.shops:ranked()
 const next=JSON.stringify([tab,s.phase,hide,list.map(x=>players?[x.id,x.name,x.online,x.teamId,x.roles]:[x.id,x.name,x.online,x.closed,x.total,x.submitted])])
 if(next===ui.stamp&&!force)return
 ui.stamp=next
 if(ui.crowd)ui.crowd.textContent='ผู้เล่น '+s.players.length+' คน'
 if(ui.tabs)for(const [k,b] of Object.entries(ui.tabs)){b.setAttribute('aria-pressed',k===tab);b.textContent=(k==='shops'?'ร้าน ':'ผู้เล่น ')+s[k].length}
 ui.search.hidden=list.length<8&&!query
 const frag=document.createDocumentFragment()
 for(const x of list){
  if(query&&!x.name.toLowerCase().includes(query))continue
  const r=el(frag,'div',null,'who'),t=el(r,'div')
  el(t,'b',(players||hide?'':x.rank+'. ')+x.name)
  if(players){
   const team=s.settings.mode==='team'
   if(team)el(t,'small',x.teamId?'ทีม '+names.get(x.teamId)+(x.roles.length?': '+x.roles.map(k=>roles[k]).join(', '):''):'ยังไม่มีทีม',x.teamId?'':'warn')
   if(!x.online&&!end)el(r,'span','หลุดอยู่','chip bad')
   if(!end)btn(r,'นำออก',()=>ask('นำ '+x.name+' ออกจากห้อง?','ผู้เล่นคนนี้จะหลุดจากเกมทันที','นำออก',()=>send('kick',{playerId:x.id}),'danger'),'link').setAttribute('aria-label','นำ '+x.name+' ออก')
  }else{
   if(x.closed)el(r,'span','ปิดร้าน','chip bad')
   else if(['plan','event'].includes(s.phase)){const ok=sentIn(x);el(r,'span',ok?'ส่งแล้ว':'รอส่ง','chip '+(ok?'good':''))}
   if(!x.online&&!end)el(r,'span','หลุดอยู่','chip bad')
   if(!hide)el(r,'b',fmt(x.total)+' คะแนน')
  }
 }
 if(!frag.childNodes.length)el(frag,'p',query?'ไม่พบชื่อนี้':'ยังไม่มีใครเข้ามา ส่งลิงก์หรือให้สแกน QR ได้เลย','soft')
 ui.people.replaceChildren(frag)
}

// จอใหญ่สำหรับฉาย: มีแค่เวลากับอันดับ
const rest=[...document.querySelectorAll('header,main,footer')]
function showBig(){
 const d=el(document.body,'section',null,'show')
 d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','จอเวลาและอันดับ')
 const at=el(d,'div',null,'when')
 big={d,at,label:el(at,'p'),phase:el(at,'h2'),time:el(at,'div',null,'time'),say:el(at,'p'),rank:el(d,'div',null,'places')}
 btn(d,'ย่อกลับ',hideBig,'alt')
 for(const x of rest)x.inert=true
 big.rank.tabIndex=0;big.rank.focus()
 document.documentElement.requestFullscreen?.().catch(()=>{})
 update()
}
function hideBig(){
 if(!big)return
 big.d.remove();big=null
 for(const x of rest)x.inert=false
 if(document.fullscreenElement)document.exitFullscreen()
 $('big')?.focus()
}
addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)hideBig()})
addEventListener('keydown',e=>{if(e.key==='Escape')hideBig()})
function drawBig(){
 const end=s.phase==='finished',hide=s.settings.boardVisible==='end'&&!end,early=s.round===1&&['plan','event'].includes(s.phase)
 big.label.textContent=end?'ห้อง '+s.code:'วันที่ '+s.round+' จาก '+s.settings.rounds
 big.phase.textContent=phases[s.phase];big.time.hidden=end;big.d.classList.toggle('end',end)
 big.say.textContent=!online?'เน็ตหลุด กำลังต่อใหม่':s.paused?'หยุดเวลาอยู่':''
 const all=hide||early?[]:ranked(),list=all.slice(0,30),next=JSON.stringify([hide,early,all.length,list.map(x=>[x.id,x.name,x.total,x.closed])])
 if(next===big.stamp)return
 big.stamp=next
 const cols=list.length>20?3:list.length>10?2:1
 big.d.classList.toggle('many',cols>1);big.d.classList.toggle('none',!list.length)
 big.d.style.setProperty('--cols',cols);big.d.style.setProperty('--rows',Math.max(5,Math.ceil(list.length/cols)))
 big.rank.replaceChildren()
 if(!list.length){el(big.rank,'p',hide?'อันดับจะเปิดตอนจบเกม':'อันดับแรกจะขึ้นหลังจบวันที่ 1');return}
 const ol=el(big.rank,'ol')
 for(const x of list){const r=el(ol,'li');el(r,'span',x.rank);el(r,'b',x.name+(x.closed?' (ปิดร้าน)':''));el(r,'strong',fmt(x.total))}
 if(all.length>list.length)el(big.rank,'p','แสดง 30 อันดับแรก จาก '+all.length+' ร้าน')
}

// แต่ละช่วงของหน้าจอ
function lobby(){
 const page=el(stage,'div',null,'layout'),main=el(page,'div',null,'stack'),right=el(page,'div',null,'right')
 invite(main);rules(main);secret(main);crowd(right)
 const dock=el(right,'aside',null,'side'),left=el(dock,'div',null,'left')
 el(left,'small','เข้าห้องแล้ว');ui.count=el(left,'b')
 ui.go=btn(dock,'เริ่มเกม',()=>{
  const bad=Object.values(ui.rules.num).find(i=>!i.validity.valid)
  if(bad){bad.closest('details')?.setAttribute('open','');bad.focus();return}
  flush();send('start')
 });ui.go.id='start'
 ui.why=el(dock,'div',null,'say small soft');ui.why.setAttribute('role','status')
}
function playing(){
 const page=el(stage,'div',null,'layout'),main=el(page,'div',null,'stack'),right=el(page,'div',null,'right')
 const b=el(main,'section',null,'board')
 el(b,'p','วันที่ '+s.round+' จาก '+s.settings.rounds);el(b,'h2',phases[s.phase]);ui.time=el(b,'div',null,'time')
 ui.sent=el(b,'p')
 if(s.phase!=='result')ui.meter=el(el(b,'div',null,'meter'),'i')
 btn(b,'ขยายเวลาและอันดับขึ้นจอ',showBig,'alt').id='big'
 crowd(main);secret(main)
 const dock=el(right,'aside',null,'side');el(dock,'h3','คุมเกม','wide')
 const keys=el(dock,'div',null,'keys')
 ui.pause=btn(keys,'',()=>send(s.paused?'resume':'pause'));ui.pause.id='pause'
 btn(keys,'+30 วินาที',()=>send('extend',{sec:30}),'alt').id='extend'
 btn(keys,nextWord[s.phase],()=>{
  const wait=s.shops.filter(x=>!x.closed).length-s.counts.submitted
  if(s.phase==='result'||!wait)send('skip')
  else ask(nextWord[s.phase]+'เลย?','อีก '+wait+' ร้านยังไม่ส่ง เกมจะใช้ค่าที่กรอกไว้ล่าสุด',nextWord[s.phase],()=>send('skip'))
 },'alt').id='skip'
 el(dock,'small','หมดเวลาแล้วเกมไปต่อเอง','wide')
 const box=el(right,'section',null,'panel stack')
 const info=el(box,'div');line(info,'รหัสห้อง',s.code);ui.on=line(info,'ออนไลน์','')
 btn(box,'จบเกมตอนนี้',()=>ask('จบเกมตอนนี้?','ทุกร้านหยุดเล่นทันทีและสรุปอันดับ ย้อนกลับไม่ได้','จบเกม',()=>send('finish'),'danger'),'danger').id='finish'
}
function finished(){
 const page=el(stage,'div',null,'cols two-cols'),box=el(page,'section',null,'panel stack'),top=ranked().slice(0,3)
 el(box,'h2','ผลการแข่งขัน')
 const p=el(box,'div',null,'podium')
 for(const x of top){const d=el(p,'div');if(x.rank===1)icon(d,'ic_trophy',4);el(d,'b',x.name);el(d,'span',fmt(x.total)+' คะแนน','small');el(d,'strong',x.rank)}
 const two=el(box,'div',null,'two')
 btn(two,'ขยายอันดับขึ้นจอ',showBig,'alt').id='big'
 btn(two,'ดาวน์โหลดผล (Excel)',csv,'alt')
 btn(two,'สร้างห้องใหม่',()=>ask('สร้างห้องใหม่?','หน้านี้จะเปลี่ยนไปห้องใหม่ ดาวน์โหลดผลก่อนถ้าอยากเก็บไว้','สร้างห้องใหม่',create)).id='again'
 tab='shops';crowd(page)
}
function csv(){
 const clean=v=>{let t=String(v??'');if(/^[\s\uFEFF]*[=+@-]/.test(t)&&typeof v!=='number')t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
 const data=[['อันดับ','ร้าน','คะแนน','กำไร','เงินสด','ความพอใจ','คะแนนจริยธรรม','สถานะ'],...ranked().map(x=>[x.rank,x.name,x.total,x.profit,x.cash,x.satisfaction,x.ethics,x.closed?'ปิด':'เปิด'])]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(clean).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='Rx-'+s.code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function tick(){
 const at=$('clock');at.replaceChildren()
 const timed=s&&['plan','event','result'].includes(s.phase)
 let part=0,left=0
 if(timed){
  left=Math.max(0,Math.ceil((s.paused?s.remainingMs:deadline-performance.now())/1000))
  const t=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
  el(at,'span',s.paused?'หยุดเวลา':'วันที่ '+s.round);el(at,'b',t)
  part=Math.min(1,left/s.settings[s.phase+'Sec']);if(ui.time)ui.time.textContent=t;if(big)big.time.textContent=t
 }else if(s)el(at,'span',phases[s.phase])
 document.body.classList.toggle('hurry',!!timed&&!s.paused&&left<=10&&s.phase!=='result')
 $('time').style.width=part*100+'%'
}
function render(next){
 const old=s;s=next;deadline=performance.now()+(s.endsAt?s.endsAt-s.now:0)
 welcome.hidden=true;$('where').textContent='ห้อง '+s.code
 if(saving){
  const c=s.conditions[saving.n],v=saving.value
  if(v?c&&c.title===v.title&&c.reveal===v.reveal:!c){if(ui.say)ui.say.textContent='บันทึกวันที่ '+saving.n+' แล้ว ✓';saving=null}
 }
 const now=s.code+s.phase+s.round
 if(now!==stamp){
  if(held){late=true;return}
  if(!old||old.phase==='lobby'||s.phase==='finished')open=false
  if(old?.phase==='lobby'){tab='shops';query=''}
  stamp=now
  const keep=open&&old?.phase!=='lobby'?scrollY:0
  stage.replaceChildren();ui={}
  ;(s.phase==='lobby'?lobby:s.phase==='finished'?finished:playing)()
  scrollTo(0,keep)
 }else{
  if(old.settings.rounds!==s.settings.rounds)drawSecret();else marks()
  if(ui.saved&&!Object.keys(edits).length&&JSON.stringify(old.settings)!==JSON.stringify(s.settings))saved('บันทึกแล้ว ✓')
  syncRules()
 }
 update()
}
function update(){
 if(!s)return
 if(ui.go){
  const lost=s.players.filter(p=>!p.teamId).length
  ui.count.textContent=s.counts.players+' คน'
  ui.go.disabled=!online||!s.counts.shops||!!lost
  ui.why.textContent=!s.counts.players?'รอผู้เล่นเข้าห้องอย่างน้อย 1 คน':lost?'อีก '+lost+' คนยังไม่มีทีม':s.settings.mode==='team'?s.counts.shops+' ทีมพร้อมแล้ว':'พร้อมเริ่ม เข้าเพิ่มหลังเริ่มไม่ได้'
 }
 if(ui.pause){
  const all=s.shops.filter(x=>!x.closed).length
  ui.pause.textContent=s.paused?'เล่นต่อ':'หยุดเวลา';ui.pause.className=s.paused?'':'alt'
  ui.sent.textContent=s.paused?'หยุดเวลาอยู่':s.phase==='result'?'อ่านบัญชีแล้วเตรียมวันถัดไป':'ส่งแล้ว '+s.counts.submitted+' จาก '+all+' ร้าน'
  if(ui.meter)ui.meter.style.width=(all?s.counts.submitted/all*100:0)+'%'
  ui.on.textContent=s.counts.online+' จาก '+s.counts.players+' คน'
 }
 if(!held)people();else late=true
 if(big)drawBig()
 tick()
}
addEventListener('pointerdown',()=>held=true,true)
for(const t of ['pointerup','pointercancel'])addEventListener(t,()=>setTimeout(()=>{held=false;if(late&&s){late=false;render(s)}},0),true)

function connect({code,hostToken}){
 conn?.close();hideBig();s=null;stamp='';open=false;edits={};saving=null;queue.length=0;reveal={};query='';stage.replaceChildren();ui={}
 conn=net.connect({code,as:'host',token:hostToken,onState:render,
  onStatus:v=>{online=v==='online';$('status').textContent=online?'':s?'เน็ตหลุด กำลังต่อใหม่':v==='connecting'?'กำลังเชื่อมต่อ':'';update()},
  onError:e=>{
   err.textContent=e.message;saving=null;if(ui.say)ui.say.textContent='ยังไม่ได้บันทึก'
   if(!s){welcome.hidden=false;$('create').disabled=false;$('status').textContent='';$('where').textContent='Rx Business'}
   else syncRules()
  }
 })
}
async function create(){
 $('create').disabled=true;err.textContent=''
 try{
  const {code,hostToken}=await net.createRoom()
  try{localStorage.setItem(key,JSON.stringify({code,hostToken}))}catch{err.textContent='เครื่องนี้จำห้องไม่ได้ อย่าปิดหรือรีเฟรชหน้านี้'}
  connect({code,hostToken})
 }catch{$('create').disabled=false;err.textContent='สร้างห้องไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง'}
}
$('create').onclick=create
U.world(document.querySelector('.stagepage'),{walk:true})
setInterval(tick,250)
if(!net?.available){$('create').disabled=true;err.textContent='ห้องออนไลน์ยังไม่พร้อม เปิดเกมผ่านลิงก์เว็บ';return}
try{const room=JSON.parse(localStorage.getItem(key));if(room?.code&&room.hostToken){welcome.hidden=true;connect(room)}}catch{}
})()
