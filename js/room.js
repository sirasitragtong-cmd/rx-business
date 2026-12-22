(()=>{
'use strict'
const $=id=>document.getElementById(id),join=$('join'),stage=$('stage'),err=$('error'),P=RX_CONTENT.products
const roles={order:'สั่งของ',price:'ตั้งราคา',event:'ตอบเหตุการณ์'},labels={lobby:'รอเริ่ม',plan:'วางแผน',event:'เหตุการณ์',result:'สรุปวัน',finished:'จบเกม'}
let state,net,online=false,offset=0,stamp='',timer,pending={},sent={},fields=[],dock,choices=[],lobbyName='',savedKey
const fmt=n=>Number(n).toLocaleString('th-TH',{maximumFractionDigits:2})
function el(parent,tag,text,cls){
 const x=document.createElement(tag)
 if(text!=null)x.textContent=text
 if(cls)x.className=cls
 parent.append(x);return x
}
function btn(p,t,fn,cls){const b=el(p,'button',t,cls);b.type='button';b.onclick=fn;return b}
function box(){return el(stage,'div',null,'box')}
function row(p,t,v){const d=el(p,'div',null,'line');el(d,'span',t);el(d,'b',v)}
function icon(p,n){
 if(!window.RX_ART)return
 const c=el(p,'canvas'),size=RX_ART.size(n)
 c.width=size.w*2;c.height=size.h*2
 RX_ART.draw(c.getContext('2d'),n,0,0,2,0)
}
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
   $('status').textContent=online?'● '+code:state?'กำลังเชื่อมต่อใหม่':'กำลังเชื่อมต่อ'
   if(!online){join.querySelector('button').disabled=false;pending={...sent,...pending};sent={};stash()}
  },
  onError:m=>{
   err.textContent=m.message
   if(!state||m.code==='kicked'||!online){
    net?.close();join.hidden=false;stage.replaceChildren();state=null;stamp='';$('clock').textContent='';$('status').textContent='ออฟไลน์'
    join.querySelector('button').disabled=false;put(savedKey,null)
   }
  },onState:render})
}
function team(){return state.teams.find(t=>t.id===state.me.teamId)}
function can(r){
 const holders=team()?.members.filter(q=>q.roles.includes(r))||[]
 return state.me.roles.includes(r)||!holders.some(q=>q.online||Date.now()+offset-q.left<15000)
}
function clock(){
 if(!state)return
 const s=state,seconds=Math.max(0,Math.ceil((s.paused?s.remainingMs:s.endsAt-Date.now()-offset)/1000))
 $('clock').textContent=(s.round?'วัน '+s.round+'/'+s.settings.rounds+' • ':'')+(s.paused?'พัก':labels[s.phase])+(s.paused||s.endsAt?' '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'')
}
function stash(){if(stamp&&savedKey)put(savedKey+'.draft',{stamp,values:{...sent,...pending}})}
function edit(key,value){
 pending[key]=value;stash()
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
function teamPanel(parent){
 const s=state,own=team()
 if(own){
  el(parent,'h3','ทีม '+own.name)
  for(const p of own.members)el(parent,'div',(p.online?'● ':'○ ')+p.name+' • '+(p.roles.map(r=>roles[r]).join(', ')||'ยังไม่เลือก'))
  const group=el(parent,'div',null,'roles')
  el(group,'small','เลือกหน้าที่ได้หลายข้อ • ถ้าไม่มีผู้รับผิดชอบหรือหลุดเกิน 15 วินาที ทุกคนช่วยได้')
  for(const r in roles){
   const l=el(group,'label'),i=el(l,'input')
   i.type='checkbox';i.value=r;i.checked=s.me.roles.includes(r);el(l,'span',roles[r])
   i.onchange=()=>send({t:'roles',roles:[...group.querySelectorAll(':checked')].map(x=>x.value)})
  }
 }
 if(s.phase==='lobby'){
  const name=el(parent,'input');name.placeholder='ชื่อทีมใหม่';name.maxLength=20;name.value=lobbyName;name.id='teamName'
  name.oninput=()=>lobbyName=name.value
  btn(parent,'สร้างทีม',()=>send({t:'team.create',name:name.value.trim()}))
 }
 if(!own||s.phase==='lobby')for(const t of s.teams)if(t!==own){
  btn(parent,'เข้าทีม '+t.name+' • '+t.members.length+'/'+s.settings.teamSize,()=>send({t:'team.join',teamId:t.id}),'alt').disabled=t.full
 }
}
function condition(p){
 const c=state.condition
 if(!c)return
 const n=el(p,'div',null,'note')
 el(n,'b',c.title||'ข่าววันนี้')
 el(n,'div',c.news)
 if(!c.title)return
 const list=['ค่าเช่า ×'+c.rentMult,'ค่าแรง ×'+c.wageMult]
 for(const [map,label] of [[c.demand,'ยอดต้องการ'],[c.cost,'ทุน']])for(const [k,x] of Object.entries(map||{}))list.push(label+' '+(P.find(p=>p.id===k)?.name||'ทุกสินค้า')+' ×'+x)
 el(n,'small',list.join(' • '))
}
function plan(p){
 const s=state.shop.engineState
 if(state.settings.mode==='team'){
  const panel=el(p,'details')
  el(panel,'summary','หน้าที่ในทีม • '+(state.me.roles.map(r=>roles[r]).join(', ')||'ช่วยงานที่ว่าง'))
  for(const q of team()?.members||[])el(panel,'small',q.name+' • '+(q.roles.map(r=>roles[r]).join(', ')||'ช่วยงานที่ว่าง')+' ')
 }
 el(p,'small','แก้จำนวนหรือราคาตามหน้าที่ ถ้างบไม่พอ ระบบรับของตามลำดับรายการเท่าที่จ่ายไหว')
 const list=el(p,'div',null,'products')
 for(const x of P){
  const block=el(list,'div',null,'product'),info=el(block,'div')
  icon(info,x.sprite)
  const lots=s.lots[x.id],qty=lots.reduce((v,l)=>v+l.n,0)
  el(info,'b',x.name+' × '+qty)
  el(info,'small','ทุน ฿'+fmt(state.costs[x.id])+' • กลาง ฿'+x.refPrice)
  const prev=state.shop.report?.rows.find(r=>r.id===x.id)
  el(info,'small',prev?'ขาย '+prev.sold+' / ต้องการ '+prev.demand:'ปกติ '+x.baseDemand+' '+x.unit+'/วัน')
  if(lots.length)el(info,'small','หมดวัน '+lots.map(l=>l.end+' ('+l.n+')').join(', '),lots[0].end<=state.round+2?'warn':'')
  for(const r of ['order','price']){
   const key=r+'s.'+x.id,l=el(block,'label',r==='order'?'สั่งเพิ่ม':'ราคา'),i=el(l,'input')
   Object.assign(i,{type:'number',min:r==='order'?0:x.refPrice/2,max:r==='order'?1000000:x.refPrice*2,step:r==='order'?1:.01,required:true})
   i.setAttribute('aria-label',x.name+' '+roles[r])
   fields.push({i,key,r})
   i.oninput=()=>{if(i.validity.valid)edit(key,+i.value)}
   i.onblur=()=>{if(!i.validity.valid&&state?.phase==='plan')i.value=value(key)}
  }
 }
}
function sync(){
 if(!dock||!state?.shop)return
 const {shop,phase,paused}=state
 for(const {i,key,r} of fields){
  if(i!==document.activeElement&&i.value!==String(value(key)))i.value=value(key)
  i.disabled=paused||!can(r)
 }
 choices.forEach((b,i)=>{b.disabled=paused||!can('event');b.className=i===value('choice')?'chosen':''})
 const relevant=phase==='plan'?['order','price']:['event'],mine=relevant.filter(can)
 const done=r=>shop.submitted[r]&&!Object.keys({...sent,...pending}).some(k=>k.startsWith(r==='event'?'choice':r+'s.'))
 const confirmed=mine.every(done)
 const msg=relevant.map(r=>roles[r]+(done(r)?' ✓':' …')).join(' • ')
 let cost=0
 if(phase==='plan')for(const x of P)cost+=state.costs[x.id]*value('orders.'+x.id)
 dock.info.textContent=(phase==='plan'?'เหลือ ฿'+fmt(shop.engineState.cash-cost)+' • ':'')+msg
 dock.info.className=cost>shop.engineState.cash?'warn':''
 dock.b.textContent=!mine.length?'รอเพื่อนร่วมทีม':confirmed?'ยกเลิกการยืนยัน':'ยืนยันหน้าที่ของฉัน'
 dock.b.disabled=!online||paused||!mine.length||(phase==='event'&&value('choice')<0)
 dock.b.setAttribute('aria-pressed',String(confirmed))
 dock.b.onclick=()=>{flush();send({t:'submit',round:state.round,phase,on:!confirmed})}
}
function report(p){
 const s=state.shop,r=s.report
 if(!r)return
 el(p,'h3','บัญชีล่าสุด (บาท)')
 for(const [k,v] of [['ซื้อสินค้า',r.spent],['ยอดขาย',r.sales],['ต้นทุนขาย',r.cost],['กำไรขั้นต้น',r.gross],['ค่าใช้จ่ายคงที่',r.fixed],['เหตุการณ์',r.adjustment],['หมดอายุและเสียหาย',r.loss+r.expired],['ดอกเบี้ย',r.interest],['กำไรสุทธิ',r.net],['เงินสด',r.cash],['ของขาด (หน่วย)',r.missing]])row(p,k,fmt(v))
 if(r.feedback)el(p,'div',r.feedback+' '+(r.lesson||''),'note')
 const lesson=RX_CONTENT.lessons.find(l=>l.trigger===r.trigger)
 if(lesson)el(p,'p',lesson.text)
 const d=el(p,'details');el(d,'summary','ขาย / ต้องการ / หมดอายุ')
 r.rows.forEach((v,i)=>row(d,P[i].name,[v.sold,v.demand,v.expired].join(' / ')))
}
function render(s){
 state=s;offset=s.now-Date.now();clock();join.hidden=true
 const key=[s.code,s.me.id,s.me.teamId,s.round,s.phase].join('/')
 const changed=stamp!==key
 if(changed){
  clearTimeout(timer);timer=null;stamp=key;err.textContent='';window.scrollTo(0,0)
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
 if(!changed&&dock){sync();return}
 const focused=document.activeElement.id==='teamName',cursor=focused?document.activeElement.selectionStart:0
 stage.replaceChildren();fields=[];choices=[];dock=null
 const p=box(),shop=s.shop
 if(s.phase==='lobby'||!shop){
  el(p,'h2',s.me.name+' • ห้อง '+s.code)
  el(p,'p',s.counts.online+' คนออนไลน์ • '+s.counts.shops+' ร้าน • '+s.settings.rounds+' วัน')
  el(p,'div','ทุนสด ฿'+fmt(s.settings.startCash)+' • เช้า '+s.settings.planSec+' วินาที • เหตุการณ์ '+s.settings.eventSec+' วินาที','note')
  if(s.settings.mode==='team')teamPanel(p)
  if(focused&&$('teamName')){$('teamName').focus({preventScroll:true});$('teamName').setSelectionRange(cursor,cursor)}
  el(p,'p',shop?'รอเจ้าของห้องเริ่มการแข่งขัน':'สร้างหรือเลือกทีมเพื่อเล่น')
  return
 }
 const st=shop.engineState
 el(p,'h2',shop.name+' • ฿'+fmt(st.cash))
 el(p,'div','พอใจ '+Math.round(st.satisfaction)+' • จริยธรรม '+Math.round(st.ethics)+' • หนี้ ฿'+fmt(st.debt))
 if(st.closed)el(p,'p','ร้านปิดกิจการแล้ว ดูการแข่งขันต่อได้','warn')
 if(s.phase!=='finished')condition(p)
 if(s.phase==='plan'&&!st.closed)plan(p)
 if(s.phase==='event'&&s.event){
  icon(p,s.event.sprite);el(p,'h3',s.event.title);el(p,'p',s.event.text)
  if(!st.closed)s.event.choices.forEach((c,i)=>choices.push(btn(p,c.label,()=>edit('choice',i))))
 }
 if(!st.closed&&(s.phase==='plan'||(s.phase==='event'&&s.event))){
  dock=el(stage,'div',null,'dock');dock.id='send';dock.info=el(dock,'small');dock.b=btn(dock,'ยืนยัน',()=>{});sync()
 }else if(['result','finished'].includes(s.phase)||st.closed){
  const q=shop.score
  el(p,'h2',q.total+' คะแนน • กำไรรวม ฿'+fmt(q.profit))
  el(p,'small','ธุรกิจ '+Math.round(q.business)+' • บริการ '+Math.round(q.service)+' • จริยธรรม '+Math.round(q.ethics))
  report(p)
  if(s.phase==='result'&&s.settings.mode==='team')teamPanel(box())
  if(s.board){
   const board=box();el(board,'h2','อันดับห้อง')
   for(const x of s.board)row(board,x.rank+'. '+x.name+(x.shopId===shop.id?' (คุณ)':''),x.total)
  }else el(p,'div','อันดับจะเปิดเมื่อจบเกม')
 }
}
setInterval(()=>{clock();sync()},400)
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
if(!RX_NET.available){err.textContent='ห้องออนไลน์ยังไม่พร้อม';join.querySelector('button').disabled=true}
else if(old){$('nick').value=old.name;connect(code,old.name,old.token)}
})()
