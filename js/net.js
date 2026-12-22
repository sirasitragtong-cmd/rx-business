(()=>{
 const url=window.RX_SERVER,available=!!url&&location.protocol!=='file:'
 async function createRoom(){
  if(!available)throw Error('ห้องออนไลน์ยังไม่พร้อม')
  const res=await fetch(url+'/rooms',{method:'POST',signal:AbortSignal.timeout(15000)})
  if(!res.ok)throw Error('สร้างห้องไม่ได้ กรุณาลองใหม่')
  return res.json()
 }
 function connect({code,as,name,token,onState,onWelcome,onError,onStatus}){
  let socket,closed=false,delay=500,timer,online=false
  const queue=[]
  function open(){
   onStatus?.('connecting')
   socket=new WebSocket(url.replace(/^http/,'ws')+'/rooms/'+encodeURIComponent(code)+'/ws')
   socket.onopen=()=>socket.send(JSON.stringify({t:'hello',as,name,token}))
   socket.onmessage=e=>{
    const m=JSON.parse(e.data)
    if(m.t==='error'){
     if(!online||m.code==='kicked')close()
     onError?.(m)
    }
    if(m.t==='welcome'){
     token=m.token||token
     onWelcome?.(m)
     online=true;delay=500;onStatus?.('online')
     while(queue.length)socket.send(queue.shift())
    }
    if(m.t==='state')onState?.(m)
   }
   socket.onclose=()=>{
    online=false
    if(closed)return
    onStatus?.('offline')
    timer=setTimeout(open,Math.min(8000,delay+Math.random()*delay*.3))
    delay=Math.min(delay*2,8000)
   }
  }
  function close(){closed=true;clearTimeout(timer);socket?.close();onStatus?.('offline')}
  if(available)open()
  else onError?.({message:'ห้องออนไลน์ยังไม่พร้อม'})
  return {close,send(m){
   const json=JSON.stringify(m)
   if(online&&socket.readyState===1)socket.send(json)
   else if(!closed&&queue.length<30)queue.push(json)
  }}
 }
 window.RX_NET={available,createRoom,connect}
})()
