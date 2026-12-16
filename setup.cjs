const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto')
const {spawnSync}=require('child_process')
process.chdir(__dirname)
const win=process.platform==='win32',mac=process.platform==='darwin'
const name='chat_reader_codex',host='local.'+name+'.read'
const registry='HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\'+host
const root=mac?path.join(os.homedir(),'Library/Application Support/Google/Chrome'):path.join(process.env.XDG_CONFIG_HOME||path.join(os.homedir(),'.config'),'google-chrome')
const dest=win?path.resolve('host.json'):path.join(root,'NativeMessagingHosts',host+'.json')
const bridge=path.resolve('bridge.cjs')
const run=(cmd,args)=>spawnSync(cmd,args,{encoding:'utf8',windowsHide:true})
const requireOK=r=>{if(r.status!==0)throw Error(r.error?.message||r.stderr||r.stdout||'Command failed')}
function locate(){
 const names=win?['codex.exe','codex.cmd']:['codex']
 for(const dir of (process.env.PATH||'').split(path.delimiter).filter(Boolean)){
   for(const n of names){
     const f=path.join(dir.replace(/^"|"$/g,''),n)
     if(fs.existsSync(f))return f
   }
 }
 if(mac&&fs.existsSync('/Applications/Codex.app/Contents/Resources/codex'))return '/Applications/Codex.app/Contents/Resources/codex'
 if(win){
   const r=run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"(Get-AppxPackage OpenAI.Codex | Select-Object -First 1).InstallLocation"])
   if(r.stdout?.trim()){
     const file=path.join(r.stdout.trim(),'app','resources','codex.exe')
     if(fs.existsSync(file))return file
   }
 }
 throw Error('Codex CLI not found. Make codex available on PATH and restart your terminal.')
}
function main(){
 if(!['win32','darwin','linux'].includes(process.platform)||Number(process.versions.node.split('.')[0])<22)throw Error('Use desktop Windows, macOS or Linux with Node.js 22+.')
 const test=process.argv[2]==='--test'
 const exe=test?null:locate()
 const cli=(...args)=>{
   if(win&&exe.toLowerCase().endsWith('.cmd')){
     const shim=path.join(path.dirname(exe),'node_modules','@openai','codex','bin','codex.js')
     if(!fs.existsSync(shim))throw Error('Unsupported CLI wrapper. Put codex.exe on PATH.')
     return run(process.execPath,[shim,...args])
   }
   return run(exe,args)
 }
 if(!test){
   requireOK(cli('mcp','add','--help'))
   if(cli('mcp','get',name).status===0||fs.existsSync(dest)||(win&&run('reg.exe',['query',registry]).status===0))throw Error('An installation already exists. Check README.md before changing it.')
 }
 for(const file of ['test-recent.cjs','test-bridge.cjs']){
   const result=run(process.execPath,[file])
   requireOK(result)
   console.log(result.stdout.trim())
 }
 if(test)return
 const key=crypto.generateKeyPairSync('rsa',{modulusLength:2048}).publicKey.export({format:'der',type:'spki'})
 const id=crypto.createHash('sha256').update(key).digest('hex').slice(0,32).replace(/./g,x=>String.fromCharCode(97+parseInt(x,16)))
 const files=[]
 const write=(file,data,mode=0o600)=>{
   fs.writeFileSync(file,typeof data==='string'?data:JSON.stringify(data,null,2),{flag:'wx',mode})
   files.push(file)
 }
 const quote=s=>"'"+s.replaceAll("'","'\\''")+"'"
 const wrapper=path.resolve(win?'host.cmd':'host.sh')
 let registered=false
 try{
   write('secret.json',JSON.stringify(crypto.randomBytes(32).toString('hex')))
   write('chrome/manifest.json',{...require('./template.json'),key:key.toString('base64')})
   write(wrapper,win?'@echo off\r\n"'+process.execPath+'" "%~dp0bridge.cjs" host\r\n':'#!/bin/sh\nexec '+quote(process.execPath)+' '+quote(bridge)+' host\n',0o700)
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   write(dest,{name:host,description:'Chat Reader for Codex',path:wrapper,type:'stdio',allowed_origins:['chrome-extension://'+id+'/']})
   if(win){
     requireOK(run('reg.exe',['add',registry,'/ve','/t','REG_SZ','/d',dest]))
     registered=true
   }
   requireOK(cli('mcp','add',name,'--',process.execPath,bridge))
 }catch(e){
   if(registered)run('reg.exe',['delete',registry,'/ve','/f'])
   for(const f of files.reverse())fs.unlinkSync(f)
   throw e
 }
 console.log('Restart Codex. In chrome://extensions enable Developer mode and load unpacked:',path.resolve('chrome'))
 console.log('Native host:',dest)
}
try{main()}catch(e){console.error('Setup failed:',e.message);process.exitCode=1}
