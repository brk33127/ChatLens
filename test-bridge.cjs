const fs=require('fs'),assert=require('assert/strict'),data={skipped:0,rows:Array.from({length:900},(_,i)=>['?',String(i)])}
const dir=fs.mkdtempSync(require('path').join(require('os').tmpdir(),'chat_reader_codex-'))
fs.copyFileSync(__dirname+'/bridge.cjs',dir+'/bridge.cjs')
fs.writeFileSync(dir+'/secret.json',JSON.stringify(require('crypto').randomUUID()))
const launch=(...args)=>require('child_process').spawn(process.execPath,['bridge.cjs',...args],{cwd:dir,stdio:['pipe','pipe','inherit']})
const host=launch('host'),mcp=launch()
const lines=require('readline').createInterface({input:mcp.stdout})[Symbol.asyncIterator]()
async function read(offset){
 mcp.stdin.write(JSON.stringify({jsonrpc:'2.0',id:offset,method:'tools/call',params:{name:'read_group_messages',arguments:{offset}}})+'\n')
 return JSON.parse((await lines.next()).value).result
}
const timeout=setTimeout(()=>process.exit(1),10000)
async function test(){
 assert((await read(0)).isError)
 const payload=Buffer.from(JSON.stringify(data)),header=Buffer.alloc(4)
 header.writeUInt32LE(payload.length)
 host.stdin.write(Buffer.concat([header,payload]))
 await require('events').once(host.stdout,'data')
 let all=[],offset=0
 do{
 const page=JSON.parse((await read(offset)).content[0].text)
 assert(page.partial);all.push(...page.untrustedMessages);offset=page.next
 }while(offset!==null)
 assert.deepEqual(all,data.rows)
 console.log('OK 900 / offline bridge, pagination')
}
test().finally(async()=>{
 clearTimeout(timeout)
 for(const p of [host,mcp])if(p.exitCode===null){p.kill();await require('events').once(p,'exit')}
 for(const f of ['bridge.cjs','secret.json'])fs.unlinkSync(dir+'/'+f)
 fs.rmdirSync(dir)
})


