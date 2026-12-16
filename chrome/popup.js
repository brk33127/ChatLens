const $=id=>document.getElementById(id)
const go=$('go'),limit=$('limit'),clearButton=$('clear')
let tab,preview
function say(text,bad=false){$('status').className=bad?'bad':'';$('status').textContent=text}
async function call(...args){
 const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:recent,args})
 if(!frame?.result||frame.result.error)throw Error(frame?.result?.error||'Page did not respond.')
 return frame.result
}
async function start(){
 const prefs=await chrome.storage.local.get('limit')
 if([30,150,300].includes(prefs.limit))limit.value=prefs.limit
 ;[tab]=await chrome.tabs.query({active:true,currentWindow:true})
 if(!tab.url?.startsWith('https://web.whatsapp.com/'))throw Error('Open a group in WhatsApp Web.')
 preview=await call(null)
 $('name').textContent=preview.name
 $('hint').textContent=preview.verified?'Group ID detected.':'No group ID available. Check the name and participant list before continuing.'
 $('consent').onchange=()=>{go.disabled=!$('consent').checked}
}
start().catch(e=>{$('name').textContent='No group selected';$('hint').textContent=e.message})
limit.onchange=()=>chrome.storage.local.set({limit:Number(limit.value)})
go.onclick=async()=>{
 if(!$('consent').checked)return
 $('consent').disabled=true
 go.disabled=limit.disabled=clearButton.disabled=true
 say('Reading… Keep this popup open and stay in the same chat.')
 try{
 await chrome.runtime.sendMessage({clear:true})
 const data=await call(preview.key,Number(limit.value))
 if(!data.rows.length)throw Error('No readable text found.')
 if(!await chrome.runtime.sendMessage(data))throw Error('Local bridge unavailable. Check your installation.')
 say('Ready · '+data.rows.length+' texts, '+data.skipped+' skipped. Ask Codex to summarize the latest group messages.')
 go.textContent='Prepared'
 }catch(e){say(e.message+' Close and reopen the extension.',true)}
 finally{clearButton.disabled=false}
}
clearButton.onclick=async()=>{
 await chrome.runtime.sendMessage({clear:true})
 say('Local copy cleared.')
}
