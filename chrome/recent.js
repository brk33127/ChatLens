async function recent(token,limit=150){
 const error={error:'Chat changed or could not be verified. Open the group at its latest message and retry.'}
 if(location.origin!=='https://web.whatsapp.com')return error
 const main=document.querySelector('#main'),head=main?.querySelector('header')
 const lines=()=>head?.innerText.trim().split('\n').map(x=>x.trim()).filter(Boolean)||[]
 const name=lines()[0]
 const valid=()=>!!name&&document.querySelector('#main')===main&&main.querySelector('header')===head&&lines()[0]===name
 if(!valid())return error
 const boxSelector='[data-pre-plain-text]'
 const anchors=Array.from(main.querySelectorAll(boxSelector),b=>b.closest('[data-id]'))
 if(!anchors.length||anchors.some(a=>!a))return error
 const keys=anchors.map(a=>a.getAttribute('data-id'))
 const remote=k=>/^(?:true|false)_(\d+(?:-\d+)?@g\.us)_/.exec(k)?.[1]
 const bound=remote(keys[0])
 const participantList=()=>lines().slice(1).some(s=>/[^,،]+[,،]\s*[^,،]+/.test(s)&&!/(son görülme|last seen|yesterday|dün|bugün|today|online|çevrimiçi)/i.test(s))
 if(!bound&&!participantList())return {error:'Open a group with a visible participant list. Direct chats are unsupported.'}
 if(keys.some(k=>bound?remote(k)!==bound:!/^[-\w+/=]{16,}$/.test(k)))return error
 const last=globalThis.__groupPreview
 delete globalThis.__groupPreview
 if(!token){
   const key=crypto.randomUUID()
   globalThis.__groupPreview={key,head,name,anchors,keys,time:Date.now()}
   setTimeout(()=>{if(globalThis.__groupPreview?.key===key)delete globalThis.__groupPreview},90000)
   return {name,key,verified:!!bound}
 }
 if(![30,150,300].includes(limit)||last?.key!==token||last.name!==name||last.head!==head||Date.now()-last.time>90000||!anchors.some((a,i)=>last.anchors.some((old,j)=>a===old&&keys[i]===last.keys[j])))return error
 let pane=main.querySelector(boxSelector)?.parentElement
 while(pane&&pane!==main&&!(pane.clientHeight>100&&pane.scrollHeight>pane.clientHeight&&/auto|scroll/.test(getComputedStyle(pane).overflowY)))pane=pane.parentElement
 if(!pane||pane===main)pane=null
 const reverse=pane&&getComputedStyle(pane).flexDirection==='column-reverse'
 const bottom=()=>reverse?0:pane.scrollHeight-pane.clientHeight
 if(pane&&Math.abs(bottom()-pane.scrollTop)>100)return {error:'Scroll to the latest message and try again.'}
 const seen=new Map(),miss=new Set()
 let previous=null,stale=0,group=bound,steps=0
 try{
 for(;steps<Math.max(80,limit/2);steps++){
 if(!valid()||(!bound&&!participantList())||pane&&!main.contains(pane))return error
 const boxes=Array.from(main.querySelectorAll(boxSelector))
 const page=boxes.map(b=>b.closest('[data-id]'))
 if(!page.length||page.some(e=>!e))return error
 const ids=page.map(e=>e.getAttribute('data-id'))
 if(new Set(ids).size!==ids.length||previous&&!ids.some((id,i)=>previous.get(id)===page[i]))return error
 previous=new Map(ids.map((id,i)=>[id,page[i]]))
 const n=seen.size+miss.size
 for(let i=boxes.length-1;i>=0;i--){
 const id=ids[i],box=boxes[i]
 const g=/^(?:true|false)_(\d+(?:-\d+)?@g\.us)_/.exec(id)?.[1]
 if(g){if(!bound||group!==g)return error;group=g}
 else if(group||!/^[-\w+/=]{16,}$/.test(id))return error
 if(seen.has(id))continue
 const bodies=Array.from(box.querySelectorAll('span.selectable-text')).filter(e=>e.closest(boxSelector)===box&&!e.closest('[data-testid="quoted-message"],[data-testid="quoted-message-body"],blockquote'))
 const text=bodies.length===1?bodies[0].innerText.trim():''
 if(!text||box.querySelector('video,audio,img[src^="blob:"]')){miss.add(id);continue}
 miss.delete(id)
 const stamp=box.getAttribute('data-pre-plain-text').match(/^\[[^\]]{1,60}\]/)?.[0]||'?'
 seen.set(id,[stamp,text])
 if(seen.size===limit)break
 }
 stale=n===seen.size+miss.size?stale+1:0
 if(!pane||seen.size>=limit||stale>=6)break
 pane.scrollTop-=Math.floor(pane.clientHeight*.6)
 await new Promise(resolve=>setTimeout(resolve,350))
 }
 if(!valid())return error
 return {rows:Array.from(seen.values()).reverse(),skipped:miss.size}
 }finally{if(pane&&valid()&&main.contains(pane))pane.scrollTop=bottom()}
}
if(typeof module!=='undefined')module.exports=recent
