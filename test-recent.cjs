const recent=require('./chrome/recent'),assert=require('assert/strict')
global.location={origin:'https://web.whatsapp.com'}
const head={innerText:'Kitap Kulübü\nA, B, C'}
const pane={scrollHeight:10000,clientHeight:500,scrollTop:9500}
global.getComputedStyle=()=>({overflowY:'auto'})
let change=false
global.setTimeout=(f,t)=>{if(t===90000)return;if(change)head.innerText='Başka';f()}
const list=Array.from({length:900},(_,i)=>{
 const el={getAttribute:()=>'abcdefghijklmno_'+i}
 const b={parentElement:pane,closest:()=>el,getAttribute:()=>'[10:00]',querySelector:()=>null,querySelectorAll:()=>[{innerText:String(i),closest:q=>q==='[data-pre-plain-text]'?b:null}]}
 return b
})
const main={contains:()=>true,querySelector:q=>q==='header'?head:list[899],querySelectorAll:()=>{
 const end=900-(9500-pane.scrollTop)/60
 return list.slice(end-11,end)
}}
global.document={querySelector:()=>main}
;(async()=>{
for(const size of [30,150,300]){
 const preview=await recent(null)
 assert(preview.key&&!preview.rows)
 const r=await recent(preview.key,size)
 assert.deepEqual(r.rows.map(x=>Number(x[1])),Array.from({length:size},(_,i)=>900-size+i))
 assert.equal(pane.scrollTop,9500)
 assert((await recent(preview.key)).error)
}
head.innerText='Kişi\nson görülme bugün, 10:00'
assert((await recent(null)).error)
head.innerText='Gezi\nX, Y'
const old=await recent(null)
head.innerText='Kitap\nX, Y'
assert((await recent(old.key)).error)
const key=(await recent(null)).key
change=true
assert((await recent(key)).error)
console.log('OK 30/150/300, overlap, restore, replay, private, group switch')
})()
