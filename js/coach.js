// ตัวช่วยสอน: ไฮไลต์จุดบนหน้าจอทีละขั้นและรอให้ผู้เล่นทำจริง
(()=>{
'use strict'
const U=window.RX_UI
// step: {at, title, text, task, done, button, enter}
window.RX_COACH=function(steps,{onExit,onDone}={}){
 const ring=U.el(document.body,'div',null,'ring'),card=U.el(document.body,'section',null,'coach')
 card.tabIndex=-1;card.setAttribute('role','dialog');card.setAttribute('aria-label','ผู้ช่วยสอน')
 document.body.style.paddingBottom='320px'
 let i=-1,step,frame,wait,over=false,placed=''
 const find=()=>step.at&&document.querySelector(step.at)
 function guard(e){
  if(over||card.contains(e.target)||e.target.closest?.('dialog'))return
  if(e.type==='keydown'&&!['Enter',' '].includes(e.key))return
  if(step.done&&find()?.contains(e.target))return
  e.preventDefault();e.stopPropagation()
 }
 const types=['click','pointerdown','keydown']
 types.forEach(t=>addEventListener(t,guard,{capture:true,passive:false}))
 function place(){
  if(over)return
  frame=requestAnimationFrame(place)
  const target=find()
  if(step.done?.()&&!wait){wait=setTimeout(()=>{wait=null;go(i+1)},step.pause??350)}
  const r=target?.getBoundingClientRect(),h=card.offsetHeight,w=card.offsetWidth,vh=innerHeight,vw=innerWidth
  const key=[r?.left,r?.top,r?.width,r?.height,h,vh,vw].join()
  if(key===placed)return
  placed=key
  ring.classList.toggle('none',!r)
  card.hidden=ring.hidden=!r&&!!step.done
  if(!r){
   Object.assign(ring.style,{left:'50%',top:'50%',width:0,height:0})
   Object.assign(card.style,{left:(vw-w)/2+'px',top:Math.max(12,(vh-h)/2)+'px'});return
  }
  Object.assign(ring.style,{left:r.left-6+'px',top:r.top-6+'px',width:r.width+12+'px',height:r.height+12+'px'})
  const below=vh-r.bottom,room=h+26
  let left=Math.min(vw-w-12,Math.max(12,r.left+r.width/2-w/2))
  let top=below>=room?r.bottom+16:r.top>=room?r.top-h-16:below>r.top?vh-h-12:12
  const side=vw-r.right>w+24?r.right+18:r.left>w+24?r.left-w-18:0
  if(below<room&&r.top<room&&side){left=side;top=Math.min(vh-h-12,Math.max(12,r.top))}
  Object.assign(card.style,{left:left+'px',top:Math.max(8,top)+'px'})
 }
 function go(n){
  if(over)return
  i=n;placed='';card.hidden=ring.hidden=false
  if(i>=steps.length){stop();return onDone?.()}
  step=steps[i];step.enter?.()
  card.replaceChildren()
  U.icon(card,'ic_coach')
  U.el(card,'h3',step.title)
  const text=U.el(card,'p',step.text)
  if(step.task)U.el(card,'p',step.task,'do')
  text.id='coachText';card.setAttribute('aria-describedby','coachText')
  const row=U.el(card,'div',null,'row')
  U.btn(row,'ออกจากบทฝึก',()=>{stop();onExit?.()},'link')
  if(!step.done)U.btn(row,step.button||'ต่อไป',()=>go(i+1))
  else U.el(row,'small','ขั้นที่ '+(i+1)+' จาก '+steps.length)
  const target=find()
  if(target){
   const r=target.getBoundingClientRect(),room=innerHeight-card.offsetHeight-44
   const top=r.height<=room?Math.min(innerHeight*.18,room-r.height+16):room-r.height+16
   if(getComputedStyle(target).position==='sticky'){if(r.top<0)scrollTo({top:0,behavior:'instant'})}
   else scrollTo({top:Math.max(0,scrollY+r.top-top),behavior:'instant'})
  }
  card.focus({preventScroll:true})
 }
 function stop(){
  over=true;cancelAnimationFrame(frame);clearTimeout(wait)
  types.forEach(t=>removeEventListener(t,guard,{capture:true}))
  ring.remove();card.remove();document.body.style.paddingBottom=''
 }
 go(0);frame=requestAnimationFrame(place)
 return {stop,get step(){return i}}
}
})()
