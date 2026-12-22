(()=>{
'use strict'
const $=id=>document.getElementById(id),net=window.RX_NET,C=window.RX_CONDITIONS,A=window.RX_ART
const key='rx.host.v2', phases={lobby:'รอผู้เล่น',plan:'สั่งของและตั้งราคา',event:'เหตุการณ์',result:'สรุปประจำวัน',finished:'จบการแข่งขัน'}
let s,conn,online=false,project=true,tab='players',deadline=0,editing=0,pending,dirty=false
const el=(parent,tag,text,cls)=>{
 const n=document.createElement(tag)
 if(text!=null)n.textContent=text
 if(cls)n.className=cls
 parent.append(n);return n
}
function message(t=''){$('error').textContent=t;$('error').hidden=!t}
function send(t,extra={}){
 if(!online){pending=null;message('กรุณารอเชื่อมต่อใหม่');return}
 message();conn.send({t,...extra})
}
function scene(){
 const ctx=$('art').getContext('2d')
 for(const [n,x,y] of [['shop_bg',0,0],['shelf',115,18],['pharmacist',90,37],['counter',75,52],['cust_student',49,50],['cust_elder',23,47]])A.draw(ctx,n,x*3,y*3,3)
}
function invite(code){
 const url=new URL('room.html',location.href)
 url.hash=code
 $('link').href=url.href;$('link').textContent=url.href;$('code').textContent=code
 const q=qrcode(0,'M');q.addData(url.href);q.make()
 const n=q.getModuleCount(),canvas=$('qr'),ctx=canvas.getContext('2d')
 canvas.width=canvas.height=(n+8)*8
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#151928'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))ctx.fillRect(32+x*8,32+y*8,8,8)
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(url.href);$('copy').textContent='คัดลอกแล้ว'}
  catch{getSelection().selectAllChildren($('link'));$('copy').textContent='เลือกลิงก์แล้ว กดคัดลอก'}
 }
}
function field(parent,id,title,options,value){
 const label=el(parent,'label',title),n=el(label,Array.isArray(options)||!options?'input':'select')
 n.id=id;n.required=true
 if(Array.isArray(options)){n.type='number';[n.min,n.max,n.step]=options}
 else if(options)for(const [v,t] of Object.entries(options))n.add(new Option(t,v))
 else n.maxLength=id==='title'?60:180
 n.value=value;return n
}
const rules={
 mode:['รูปแบบ',{solo:'เดี่ยว',team:'ทีม'}],teamSize:['คนต่อทีม',[2,5,1]],rounds:['จำนวนรอบ',[3,30,1]],
 planSec:['วางแผน (วิ)',[30,600,1]],eventSec:['เหตุการณ์ (วิ)',[15,180,1]],resultSec:['สรุป (วิ)',[10,180,1]],
 startCash:['เงินเริ่มต้น',[2000,10000,1]],rentPerDay:['ค่าเช่า / วัน',[0,1000,1]],wagePerDay:['ค่าจ้าง / วัน',[0,1000,1]],
 eventChance:['โอกาสเกิดเหตุ (0–1)',[0,1,'any']],boardVisible:['แสดงอันดับ',{every:'ทุกรอบ',end:'ท้ายเกม'}],earlyAdvance:['ส่งครบแล้วไปต่อ',{true:'ทันที',false:'รอหมดเวลา'}]
}
function settings(){
 const form=$('settings');form.replaceChildren()
 const grid=el(form,'div',null,'grid')
 for(const [k,[title,opt]] of Object.entries(rules))field(grid,k,title,opt,s.settings[k])
 el(form,'button','บันทึกกติกา')
 form.oninput=()=>{dirty=true;$('notice').textContent='ยังไม่ได้บันทึกกติกา'}
 form.onsubmit=e=>{
  e.preventDefault()
  if(pending){message('รอบันทึกข้อมูลก่อน');return}
  const value={}
  for(const [k,[,opt]] of Object.entries(rules))value[k]=Array.isArray(opt)?+$(k).value:k==='earlyAdvance'?$(k).value==='true':$(k).value
  pending={t:'settings',value};send('settings',{value})
 }
}
const products=[{id:'all',name:'ทุกสินค้า'},...RX_CONTENT.products]
const presets=Object.fromEntries(C.presets.map(p=>[p.id,p.title]))
function planner(round){
 const f=$('planner');f.replaceChildren()
 editing=round
 if(round>s.settings.rounds){el(f,'p','เริ่มรอบสุดท้ายแล้ว');return}
 const rounds={}
 for(let j=s.round+1;j<=s.settings.rounds;j++)rounds[j]='รอบ '+j+' • '+(s.conditions?.[j]?.title||'ปกติ (สุ่มเหตุการณ์)')
 const pick=field(f,'pick','รอบที่จะตั้ง',rounds,round)
 pick.onchange=()=>planner(+pick.value)
 const current=s.conditions?.[round]||C.presets.find(p=>p.id==='normal')||C.presets[0]
 const preset=field(f,'preset','ชุดสำเร็จ',{custom:'กำหนดเอง',...presets},current.presetId||current.id||'custom')
 const info=el(f,'p')
 const reveal=field(f,'reveal','วิธีเปิดเผย',{announce:'ประกาศก่อน',hint:'ใบ้เป็นข่าว',surprise:'เซอร์ไพรส์'},current.reveal||'announce')
 field(f,'title','ชื่อสภาวะ',null,'');field(f,'news','ข่าวสำหรับผู้เล่น',null,'')
 field(f,'eventId','เหตุการณ์',{random:'สุ่มตามกติกา',none:'ไม่มี',...C.eventNames},'random')
 el(f,'p','ตัวคูณ 1 = ปกติ • ราคาทุนจริงจะแสดงตั้งแต่ช่วงสั่งของเสมอ')
 const grid=el(f,'div',null,'grid')
 for(const [k,t] of [['rentMult','ค่าเช่า'],['wageMult','ค่าจ้าง']])field(grid,k,t,[0,3,'any'],1)
 for(const {id,name} of products){
  el(f,'b',name)
  const row=el(f,'div',null,'grid')
  field(row,'demand_'+id,'ยอดซื้อ',[0.3,3,'any'],1)
  field(row,'cost_'+id,'ต้นทุน',[0.5,2,'any'],1)
 }
 function apply(p){
  info.textContent=p.summary||''
  for(const k of ['title','rentMult','wageMult'])$(k).value=p[k]??1
  $('news').value=reveal.value==='hint'&&p.hint?p.hint:p.news
  $('eventId').value=p.event||'random'
  for(const k of ['cost','demand'])for(const {id} of products)$(k+'_'+id).value=p[k]?.[id]??1
 }
 const chosen=()=>C.presets.find(p=>p.id===preset.value)
 preset.onchange=()=>{if(chosen())apply(chosen());else info.textContent=''}
 reveal.onchange=()=>{const p=chosen();if(p&&[p.news,p.hint].includes($('news').value))$('news').value=reveal.value==='hint'?p.hint:p.news}
 apply(current)
 el(f,'button','บันทึกรอบ '+round)
 const reset=el(f,'button','คืนค่าปกติ','alt');reset.type='button'
 function save(value){
  if(pending){message('รอบันทึกข้อมูลก่อน');return}
  pending={t:'condition',round,value};send('condition',{round,value})
 }
 reset.onclick=()=>save(null)
 f.onsubmit=e=>{
  e.preventDefault()
  const value={presetId:chosen()?.id||null,reveal:reveal.value,title:$('title').value.trim(),news:$('news').value.trim(),event:$('eventId').value,rentMult:+$('rentMult').value,wageMult:+$('wageMult').value,demand:{},cost:{}}
  for(const k of ['cost','demand'])for(const {id} of products){
   const v=+$(k+'_'+id).value
   if(v!==1)value[k][id]=v
  }
  save(value)
 }
}
function privatePanel(force=false){
 const hide=project||s.phase==='finished'
 $('private').hidden=hide
 $('project').textContent=project?'โหมดฉายจอ ✓ • ดูกติกาและแผน':'เปิดโหมดฉายจอ'
 $('project').setAttribute('aria-pressed',project)
 if(hide){$('secret').textContent='';return}
 $('rules').hidden=s.phase!=='lobby'
 $('secret').textContent=s.phase==='lobby'?'':'รอบนี้ • '+(s.conditions?.[s.round]?.title||'ปกติ')+' • '+(s.plannedEvent||'ไม่มีเหตุการณ์')
 if(force||!editing||editing<=s.round||editing>s.settings.rounds)planner(s.round+1)
}
function ranked(){
 return [...s.shops].sort((a,b)=>b.total-a.total||b.profit-a.profit).map((shop,i)=>({...shop,rank:i+1}))
}
function rows(){
 const players=tab==='players',list=$('rows'),query=$('search').value.trim().toLowerCase()
 const teams=new Map(s.shops.map(x=>[x.id,x.name]))
 for(const id of ['players','shops']){
  $(id).setAttribute('aria-pressed',tab===id)
  $(id).textContent=(id==='players'?'ผู้เล่น ':'ร้านค้า ')+s[id].length
 }
 const frag=document.createDocumentFragment()
 const hideScore=project&&s.settings.boardVisible==='end'&&s.phase!=='finished'
 for(const x of players?s.players:hideScore?s.shops:ranked()){
  if(!x.name.toLowerCase().includes(query))continue
  const row=el(frag,'div',null,'entry'),text=el(row,'div')
  el(text,'b',(players||hideScore?'':x.rank+'. ')+x.name)
  if(players){
   el(text,'small',[x.online?'ออนไลน์':'ออฟไลน์',teams.get(x.teamId),...(x.roles||[]).map(k=>({order:'สั่งของ',price:'ตั้งราคา',event:'เหตุการณ์'})[k])].filter(Boolean).join(' • '))
   if(s.phase!=='finished'){
    const kick=el(row,'button','นำออก','danger')
    kick.onclick=()=>{if(confirm('นำ '+x.name+' ออกจากห้องหรือไม่?'))send('kick',{playerId:x.id})}
   }
  }else{
   el(text,'small',x.closed?'ปิดร้าน':x.online?'ออนไลน์':'ออฟไลน์')
   const submitting=['plan','event'].includes(s.phase)
   el(row,'b',submitting&&!x.closed?((typeof x.submitted==='boolean'?x.submitted:s.phase==='plan'?x.submitted.order&&x.submitted.price:x.submitted.event)?'ส่งแล้ว':'รอส่ง'):s.phase==='lobby'||hideScore?'':x.total+' คะแนน')
  }
 }
 if(!frag.childNodes.length)el(frag,'p',query?'ไม่พบชื่อนี้':'รอเข้าห้อง…')
 list.replaceChildren(frag)
}
function podium(){
 const p=$('podium');p.replaceChildren()
 for(const x of ranked().slice(0,3)){
  const d=el(p,'div')
  if(x.rank===1){const c=el(d,'canvas');c.width=c.height=64;A.draw(c.getContext('2d'),'ic_trophy',0,0,4)}
  el(d,'b',x.name);el(d,'span',x.total+' คะแนน');el(d,'strong',x.rank)
 }
}
function csv(){
 const clean=v=>{let t=String(v??'');if(/^[\s\uFEFF]*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'}
 const data=[['อันดับ','ร้าน','คะแนน','กำไร','เงินสด','ความพอใจ','คะแนนจริยธรรม','สถานะ'],...ranked().map(x=>[x.rank,x.name,x.total,x.profit,x.cash,x.satisfaction,x.ethics,x.closed?'ปิด':'เปิด'])]
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.map(clean).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='Rx-'+s.code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}

function tick(){
 if(!s||$('timer').hidden)return
 const sec=Math.max(0,Math.ceil((s.paused?s.remainingMs:deadline-performance.now())/1000))
 $('clock').textContent=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
 $('clock').classList.toggle('urgent',sec<=10)
}
function state(next){
 const old=s;s=next
 const lobby=s.phase==='lobby',end=s.phase==='finished',playing=!lobby&&!end
 if(!old){
  $('copy').textContent='คัดลอกลิงก์';$('planner').replaceChildren();invite(s.code);settings();$('rules').open=true
  $('game').hidden=false;$('welcome').hidden=true
 }
 if(old?.phase!==s.phase){
  if(!old||old.phase==='lobby'||end)project=true
  tab=lobby?'players':'shops';$('search').value=''
  window.scrollTo(0,0)
 }
 if(pending?.t==='settings'&&Object.keys(rules).every(k=>s.settings[k]===pending.value[k])){
  pending=null;dirty=false;$('notice').textContent='บันทึกกติกาแล้ว';message()
 }
 if(pending?.t==='condition'){
  const {round,value}=pending,actual=s.conditions[round]
  if(value?actual&&Object.keys(value).every(k=>JSON.stringify(actual[k])===JSON.stringify(value[k])):!actual){
   pending=null;$('notice').textContent='บันทึกรอบ '+round+' แล้ว'
   if(editing===round&&$('pick')&&$('pick').selectedOptions.length){
    if(!value)planner(round)
    else $('pick').selectedOptions[0].textContent='รอบ '+round+' • '+value.title
   }
  }
 }
 if(old&&s.settings.rounds!==old.settings.rounds&&$('pick')){
  for(const opt of [...$('pick').options])if(+opt.value>s.settings.rounds)opt.remove()
  for(let i=old.settings.rounds+1;i<=s.settings.rounds;i++)$('pick').add(new Option('รอบ '+i+' • ปกติ',i))
 }
 if($('pick'))for(const opt of [...$('pick').options])if(+opt.value<=s.round)opt.remove()
 $('room').textContent='ห้อง '+s.code
 $('phase').textContent=(lobby?'':('รอบ '+s.round+'/'+s.settings.rounds+' • '))+phases[s.phase]+(s.paused?' (หยุดอยู่)':'')
 $('timer').hidden=!playing
 $('unit').textContent=lobby?'ผู้เล่นเข้าห้อง':end||s.phase==='result'?'ร้านทั้งหมด':'ร้านที่ส่งแล้ว'
 $('count').textContent=lobby?s.counts.players+'/200':end||s.phase==='result'?s.counts.shops:s.counts.submitted+'/'+s.shops.filter(x=>!x.closed).length
 $('join').hidden=$('start').hidden=!lobby
 $('start').disabled=!s.counts.shops
 $('csv').hidden=$('podium').hidden=!end
 $('project').hidden=end
 for(const id of ['pause','extend','skip','finish'])$(id).hidden=!playing
 $('pause').textContent=s.paused?'เล่นต่อ':'หยุดเวลา'
 deadline=performance.now()+s.endsAt-s.now
 tick();privatePanel();rows()
 if(end){podium();$('welcome').hidden=false;$('welcome').querySelector('h2').textContent='เริ่มการแข่งขันครั้งใหม่';document.querySelector('main').append($('welcome'));$('create').disabled=false}
}
$('project').onclick=()=>{
 if(project&&!confirm('แผงนี้อาจแสดงความลับของรอบ หยุดแชร์จอแล้วใช่ไหม?'))return
 project=!project;privatePanel();rows()
 if(project)window.scrollTo(0,0)
 if(!project&&innerWidth<=1080)$('private').scrollIntoView()
}
$('start').onclick=()=>{
 if(dirty||pending){message('บันทึกกติกาและรอผลก่อนเริ่มเกม');return}
 project=true;privatePanel();rows();send('start')
}
$('pause').onclick=()=>send(s.paused?'resume':'pause')
$('extend').onclick=()=>send('extend',{sec:30})
$('skip').onclick=()=>send('skip')
$('finish').onclick=()=>{if(confirm('จบเกมทันทีทุกคนและสรุปอันดับหรือไม่?'))send('finish')}
$('csv').onclick=csv
for(const id of ['players','shops'])$(id).onclick=()=>{tab=id;$('search').value='';rows()}
$('search').oninput=rows
function connect({code,hostToken}){
 conn?.close();s=null;project=true;editing=0;dirty=false;pending=null
 $('game').hidden=true;$('notice').textContent=''
 conn=net.connect({code,as:'host',token:hostToken,onState:state,
 onStatus:v=>{online=v==='online';if(!online)pending=null;$('status').textContent=online?'● ออนไลน์':v==='connecting'&&!s?'กำลังเชื่อมต่อ':'กำลังเชื่อมต่อใหม่'},
 onError:e=>{pending=null;message(e.message);if(!s){$('welcome').hidden=false;$('create').disabled=false;$('status').textContent='ไม่ได้เชื่อมต่อ'}}
 })
}
scene()
setInterval(tick,250)
if(!net?.available){$('create').disabled=true;message('ห้องออนไลน์ยังไม่พร้อม กรุณาเปิดเกมผ่านเซิร์ฟเวอร์ที่ตั้งค่าไว้');return}
$('create').onclick=async()=>{
 $('create').disabled=true;message()
 try{
  const {code,hostToken}=await net.createRoom()
  try{localStorage.setItem(key,JSON.stringify({code,hostToken}))}catch{message('บันทึกสิทธิ์ไม่ได้ อย่ารีเฟรชหน้านี้')}
  connect({code,hostToken})
 }catch{$('create').disabled=false;message('สร้างห้องไม่ได้ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง')}
}
try{
 const room=JSON.parse(localStorage.getItem(key))
 if(room?.code&&room.hostToken)connect(room)
}catch{message('อ่านห้องเดิมไม่ได้ กรุณาสร้างห้องใหม่')}
})()

