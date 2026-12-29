(()=>{
'use strict'
const $=id=>document.getElementById(id),join=$('join'),stage=$('stage'),err=$('error'),P=RX_CONTENT.products
const U=window.RX_UI,{fmt,baht,el,btn,icon,note,line}=U
const roles={order:'สั่งของ',price:'ตั้งราคา',event:'ตอบเหตุการณ์'},pics={order:'ic_cart',price:'ic_tag',event:'ic_noon'}
const jobs={order:'ดูของในร้านและเงินที่เหลือ',price:'เลือกราคาขายของแต่ละอย่าง',event:'เลือกวิธีรับมือเรื่องกลางวัน'}
const labels={lobby:'รอเริ่มเกม',plan:'เหลือเวลา',event:'เหลือเวลา',result:'ไปต่อใน',finished:'จบเกมแล้ว'}
let waiting,state,net,online=false,offset=0,stamp='',timer,pending={},sent={},savedKey
let rows=[],choices=[],dock,tab,crew,crewStamp='',tally,teamName='',held=false,late=false
function get(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function put(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{err.textContent='บันทึกในเครื่องไม่ได้ อย่าปิดหน้านี้'}}
function send(m){err.textContent='';net.send(m)}
function connect(code,name,token){
 if(!/^[A-HJKMNP-Z2-9]{6}$/.test(code)||!name){err.textContent='ตรวจรหัสห้อง 6 ตัวและชื่อเล่น';return}
 net?.close()
 savedKey='rx.player.'+code
 err.textContent='';join.querySelector('button').disabled=true
 net=RX_NET.connect({code,name,token,as:'player',
  onWelcome:m=>{
   put(savedKey,{name,token:m.token});location.hash=code;join.hidden=true
  },
  onStatus:v=>{
   online=v==='online'
   $('where').textContent='ห้อง '+code
   $('status').textContent=online?'':state?'เน็ตหลุด กำลังต่อใหม่':'กำลังเชื่อมต่อ'
   if(!online){join.querySelector('button').disabled=false;pending={...sent,...pending};sent={};stash()}
   sync()
  },
  onError:m=>{
   err.textContent=m.message
   if(!state||m.code==='kicked'||!online){
    net?.close();join.hidden=false;clearWait();stage.replaceChildren();state=dock=null;stamp='';clock()
    $('where').textContent='Rx Business';$('status').textContent=''
    join.querySelector('button').disabled=false;put(savedKey,null)
   }
  },onState:render})
}
const team=()=>state.teams.find(t=>t.id===state.me.teamId)
const lead=r=>team()?.members.filter(q=>q.roles.includes(r)&&(q.online||Date.now()+offset-q.left<15000))||[]
const can=r=>state.me.roles.includes(r)||!lead(r).length
function clock(){
 const at=$('clock'),s=state
 at.replaceChildren()
 let part=0
 if(s){
  const timed=s.paused||s.endsAt,left=Math.max(0,Math.ceil((s.paused?s.remainingMs:s.endsAt-Date.now()-offset)/1000))
  el(at,'span',s.paused?'หยุดเวลา':labels[s.phase])
  if(timed){
   el(at,'b',Math.floor(left/60)+':'+String(left%60).padStart(2,'0'))
   part=Math.min(1,left/s.settings[s.phase+'Sec'])
  }
  document.body.classList.toggle('hurry',!!timed&&!s.paused&&left<=10&&s.phase!=='result')
 }
 $('time').style.width=part*100+'%'
}
function stash(){if(stamp&&savedKey)put(savedKey+'.draft',{stamp,values:{...sent,...pending}})}
function edit(values){
 Object.assign(pending,values);stash()
 clearTimeout(timer);timer=setTimeout(flush,600);sync()
}
function flush(){
 clearTimeout(timer);timer=null
 if(!online||!state||state.paused||!Object.keys(pending).length)return
 const m={t:'draft',round:state.round}
 for(const [key,v] of Object.entries(pending)){
  const [k,id]=key.split('.')
  if(k==='choice')m.choice=v
  else (m[k]??={})[id]=v
 }
 sent={...sent,...pending};pending={};send(m)
}
addEventListener('pagehide',flush)
function value(k){
 const [key,id]=k.split('.'),d=state.shop.draft
 return pending[k]??sent[k]??(id?d[key][id]:d.choice)
}
const change=x=>x>1?'เพิ่ม '+Math.round((x-1)*100)+'%':'ลด '+Math.round((1-x)*100)+'%'
function condition(p){
 const c=state.condition
 if(!c?.news&&!(state.phase==='event'&&c?.title))return
 const n=note(p,'ic_flag',c.title?'วันนี้: '+c.title:'ข่าวลือวันนี้',c.news)
 if(state.phase==='plan')el(n.lastChild,'small','ป้าย "พอขาย" คิดจากวันปกติ อ่านข่าวแล้วเผื่อจำนวนเอง')
 if(!c.title)return
 const list=[['ค่าเช่า',c.rentMult],['ค่าแรง',c.wageMult]]
 for(const [map,label] of [[c.demand,'คนซื้อ'],[c.cost,'ทุน']])for(const [k,x] of Object.entries(map||{}))list.push([label+(k==='all'?'ทุกอย่าง':P.find(p=>p.id===k)?.name||'ทุกอย่าง'),x])
 const chips=el(n.lastChild,'div',null,'chips')
 for(const [label,x] of list)if(x&&x!==1)el(chips,'span',label+' '+change(x),'chip')
}
// ทีม: วาดใหม่เฉพาะส่วนนี้เมื่อคนในทีมเปลี่ยน
function people(force){
 if(!crew||!state||state.settings.mode!=='team')return
 const s=state,own=team(),next=JSON.stringify([s.me.teamId,s.me.roles,s.phase,s.teams.map(t=>[t.id,t.name,t.members.map(q=>[q.name,q.roles,q.online])])])
 if(next===crewStamp&&!force)return
 crewStamp=next
 const focus=document.activeElement?.id,cursor=focus==='teamName'?$('teamName').selectionStart:0
 const open=$('others')?.open
 crew.replaceChildren()
 const lobby=s.phase==='lobby'
 if(own){
  el(crew,'h2','ทีม '+own.name)
  const list=el(crew,'div',null,'mates')
  for(const q of own.members){
   const d=el(list,'div',null,'mate')
   el(d,'b',q.name+(q.id===s.me.id?' (คุณ)':''))
   if(!q.online)el(d,'span','หลุดอยู่','chip bad')
   for(const r of q.roles)el(d,'span',roles[r],'chip good')
   if(!q.roles.length)el(d,'span','ยังไม่เลือกหน้าที่','chip')
  }
  el(crew,'h3',lobby?'คุณจะดูแลเรื่องไหน':'หน้าที่ของคุณวันถัดไป')
  for(const r in roles){
   const l=el(crew,'label',null,'role'),i=el(l,'input')
   i.type='checkbox';i.id='role-'+r;i.checked=s.me.roles.includes(r)
   icon(l,pics[r]);const t=el(l,'span',roles[r]);el(t,'small',jobs[r])
   i.onchange=()=>{
    const picked=Object.keys(roles).filter(k=>$('role-'+k).checked)
    send({t:'roles',roles:picked})
   }
  }
  const free=Object.keys(roles).filter(r=>!own.members.some(q=>q.roles.includes(r)))
  el(crew,'small',free.length?'ยังไม่มีคนดูแล: '+free.map(r=>roles[r]).join(', ')+' ถ้าเริ่มแล้วยังว่าง ทุกคนในทีมช่วยทำได้':'มีคนดูแลครบทุกหน้าที่แล้ว เลือกได้หลายหน้าที่')
 }else{
  el(crew,'h2','เลือกทีมของคุณ')
  el(crew,'p',lobby?'เข้าทีมที่ยังว่าง หรือตั้งทีมใหม่แล้วให้เพื่อนเข้ามา':'เกมเริ่มแล้ว เข้าทีมที่ยังว่างเพื่อเล่นต่อได้')
 }
 let at=crew
 if(own){
  if(!lobby)return
  at=el(crew,'details');at.id='others';at.open=!!open;el(at,'summary','เปลี่ยนทีม');at=el(at,'div',null,'stack')
 }
 const others=s.teams.filter(t=>t!==own)
 if(others.length){
  const list=el(at,'div',null,'teams')
  for(const t of others){
   const d=el(list,'div',null,'team'),info=el(d,'div')
   el(info,'b',t.name);el(info,'small',t.members.length+' จาก '+s.settings.teamSize+' คน: '+t.members.map(q=>q.name).join(', '))
   const b=btn(d,t.full?'เต็มแล้ว':'เข้าทีม',()=>send({t:'team.join',teamId:t.id}),'alt')
   b.id='join-'+t.id;b.disabled=t.full;b.setAttribute('aria-label',b.textContent+' '+t.name)
  }
 }else if(!own&&!lobby)el(at,'p','ยังไม่มีทีม')
 if(lobby){
  const make=el(at,'form',null,'make'),l=el(make,'label','ชื่อทีมใหม่'),i=el(l,'input')
  Object.assign(i,{id:'teamName',maxLength:20,required:true,autocomplete:'off',value:teamName})
  i.oninput=()=>teamName=i.value
  const b=el(make,'button','ตั้งทีม',others.length||own?'alt':'');b.id='makeTeam'
  make.onsubmit=e=>{e.preventDefault();if(teamName.trim()){send({t:'team.create',name:teamName.trim()});teamName=''}}
 }
 if(focus&&crew.contains($(focus))){
  $(focus).focus({preventScroll:true})
  if(focus==='teamName')$(focus).setSelectionRange(cursor,cursor)
 }
}
function lobby(){
 const s=state,{page,col:grid,spot}=U.stage(stage),box=el(grid,'section',null,'panel stack')
 spot()
 if(s.settings.mode==='team')crew=box
 else{
  el(box,'h2','พร้อมแล้ว '+s.me.name)
  el(box,'p','รอคนจัดกดเริ่มเกม หน้านี้จะเปลี่ยนให้เอง')
  note(box,'ic_bulb','ระหว่างรอ','ลองฝึกบริหารร้าน 1 วันก่อนได้ เปิดเป็นอีกหน้า แล้วกลับมาหน้านี้')
 }
 const side=el(grid,'section',null,'panel stack')
 el(side,'h2','เกมนี้เล่นอย่างไร')
 const k=s.settings,info=el(side,'div'),time=n=>n<60?n+' วินาที':fmt(n/60)+' นาที'
 line(info,'จำนวนวัน',k.rounds+' วัน')
 line(info,'เงินเริ่มต้น',baht(k.startCash))
 line(info,'เวลาสั่งของและตั้งราคา',time(k.planSec))
 line(info,'เวลาตอบเหตุการณ์',time(k.eventSec))
 line(info,'ลูกค้า',k.compete?'ทุกร้านแย่งกัน':'แต่ละร้านมีของตัวเอง')
 tally=line(info,'คนในห้องตอนนี้','')
 const ready=s.settings.mode==='team'?side:box
 btn(ready,'อ่านวิธีเล่น',()=>U.help(true,k.compete),'alt')
 const a=el(ready,'a',localStorage.getItem('rx.tutorial.done')?'ฝึกเล่นอีกรอบ':'เพิ่งเคยเล่น? ฝึกก่อน 3 นาที','button alt');a.href='index.html#tutorial';a.target='_blank'
 U.world(page,{walk:true})
}
function menu(){
 const d=el(document.body,'dialog'),box=el(d,'div',null,'stack')
 d.setAttribute('aria-label','เมนู')
 el(box,'h2',state.shop?.name||state.me.name)
 const info=el(box,'div');line(info,'รหัสห้อง',state.code)
 if(state.shop?.engineState.debt)line(info,'หนี้',baht(state.shop.engineState.debt))
 btn(box,'เล่นต่อ',()=>d.close())
 btn(box,'วิธีเล่น',()=>{d.close();U.help(true,state.settings.compete)},'alt')
 btn(box,'ออกไปหน้าแรก',()=>{flush();location.href='index.html'},'alt')
 el(box,'small','เปิดห้องเดิมจากเครื่องนี้ จะกลับเข้าร้านเดิมให้เอง')
 d.onclose=()=>d.remove()
 d.onclick=e=>{if(e.target===d)d.close()}
 d.showModal()
}
const pct=n=>fmt(Math.round(n*1000)/10)+'%'
// ราคาที่แต่ละร้านขายเมื่อวาน ร้านเราอยู่ช่องแรกเสมอ
function rivals(){
 const m=state.market,shops=[...m.list].sort((a,b)=>!!b.me-!!a.me||a.rank-b.rank)
 const d=el(document.body,'dialog',null,'rivals'),box=el(d,'div',null,'stack')
 d.setAttribute('aria-label','ร้านคู่แข่ง')
 el(box,'h2','ราคาและส่วนแบ่งตลาดเมื่อวาน')
 el(box,'p',(m.shops>m.list.length?'แสดงร้านคุณและ 10 ร้านที่ขายได้มากที่สุด จาก '+m.shops+' ร้าน ':'')+'ช่องสีเขียวคือราคาถูกที่สุดในตารางนี้ วันนี้แต่ละร้านอาจเปลี่ยนราคาอีก','small soft')
 const wrap=el(box,'div',null,'scroll');wrap.tabIndex=0
 const table=el(wrap,'table'),tr=el(el(table,'thead'),'tr'),body=el(table,'tbody')
 el(tr,'th','สินค้า').scope='col'
 for(const x of shops){const th=el(tr,'th',null,x.me?'mine':'');th.scope='col';el(th,'b',x.me?'ร้านคุณ':x.name);if(x.closed)el(th,'small','ปิดร้านแล้ว')}
 const row=(name,values,mark)=>{const r=el(body,'tr'),h=el(r,'th',name);h.scope='row';values.forEach((v,i)=>el(r,'td',v,[shops[i].me?'mine':'',mark?.(i)?'low':''].join(' ').trim()));return r}
 row('ส่วนแบ่งตลาด',shops.map(x=>pct(x.share))).className='sum'
 for(const [i,p] of P.entries()){const v=shops.map(x=>x.prices[i]),low=Math.min(...v);row(p.name,v.map(baht),i=>v[i]===low&&Math.max(...v)>low)}
 btn(box,'ปิด',()=>d.close())
 d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()}
 d.showModal()
}
function marketShare(parent){
 const s=state,m=s.market,own=m.list.find(x=>x.me),r=s.shop.report,end=s.phase==='finished'
 const box=el(parent,'section',null,'panel stack share');box.id='share'
 const top=el(box,'div');el(top,'h2',end?'ส่วนแบ่งตลาดทั้งเกม':'ส่วนแบ่งตลาดวันนี้')
 el(top,'div',own?pct(own.share):'0%','big');el(top,'small',(own?'อันดับ '+own.rank+' จาก '+m.shops+' ร้าน ':'')+'ถ้าแบ่งเท่ากันได้ร้านละ '+pct(1/m.shops))
 if(!end&&own&&r){
  const n=r.swing
  note(box,n<0?'ic_warn':'ic_flag',n>0?'ดึงลูกค้ามาได้เพิ่ม '+fmt(n)+' ชิ้น':n<0?'เสียลูกค้าให้ร้านอื่น '+fmt(-n)+' ชิ้น':'ลูกค้าไม่เพิ่มไม่ลดจากการแข่ง',
   n>0?'ราคาหรือความพอใจของร้านคุณดีกว่าค่าเฉลี่ยของตลาด':n<0?'ร้านอื่นถูกกว่าหรือลูกค้าพอใจกว่าโดยเฉลี่ย เช้าหน้าเทียบราคาก่อนตั้งราคาใหม่':'ราคาและความพอใจของร้านคุณใกล้เคียงกับตลาด')
  if(r.walk)el(box,'p','ขายได้เพิ่มอีก '+fmt(r.walk)+' ชิ้นให้ลูกค้าที่ร้านอื่นของหมด')
  if(r.missing)el(box,'p','ของคุณขาด '+fmt(r.missing)+' ชิ้น ลูกค้าส่วนใหญ่เดินไปร้านอื่น')
 }
 const list=el(box,'div'),most=m.list[0].share||1
 for(const x of m.list.filter(x=>x.rank<=5||x===own)){
  const me=x===own,d=el(list,'div',null,'bar'+(me?' me':''))
  el(d,'span',x.rank+'. '+x.name+(me?' (คุณ)':''));el(d,'b',pct(x.share));el(el(d,'div',null,'meter'),'i').style.width=x.share/most*100+'%'
 }
}
function plan(view){
 const s=state.shop.engineState,k=state.settings,c=state.condition,prev=state.shop.report
 const fixed=Math.round(k.rentPerDay*(c?.rentMult||1)+k.wagePerDay*(c?.wageMult||1))
 const page=el(view,'div',null,'layout'),box=el(page,'section',null,'panel stack')
 const head=el(box,'div',null,'row'),title=el(head,'h2')
 if(state.market)btn(head,'ดูร้านคู่แข่ง',rivals,'alt').id='rivals'
 const list=el(document.createDocumentFragment(),'div',null,'items')
 tab=U.tabs(box,list,[['order',pics.order,roles.order],['price',pics.price,roles.price]],id=>{
  title.textContent=id==='order'?'วันนี้จะสั่งอะไรเพิ่ม':'วันนี้จะขายราคาเท่าไร'
  sync()
 })
 for(const r of ['order','price'])el(tab.keys[r],'b','','ok')
 const keeper=el(box,'p',null,'small soft')
 box.append(list)
 rows=P.map(p=>U.item(list,p,{lots:s.lots[p.id],day:s.day,prev:prev?.rows.find(v=>v.id===p.id),cost:state.costs[p.id],rival:state.market?.rivals[P.indexOf(p)]}))
 for(const r of rows)for(const f of ['order','price']){
  const i=r[f],key=f+'s.'+r.p.id
  i.addEventListener('input',()=>{if(i.validity.valid)edit({[key]:+i.value});else r.update()})
  i.onblur=()=>{if(!i.validity.valid&&state?.phase==='plan'){i.value=value(key);r.update()}}
 }
 dock=side(page);U.world(el(dock.box,'div',null,'mini'),{people:1})
 Object.assign(dock,{keeper,fixed,list})
 tab.pick(can('order')||!can('price')?'order':'price')
}
function side(page){
 const box=el(page,'aside',null,'side'),d={box}
 box.id='send'
 if(state.phase==='plan'){
  el(box,'h3','เงินของร้านวันนี้','wide')
  const sums=el(box,'div',null,'wide')
  line(sums,'เงินสดตอนนี้',baht(state.shop.engineState.cash))
  d.spend=line(sums,'ค่าของที่สั่ง','')
  d.fixedLine=line(sums,'ค่าเช่าและค่าแรงเย็นนี้','')
  const left=el(box,'div',null,'left');el(left,'small','เหลือหลังสั่งของ')
  d.left=el(left,'b')
 }else{
  const left=el(box,'div',null,'left');el(left,'small','คำตอบของร้าน')
  d.pick=el(left,'div')
 }
 d.go=btn(box,'',()=>{});d.go.id='go'
 d.say=el(box,'div',null,'say');d.say.role='status'
 return d
}
const duties=phase=>phase==='plan'?['order','price']:['event']
function confirmed(role){
 const prefix=role==='event'?'choice':role+'s.'
 return state.shop.submitted[role]&&!Object.keys({...sent,...pending}).some(k=>k.startsWith(prefix))
}
function shouldWait(){
 const {phase,shop,event}=state
 return !!shop&&!shop.engineState?.closed&&(phase==='plan'||(phase==='event'&&!!event))&&duties(phase).every(confirmed)
}
function clearWait(){
 waiting?.scene?.dispose()
 waiting=null
}
function waitScene(){
 const {page,sign,spot}=U.stage(stage,'full')
 page.classList.add('waiting')
 const header=el(sign,'div',null,'row')
 el(header,'h2','วันที่ '+state.round+(state.phase==='plan'?' ส่งแผนแล้ว':' ส่งคำตอบแล้ว'))
 btn(header,'เมนู',menu,'alt')
 const message=el(sign,'p')
 message.role='status'
 const edit=btn(sign,'ถอนการยืนยันเพื่อแก้ไข',()=>{
  send({t:'submit',round:state.round,phase:state.phase,on:false})
 },'alt')
 edit.id='undoSubmit'
 if(state.phase==='plan'&&P.reduce((sum,p)=>sum+state.costs[p.id]*value('orders.'+p.id),0)>state.shop.engineState.cash)
  el(sign,'small','เงินไม่พอ ของรายการท้ายจะไม่ได้รับ','warn')
 spot()
 waiting={message,edit,scene:U.world(page,{queue:true,lamps:false})}
}
function sync(){
 if(waiting){
  const {message,edit,scene}=waiting
  const text=!online?'ร้านคุณส่งแล้ว กำลังเชื่อมต่อใหม่':state.paused?'คนจัดหยุดเวลาไว้':state.settings.earlyAdvance?'รอร้านอื่นส่งครบหรือหมดเวลา':'ห้องนี้รอจนหมดเวลา'
  if(message.textContent!==text)message.textContent=text
  edit.hidden=!duties(state.phase).some(can)
  edit.disabled=!online||state.paused
  scene?.pause(state.paused||!online)
  return
 }
 if(!dock||!state?.shop)return
 const {shop,phase,paused}=state,group=state.settings.mode==='team'
 for(const r of rows){
  for(const f of ['order','price']){
   const v=String(value(f+'s.'+r.p.id)),i=r[f]
   if(i!==document.activeElement&&i.value!==v)i.value=v
   const off=paused||!can(f)
   if(i.disabled!==off)i.lock(off)
  }
  r.update()
 }
 const pick=value('choice')
 choices.forEach((b,i)=>{b.disabled=paused||!can('event');b.setAttribute('aria-pressed',i===pick)})
 const relevant=duties(phase),mine=relevant.filter(can),done=confirmed
 const mineDone=mine.length>0&&mine.every(done),rest=relevant.filter(r=>!done(r))
 let over=false
 if(phase==='plan'){
  const cash=shop.engineState.cash,cost=P.reduce((n,x)=>n+state.costs[x.id]*value('orders.'+x.id),0)
  over=cost>cash
  dock.left.textContent=baht(cash-cost);dock.left.className=over?'down':''
  dock.spend.textContent=baht(-cost);dock.fixedLine.textContent=baht(-dock.fixed)
  for(const r of relevant){const b=tab.keys[r];b.querySelector('.ok').textContent=done(r)?'✓':'';b.title=done(r)?'ส่งแล้ว':''}
  const now=dock.list.dataset.tab,who=lead(now)
  dock.keeper.textContent=!group?'':state.me.roles.includes(now)?'หน้าที่ของคุณ':who.length?who.map(q=>q.name).join(', ')+' ดูแลส่วนนี้ คุณดูได้แต่แก้ไม่ได้':'ยังไม่มีคนดูแลส่วนนี้ คุณช่วยได้'
  dock.keeper.hidden=!group
 }else dock.pick.textContent=pick<0?'ยังไม่ได้เลือก':state.event.choices[pick]?.label||''
 dock.go.textContent=!mine.length?'รอเพื่อนในทีม':mineDone?'ส่งแล้ว กดเพื่อแก้':phase==='plan'?'ส่งแผนวันนี้':'ยืนยันคำตอบ'
 dock.go.className=mineDone?'alt':''
 dock.go.disabled=!online||paused||!mine.length||(phase==='event'&&pick<0)
 dock.go.onclick=()=>{flush();send({t:'submit',round:state.round,phase,on:!mineDone})}
 const wait=!rest.length?'ร้านคุณส่งแล้ว รอห้องไปช่วงถัดไป':rest.map(r=>{
  const who=lead(r).map(q=>q.name).join(', ');return roles[r]+(who?' ('+who+')':'')
 }).join(' และ ')
 const say=!online?'เน็ตหลุด ค่าที่กรอกยังอยู่ กำลังต่อใหม่':paused?'คนจัดหยุดเวลาไว้ รอสักครู่':over?'เงินไม่พอ ของรายการท้ายจะไม่ได้รับ ลดจำนวนลง':
  !rest.length?wait:mineDone||!mine.length?'ยังรอเรื่อง: '+wait:phase==='plan'?'หมดเวลาแล้วยังไม่ส่ง เกมใช้ค่าที่กรอกไว้':pick<0?'ถ้าไม่เลือก ลูกค้าจะพอใจน้อยลง':'หมดเวลาแล้วยังไม่ส่ง เกมใช้คำตอบนี้'
 if(dock.say.textContent!==say)dock.say.textContent=say
 dock.say.className='say small '+(!online||over?'warn':'soft')
}
function showEvent(view){
 const e=state.event,{page,col,spot}=U.stage(view),box=el(col,'section',null,'panel stack')
 spot();U.world(page)
 box.id='event'
 const top=el(box,'div',null,'event');icon(top,e.sprite,3)
 const t=el(top,'div',null,'head');el(t,'h2',e.title);el(t,'p',e.text)
 if(state.shop.engineState.closed){condition(col);return}
 el(box,'b',can('event')?'ร้านของคุณจะทำอย่างไร':lead('event').map(q=>q.name).join(', ')+' เป็นคนเลือก ช่วยกันคิดได้')
 e.choices.forEach((c,i)=>choices.push(btn(box,c.label,()=>edit({choice:i}),'choice')))
 condition(col);dock=side(col)
}
function board(parent){
 const s=state,box=el(parent,'section',null,'panel stack')
 el(box,'h2',s.phase==='finished'?'อันดับสุดท้าย':'อันดับตอนนี้')
 if(!s.board){el(box,'p','คนจัดซ่อนอันดับไว้ จะเปิดเมื่อจบเกม');return box}
 const list=el(box,'div',null,'rank')
 for(const x of s.board){
  const me=x.shopId===s.shop.id
  line(list,x.rank+'. '+x.name+(me?' (คุณ)':'')+(x.closed?' ปิดร้าน':''),fmt(x.total),me?'me':'')
 }
 if(s.counts.shops>s.board.length)el(box,'small','แสดง 10 อันดับแรกและร้านของคุณ จากทั้งหมด '+s.counts.shops+' ร้าน')
 return box
}
function result(view){
 const s=state,shop=s.shop,st=shop.engineState,r=shop.report,end=s.phase==='finished',me=s.board?.find(x=>x.shopId===shop.id)
 if(st.closed)note(view,'ic_warn','ร้านของคุณปิดกิจการแล้ว','เงินสดติดลบเป็นครั้งที่สอง ดูการแข่งขันต่อได้','bad')
 else if(r?.loan)note(view,'ic_warn','เงินสดติดลบ ร้านกู้ฉุกเฉิน '+baht(r.loan),'รวมดอกเบี้ยเป็นหนี้ '+baht(st.debt)+' ถ้าติดลบอีกครั้งร้านต้องปิด','bad')
 function points(at){
  const box=el(at,'section',null,'panel stack'),top=el(box,'div',null,'event');icon(top,'ic_trophy',end?5:3)
  const t=el(top,'div')
  el(t,'h2',end?(me?'จบที่อันดับ '+me.rank+' จาก '+s.counts.shops+' ร้าน':'จบเกมแล้ว'):'คะแนนสะสม')
  el(t,'div',fmt(shop.score.total)+' คะแนน','big');el(t,'small','จากเต็ม 1,250')
  U.scores(box,shop.score)
  if(end){
   const ending=RX_CONTENT.endings?.find(v=>v.minScore<=shop.score.total)
   if(ending&&!st.closed)el(box,'p',ending.text)
   line(el(box,'div'),'กำไรรวม',baht(shop.score.profit))
  }
 }
 function sums(){
  if(!r)return
  if(end)el(view,'h2','บัญชีวันสุดท้าย','band')
  U.report(view,r,{lesson:RX_CONTENT.lessons.find(l=>l.trigger===r.trigger)})
 }
 if(!end){sums();condition(view)}
 const grid=el(view,'div',null,'cols');points(grid);board(grid)
 if(s.market)marketShare(grid)
 if(end)sums()
 if(s.phase==='result'&&s.settings.mode==='team')crew=el(grid,'section',null,'panel stack')
 if(end){const a=el(el(view,'div',null,'dock'),'a','กลับหน้าแรก','button alt');a.href='index.html'}
}
function build(wait){
 clearWait()
 const s=state,shop=s.shop
 stage.replaceChildren();rows=[];choices=[];dock=tab=crew=tally=null;crewStamp=''
 if(s.phase==='lobby')return lobby()
 if(!shop){const {page,col,spot}=U.stage(stage);spot();crew=el(col,'section',null,'panel stack');U.world(page);return}
 if(wait)return waitScene()
 const st=shop.engineState
 const bar=U.hud(stage,{day:s.round,days:s.settings.rounds,cash:st.cash,satisfaction:st.satisfaction,ethics:st.ethics})
 btn(bar,'เมนู',menu)
 if(s.phase!=='finished'){U.steps(bar,{plan:0,event:1,result:2}[s.phase]);if(s.phase==='plan')condition(stage)}
 if(s.phase==='plan'&&!st.closed){
  if(s.round===1&&!localStorage.getItem('rx.tutorial.done'))note(stage,'ic_bulb','วันแรกเริ่มแบบนี้','ดูว่าของแต่ละอย่างพอขายไหม เปิดแท็บตั้งราคา แล้วกด "ส่งแผนวันนี้"')
  if(s.round===1&&s.settings.compete&&s.counts.shops>1)note(stage,'ic_flag','ห้องนี้ทุกร้านแย่งลูกค้ากัน','ลูกค้า 7 ใน 10 คนเลือกร้านที่ถูกกว่าและลูกค้าพอใจกว่า พรุ่งนี้เช้าจะเห็นว่าร้านอื่นขายราคาเท่าไร')
  plan(stage)
 }else if(s.phase==='event'){
  if(s.event)showEvent(stage)
  else condition(stage)
 }
 else result(stage)
}
function render(s){
 state=s;offset=s.now-Date.now();clock();join.hidden=true
 const key=[s.code,s.me.id,s.me.teamId,s.round,s.phase].join('/'),moved=stamp!==key
 if(held&&!moved){late=true;return}
 if(moved){
  clearTimeout(timer);timer=null;stamp=key;err.textContent=''
  document.querySelectorAll('dialog').forEach(d=>d.close())
  const local=get(savedKey+'.draft');pending=local?.stamp===stamp?local.values:{};sent={}
 }
 if(s.shop){
  for(const key in sent){
   const [k,id]=key.split('.')
   if(sent[key]===(id?s.shop.draft[k][id]:s.shop.draft.choice))delete sent[key]
  }
  stash()
  if(Object.keys(pending).length&&!s.paused&&!timer)timer=setTimeout(flush,600)
 }
 const wait=shouldWait(),switching=wait!==!!waiting
 const look=JSON.stringify([key,wait,s.phase==='lobby'?s.settings:s.condition,s.phase==='result'||s.phase==='finished'?[s.board,s.shop?.report?.net,s.shop?.score.total]:0])
 if(render.look!==look||!stage.firstChild){
  render.look=look;build(wait)
  if(moved||switching){window.scrollTo(0,0);if(s.phase!=='lobby')document.querySelector('main').focus({preventScroll:true})}
 }
 people();sync()
 if(tally)tally.textContent=s.counts.online+' คน'
}
// อย่าเปลี่ยนหน้าจอระหว่างนิ้วกำลังกดปุ่ม
const release=()=>setTimeout(()=>{held=false;if(late){late=false;if(state)render(state)}},60)
addEventListener('pointerdown',()=>{held=true},true)
for(const t of ['pointerup','pointercancel','blur'])addEventListener(t,release,true)
setInterval(()=>{clock();if(!held)sync()},400)
join.onsubmit=e=>{
 e.preventDefault()
 const code=$('code').value.trim().toUpperCase(),old=get('rx.player.'+code)
 connect(code,$('nick').value.trim(),old?.token)
}
addEventListener('hashchange',()=>{
 if(location.hash.slice(1).toUpperCase()!==$('code').value.trim().toUpperCase()){
  flush();net?.close();location.reload()
 }
})
const code=location.hash.slice(1).toUpperCase()
$('code').value=code
const old=get('rx.player.'+code)
U.world(document.querySelector('.stagepage'),{walk:true})
if(!RX_NET.available){err.textContent='ห้องออนไลน์ยังไม่พร้อม';join.querySelector('button').disabled=true}
else if(old){$('nick').value=old.name;connect(code,old.name,old.token)}
})()
