// จอฉาย: แสดงเวลา อันดับ และจำนวนร้านที่ส่งแล้วเท่านั้น คุมเกมที่ host.html
(()=>{
'use strict'
const $=id=>document.getElementById(id),{el,fmt,phases}=window.RX_UI,net=window.RX_NET,key='rx.host.v2'
const show=$('show'),places=$('places')
let s,conn,online=false,deadline=0,stamp='',trouble=''

function connect(){
 conn?.close();conn=s=null;online=false;stamp=trouble='';places.replaceChildren()
 let room;try{room=JSON.parse(localStorage.getItem(key))}catch{}
 if(!room?.code||!room.hostToken){trouble='เปิดจอนี้จากปุ่มในหน้าคนจัดห้อง';return draw()}
 conn=net.connect({code:room.code,as:'host',token:room.hostToken,
  onState:v=>{s=v;deadline=performance.now()+(s.endsAt?s.endsAt-s.now:0);draw()},
  onStatus:v=>{online=v==='online';draw()},
  onError:e=>{if(!s)trouble=e.message;draw()}})
}
function draw(){
 if(!s){
  $('label').textContent='';$('phase').textContent=trouble?'ยังไม่มีห้องให้ฉาย':'กำลังเชื่อมต่อ'
  $('time').textContent='';$('say').textContent=trouble;return
 }
 const lobby=s.phase==='lobby',end=s.phase==='finished',working=['plan','event'].includes(s.phase)
 show.classList.toggle('lobby',lobby);show.classList.toggle('end',end)
 $('label').textContent=lobby?phases.lobby:end?'ห้อง '+s.code:'วันที่ '+s.round+' จาก '+s.settings.rounds
 $('phase').textContent=lobby?'รหัสห้อง':phases[s.phase]
 $('say').textContent=!online?'เน็ตหลุด กำลังต่อใหม่':s.paused?'หยุดเวลาอยู่':lobby?'เข้าห้องแล้ว '+fmt(s.counts.players)+' คน':working?'ส่งแล้ว '+s.counts.submitted+' จาก '+s.shops.filter(x=>!x.closed).length+' ร้าน':''
 ranks(lobby,end,working);tick()
}
function ranks(lobby,end,working){
 const hide=s.settings.boardVisible==='end'&&!end,early=lobby||s.round===1&&working
 const all=hide||early?[]:s.board,list=all.slice(0,30)
 const next=JSON.stringify([s.code,lobby,hide,end,all.length,list.map(x=>[x.shopId,x.name,x.total,x.closed,x.was])])
 if(next===stamp)return
 stamp=next
 const cols=list.length>20?3:list.length>10?2:1
 show.classList.toggle('many',cols>1)
 show.style.setProperty('--cols',cols);show.style.setProperty('--rows',Math.max(5,Math.ceil(list.length/cols)))
 places.replaceChildren()
 if(!list.length){el(places,'p',hide?'อันดับจะเปิดตอนจบเกม':'อันดับแรกจะขึ้นหลังจบวันที่ 1');return}
 const ol=el(places,'ol')
 for(const x of list){
  const r=el(ol,'li'),move=end||!x.was?0:x.was-x.rank
  el(r,'span',x.rank);el(r,'b',x.name+(x.closed?' (ปิดร้าน)':''))
  const i=el(r,'i',move?(move>0?'▲':'▼')+Math.abs(move):'',move>0?'up':move<0?'down':'')
  if(move){i.setAttribute('role','img');i.setAttribute('aria-label',(move>0?'ขึ้น ':'ลง ')+Math.abs(move)+' อันดับ')}
  el(r,'strong',fmt(x.total))
 }
 if(all.length>list.length)el(places,'p','แสดง 30 อันดับแรก จาก '+all.length+' ร้าน')
}
function tick(){
 if(!s)return
 const timed=['plan','event','result'].includes(s.phase),left=Math.max(0,Math.ceil((s.paused?s.remainingMs:deadline-performance.now())/1000))
 $('time').hidden=s.phase==='finished'
 $('time').textContent=timed?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):s.phase==='lobby'?s.code:''
 document.body.classList.toggle('hurry',timed&&!s.paused&&left<=10&&s.phase!=='result')
}
if(document.fullscreenEnabled)$('full').onclick=()=>document.documentElement.requestFullscreen().catch(()=>{})
else $('full').hidden=true
// คนจัดสร้างห้องใหม่ จอฉายเปลี่ยนตาม
addEventListener('storage',e=>{if(e.key===key)connect()})
setInterval(tick,250)
connect()
})()
