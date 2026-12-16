let port
chrome.runtime.onMessage.addListener((data,sender,reply)=>{
 port?.disconnect()
 if(data.clear){reply(true);return}
 const p=port=chrome.runtime.connectNative('local.chat_reader_codex.read')
 p.onMessage.addListener(()=>reply(true))
 p.onDisconnect.addListener(()=>{void chrome.runtime.lastError;if(port===p)port=null;reply(false)})
 p.postMessage(data)
 return true
})

