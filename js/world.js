// ฉากร้านยาเต็มพื้นที่ วาดใหม่ตามขนาดจอ ไม่ยืดภาพ
(()=>{
'use strict'
const A=window.RX_ART,D=window.RX_CONTENT,U=window.RX_UI
const wide=matchMedia('(min-width:960px),(min-width:640px) and (orientation:landscape)')
const calm=matchMedia('(prefers-reduced-motion:reduce)')
// page ต้องมี .spot คือบริเวณที่ให้เคาน์เตอร์และลูกค้ายืน
U.world=function(page,{people=3,walk=false,queue=false,pace=100,lamps=true,done}={}){
 if(!A){done?.();return}
 const mini=page.classList.contains('mini'),spot=page.querySelector('.spot')||page
 const box=document.createElement('div'),c=U.el(box,'canvas'),still=document.createElement('canvas'),x=c.getContext('2d')
 box.className='world';box.setAttribute('aria-hidden','true');page.prepend(box)
 let visitor=0,seen='',at,step=queue?16:walk&&!calm.matches?0:99
 function layout(){
  const r=page.getBoundingClientRect()
  if(!r.width||!r.height)return
  // ข้อความเหนือฉากกินที่เท่าไร ภาพย่อให้พอดีกับที่เหลือ
  const text=[...spot.parentNode.children].filter(n=>spot!==page&&n!==spot).reduce((n,v)=>n+v.offsetHeight+12,10)
  const w0=spot.getBoundingClientRect().width,tall=Math.min(r.height,innerHeight)
  const z=Math.max(2,Math.floor(queue&&!wide.matches?w0/108:mini?r.width/108:wide.matches?Math.min(w0/150,(tall-text)/94):page.classList.contains('full')?Math.min(w0/100,innerHeight*.5/84):Math.min(w0/112,innerHeight*.34/70)))
  page.style.setProperty('--px',z+'px')
  const p=page.getBoundingClientRect(),s=spot.getBoundingClientRect(),key=[z,p.width,p.height,s.left-p.left,s.width,s.bottom-p.top].join()
  if(key===seen)return
  seen=key
  const W=Math.ceil(p.width/z),H=Math.ceil(p.height/z)
  c.width=still.width=W;c.height=still.height=H
  c.style.width=W*z+'px';c.style.height=H*z+'px'
  backdrop(still.getContext('2d'),W,H,Math.round((s.left-p.left)/z),Math.floor(s.width/z),Math.round((s.bottom-p.top)/z)-86)
  draw()
 }
 function backdrop(g,W,H,left,w,Y){
  const fill=(X,y,ww,h,k)=>{g.fillStyle=A.palette[k];g.fillRect(X,y,ww,h)},put=(n,X,y)=>A.draw(g,n,Math.round(X),y,1,0)
  g.fillStyle='#ffefcb';g.fillRect(0,0,W,H);fill(0,Y+49,W,8,'t');fill(0,Y+57,W,3,'h')
  for(let j=0;Y+60+j*10<H;j++)for(let i=0;i*16<W;i++){fill(i*16,Y+60+j*10,16,10,(i+j)%2?'a':'w');fill(i*16,Y+60+j*10,16,1,'i')}
  if(!mini){
   for(let i=0;i*10<W;i++){fill(i*10,0,10,6,i%2?'w':'r');fill(i*10+1,6,8,1,i%2?'s':'d')}
   if(lamps&&w>=150&&Y>=7)for(let X=left+76;X<W;X+=52)put('bg_lamp',X,7)
  }
  // จัดของเรียงจากซ้ายไปขวา เพิ่มชั้นยาเมื่อมีที่
  const row=[['counter',56,43],['shelf',36,17]]
  if(queue&&w<150)row.pop()
  if(queue||w>=150)row.unshift(['bg_door',57,5])
  let used=row.reduce((n,v)=>n+v[1],0)
  while(used+36+8*(row.length+2)<=w){row.push(['shelf',36,17]);used+=36}
  const gap=Math.min(16,(w-used)/(row.length+1))
  let X=left+(w-used-gap*(row.length-1))/2
  at={Y,door:null}
  for(const [n,size,y] of row){
   if(n==='counter'){at.counter=Math.round(X);put('bg_sign',X+2,Y+(w>=150?11:9))}
   else put(n,X,Y+y)
   if(n==='bg_door'){at.door=Math.round(X);put('bg_rug',X+7,Y+64)}
   X+=size+gap
   if(gap>13&&n!=='bg_door')put('bg_plant',X-gap/2-5,Y+41)
  }
  }
 function draw(){
  if(!at)return
  x.clearRect(0,0,c.width,c.height);x.drawImage(still,0,0)
  const {Y,counter:C,door}=at
  A.draw(x,'pharmacist',C+20,Y+29,1,0);A.draw(x,'counter',C,Y+43,1,0)
  const from=door==null?-18:door+20
  const customers=queue?[D.customers[visitor]]:D.customers.slice(0,people)
  customers.forEach((v,i)=>{
   // ออกจากร้านทางประตูเดิมก่อนเปลี่ยนเป็นคนถัดไป
   const leaving=queue&&step>=22
   const t=leaving?(36-step)/14:Math.min(1,(step-5*i)/16)
   if(t<0)return
   const to=Math.max(C+30,44)-20*i
   const px=Math.round(from+(to-from)*t),py=Y+Math.round((door==null?60:38)+(door==null?0:22)*Math.min(1,t*2))
   if(leaving){x.save();x.translate(2*px+A.size(v.sprite).width,0);x.scale(-1,1)}
   A.draw(x,v.sprite,px,py,1,t<1?step%2:0)
   if(leaving)x.restore()
  })
 }
 let frame
 const observer=new ResizeObserver(queue?()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}:layout)
 observer.observe(page);layout()
 // ฉากวนไม่เปลี่ยนช่วงเอง ผู้เรียกเป็นผู้หยุดภาพ
 if(queue){
  let tick=null,paused=true
  function update(){
   clearInterval(tick);tick=null
   if(calm.matches){step=16;draw();return}
   if(paused||document.hidden)return
   tick=setInterval(()=>{
    if(!c.isConnected)return dispose()
    if(++step>36){step=0;visitor=(visitor+1)%D.customers.length}
    draw()
   },pace)
  }
  function dispose(){
   clearInterval(tick)
   observer.disconnect();cancelAnimationFrame(frame)
   calm.removeEventListener('change',update)
   document.removeEventListener('visibilitychange',update)
  }
  calm.addEventListener('change',update)
  document.addEventListener('visibilitychange',update)
  if(!calm.matches){step=0;draw()}
  return {dispose,pause(value){if(value!==paused){paused=value;update()}}}
 }
 if(!walk)return
 if(step>=99){done?.();return}
 const timer=setInterval(()=>{
  if(!c.isConnected)return clearInterval(timer)
  step++;draw()
  if(step>=28){clearInterval(timer);done?.()}
 },78)
}
// หน้าแบบฉาก: ร้านอยู่ซ้ายหรือบน สิ่งที่ต้องกดอยู่ขวาหรือล่าง
U.stage=function(parent,cls=''){
 const page=U.el(parent,'div',null,'stagepage '+cls),sign=U.el(page,'div',null,'sign')
 const col=cls==='full'?null:U.el(page,'div',null,'col')
 return {page,sign,col,spot:()=>U.el(sign,'div',null,'spot')}
}
})()
