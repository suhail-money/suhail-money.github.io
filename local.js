/* Keeps every document in this phone's storage and offers the db/user calls index.html makes. Nothing is sent anywhere. */
const Local=(()=>{
const KEY='amwali-data',BK='amwali-backup-at',KINDS=['cfg','bill','cat','acct','tx'];
let subs=[];
const read=()=>{const t=localStorage.getItem(KEY);return t?JSON.parse(t):{}};
const snap=()=>{const d=read();return{docs:Object.keys(d).map(id=>({id,data:()=>d[id]})),metadata:{fromCache:false}}};
const fire=()=>subs.forEach(f=>f(snap()));
const change=fn=>{const d=read();fn(d);localStorage.setItem(KEY,JSON.stringify(d));if(!localStorage.getItem(BK+'-0'))localStorage.setItem(BK+'-0',Date.now());fire()};
const col={doc:id=>({set:async v=>change(d=>{d[id]=v}),update:async v=>change(d=>{if(!d[id])throw{code:'invalid_argument'};Object.assign(d[id],v)}),delete:async()=>change(d=>{delete d[id]})}),onSnapshot(f){subs.push(f);setTimeout(()=>f(snap()))}};
addEventListener('storage',e=>e.key==KEY&&fire());
window.claude={use:async n=>{if(n=='db'){read();return{collection:()=>col}}return n=='user'?{id:async()=>'me'}:null}};
navigator.storage?.persist?.().catch(()=>{});
/* an update downloads in the background; once ready, reload into it unless something is being typed */
if('serviceWorker' in navigator){const old=navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{const q=document.getElementById('quick'),g=document.getElementById('dlg');if(old&&!q?.value&&!g?.open)location.reload()})}
const at=()=>+localStorage.getItem(BK)||0,days=t=>Math.floor((Date.now()-t)/864e5);
const last=()=>at()?'آخر نسخة احتياطية: '+(days(at())?'قبل '+days(at())+' يوم':'اليوم'):'ما حفظت نسخة احتياطية للحين. لو ضاع الجوال أو حذفت التطبيق تضيع بياناتك.';
const due=()=>{const t=at()||+localStorage.getItem(BK+'-0');return t&&days(t)>=(at()?30:7)};
async function backup(){
 const d=new Date(),name=`suhail-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
 const file=new File([JSON.stringify({app:'amwali',v:1,docs:read()})],name,{type:'application/json'});
 try{
  if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file]});
  else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)}
  localStorage.setItem(BK,Date.now());return'جهزت النسخة. تأكد إنها انحفظت عندك'}
 catch(e){return e.name=='AbortError'?'ما انحفظت النسخة':'ما قدرت أحفظ النسخة'}}
/* a backup is checked in full before it replaces anything */
function check(t){const j=JSON.parse(t),o=j.docs;if(j.app!='amwali'||!o||typeof o!='object'||Array.isArray(o)||o.cfg?.k!='cfg')throw 0;
 const num=v=>typeof v=='number'&&isFinite(v),str=v=>typeof v=='string';
 for(const [id,x] of Object.entries(o)){if(!/^[\w-]{1,60}$/.test(id)||id=='__proto__'||!KINDS.includes(x?.k))throw 0;
  if(x.k=='cfg'?!(num(x.income)&&num(x.payday)&&x.payday>=1&&x.payday<=31):x.k=='acct'?!(num(x.bal)&&str(x.name)):x.k=='tx'?!(num(x.amt)&&num(x.at)&&str(x.to)&&str(x.note)):!(num(x.amt)&&str(x.name)))throw 0}
 return o}
function restore(done){
 const g=document.getElementById('dlg');
 g.innerHTML=`<h2 id="dh">استرجع نسخة احتياطية</h2><p class="sub" style="margin-bottom:14px">النسخة بتحل محل البيانات الموجودة على هذا الجوال.</p><label>اختر ملف النسخة<input class="field" type="file" id="rf" accept=".json,application/json" style="padding:10px"></label><label>أو الصق محتواها<textarea class="field" id="rt" style="height:90px;padding:10px"></textarea></label><p class="warn" id="re" role="alert"></p><div class="row"><button class="pri" id="rok">استرجع</button><button id="rno">إلغاء</button></div>`;
 g.showModal();const $=i=>document.getElementById(i);
 $('rno').onclick=()=>g.close();
 $('rok').onclick=async()=>{try{let old;const fl=$('rf').files[0],o=check(fl?await fl.text():$('rt').value);old=localStorage.getItem(KEY);localStorage.setItem(KEY,JSON.stringify(o));localStorage.setItem(BK+'-0',Date.now());g.close();fire();done('رجعت النسخة',old&&JSON.parse(old).cfg?()=>{localStorage.setItem(KEY,old);fire()}:null)}catch(e){$('re').textContent='هذي مو نسخة صالحة من سهيل. بياناتك الحالية ما تغيرت.'}};
}
/* start over: everything the app keeps on this phone goes; what it returns puts it all back, for as long as the app stays open */
function wipe(){const o={};for(const k of Object.keys(localStorage))if(k.startsWith('amwali-')){o[k]=localStorage.getItem(k);localStorage.removeItem(k)}
 fire();return()=>{for(const k of Object.keys(localStorage))if(k.startsWith('amwali-'))localStorage.removeItem(k);for(const k in o)localStorage.setItem(k,o[k]);fire()}}
return{backup,restore,last,due,wipe}})();
