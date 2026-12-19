// الأساس: التواريخ، التشفير، التخزين المشفّر
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
class Raw{constructor(s){this.s=s}toString(){return this.s}}
export const raw=s=>new Raw(s??'');
export const esc=v=>v instanceof Raw?v.s:Array.isArray(v)?v.map(esc).join(''):v===null||v===undefined||v===false?'':String(v).replace(/[&<>"'`]/g,c=>'&#'+c.charCodeAt(0)+';');
export const h=(st,...v)=>new Raw(st.reduce((a,s,i)=>a+s+(i<v.length?esc(v[i]):''),''));
export const uid=()=>{const b=crypto.getRandomValues(new Uint8Array(9));return Array.from(b,x=>'abcdefghijkmnpqrstuvwxyz23456789'[x%32]).join('')};
/* ---------- التواريخ: نصوص YYYY-MM-DD محلية ---------- */
const p2=n=>String(n).padStart(2,'0');
let NOW=null;export const setNow=d=>{NOW=d};
export const now=()=>NOW?new Date(NOW):new Date();
export const iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
export const today=()=>iso(now());
export const hm=(d=now())=>`${p2(d.getHours())}:${p2(d.getMinutes())}`;
export const D=s=>{const[a,b,c]=String(s).slice(0,10).split('-').map(Number);return new Date(a,b-1,c)};
export const add=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
export const diff=(a,b)=>Math.round((D(a)-D(b))/864e5);
export const dow=s=>D(s).getDay();
export const isWork=s=>dow(s)<5;
export const addWork=(s,n)=>{let d=s,k=n;while(k>0){d=add(d,1);if(isWork(d))k--}return d};
export const workBetween=(a,b)=>{let n=0;for(let d=a;d<b;d=add(d,1))if(isWork(add(d,1)))n++;return n};
export const weekStart=s=>add(s,-dow(s));
export const DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
export const MON=['كانون الثاني','شباط','آذار','نيسان','أيار','حزيران','تموز','آب','أيلول','تشرين الأول','تشرين الثاني','كانون الأول'];
export const fd=s=>s?`${D(s).getDate()} ${MON[D(s).getMonth()]}`:'—';
export const fdy=s=>s?`${fd(s)} ${D(s).getFullYear()}`:'—';
export const fday=s=>`${DAYS[dow(s)]} ${fd(s)}`;
export const fm=m=>`${MON[+m.slice(5,7)-1]} ${m.slice(0,4)}`;
export const monthEnd=m=>iso(new Date(+m.slice(0,4),+m.slice(5,7),0));
export const ago=s=>{const n=diff(today(),s);return n===0?'اليوم':n===1?'أمس':n===2?'قبل يومين':n<0?fd(s):n<=10?`قبل ${n} أيام`:`قبل ${n} يوماً`};
export const plural=(n,one,two,few,many)=>n===1?one:n===2?two:n>=3&&n<=10?`${n} ${few}`:`${n} ${many}`;
export const stamp=()=>now().toISOString();
export const fts=t=>{const d=new Date(t);return `${fd(iso(d))} ${hm(d)}`};
/* ---------- التشفير: AES-256-GCM و PBKDF2-SHA-256 ---------- */
const te=new TextEncoder(),td=new TextDecoder(),S=crypto.subtle;
export const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
export const b64=u=>{let s='';u=new Uint8Array(u);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
export const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const ITER=600000;
async function kek(pass,salt,iter=ITER){const k=await S.importKey('raw',te.encode(pass.normalize('NFKC').trim()),'PBKDF2',false,['deriveKey']);return S.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
export const impKey=r=>S.importKey('raw',r,'AES-GCM',false,['encrypt','decrypt']);
export async function encB(key,bytes,aad=''){const iv=rnd(12);const c=new Uint8Array(await S.encrypt({name:'AES-GCM',iv,additionalData:te.encode(aad)},key,bytes));const o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o}
export async function decB(key,o,aad=''){return new Uint8Array(await S.decrypt({name:'AES-GCM',iv:o.subarray(0,12),additionalData:te.encode(aad)},key,o.subarray(12)))}
const pipe=async(b,t)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
export const deflate=b=>pipe(b,new CompressionStream('deflate-raw'));
export const inflate=b=>pipe(b,new DecompressionStream('deflate-raw'));
export const encJ=async(k,o,aad)=>encB(k,await deflate(te.encode(JSON.stringify(o))),aad);
export const decJ=async(k,b,aad)=>JSON.parse(td.decode(await inflate(await decB(k,b,aad))));
export async function wrap(pass,rawKey){const salt=rnd(16);return{salt:b64(salt),iter:ITER,w:b64(await encB(await kek(pass,salt),rawKey,'wrap'))}}
export async function unwrap(pass,o){return decB(await kek(pass,unb64(o.salt),o.iter),unb64(o.w),'wrap')}
const A32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const code=(g=4,n=4)=>Array.from({length:g},()=>Array.from(rnd(n),x=>A32[x%32]).join('')).join('-');
export const normCode=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/(.{4})(?=.)/g,'$1-');
/* ---------- الملفات المتبادلة: رأس ظاهر بلا معلومات + محتوى مشفّر ---------- */
const TAG='WASHAPP1';
export async function sealPass(type,obj,pass){const salt=rnd(16);const c=await encJ(await kek(pass,salt),obj,TAG+type);return[TAG,type,b64(salt),b64(c)].join('.')}
export async function sealKey(type,obj,rawKey,kid){const c=await encJ(await impKey(unb64(rawKey)),obj,TAG+type+kid);return[TAG,type,kid,b64(c)].join('.')}
export function parsePack(txt){const m=String(txt).match(/WASHAPP1\.([A-Z]{2})\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)/);return m?{type:m[1],k:m[2],c:m[3]}:null}
export const openPass=async(p,pass)=>decJ(await kek(pass,unb64(p.k)),unb64(p.c),TAG+p.type);
export const openKey=async(p,rawKey)=>decJ(await impKey(unb64(rawKey)),unb64(p.c),TAG+p.type+p.k);
/* ---------- IndexedDB ---------- */
let DB=null,dbn='wash';
const rq=r=>new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)});
export async function openDB(name){if(name&&name!==dbn){DB?.close();DB=null;dbn=name}if(DB)return DB;const r=indexedDB.open(dbn,1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv')};return DB=await rq(r)}
const st=async m=>(await openDB()).transaction('kv',m).objectStore('kv');
export const kv={get:async k=>rq((await st('readonly')).get(k)),put:async(k,v)=>rq((await st('readwrite')).put(v,k)),del:async k=>rq((await st('readwrite')).delete(k)),keys:async()=>rq((await st('readonly')).getAllKeys()),clear:async()=>rq((await st('readwrite')).clear())};
/* ---------- الخزنة ---------- */
let KEY=null,PKEY=null;
export const COLS=['cfg','tasks','plan','visits','issues','incidents','moves','works','leaves','meetings','routine','handled','kobo','sync','log','drafts','notes','disp','fold'];
export const S0=()=>({cfg:{},tasks:[],plan:[],visits:[],issues:[],incidents:[],moves:[],works:[],leaves:[],meetings:[],routine:{},handled:{},kobo:{},sync:{},log:[],drafts:{},notes:[],disp:[],fold:{}});
export let st8=S0();export let perf=null;
export const isOpen=()=>!!KEY;export const perfOpen=()=>!!PKEY;
export const hasVault=async()=>!!(await kv.get('vault'));
/* الجلسة: مفتاح مؤقت يبقى بعد تحديث الصفحة فقط، ويزول بإغلاق التطبيق أو قفله */
const SS={get:k=>{try{return sessionStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{sessionStorage.setItem(k,v)}catch{}},del:k=>{try{sessionStorage.removeItem(k)}catch{}}};
async function sessStart(rk){const sk=rnd(32);await kv.put('sess',await encB(await impKey(sk),rk,'sess'));SS.set('sk',b64(sk));sessTouch()}
export const sessTouch=()=>SS.set('la',String(Date.now()));
export async function sessEnd(){SS.del('sk');SS.del('la');await kv.del('sess')}
export async function sessResume(){const sk=SS.get('sk'),la=+SS.get('la'),b=await kv.get('sess');if(!b)return false;if(!sk||!la){await sessEnd();return false}try{const rk=await decB(await impKey(unb64(sk)),b,'sess');KEY=await impKey(rk);rk.fill(0);await loadAll();if(Date.now()-la>(st8.cfg.al||5)*6e4)throw 0;return true}catch{KEY=null;st8=S0();await sessEnd();return false}}
async function loadAll(){const s=S0();for(const c of COLS){const b=await kv.get('c:'+c);if(b)s[c]=await decJ(KEY,b,c)}st8=s}
/* جهاز المراقب: مفتاح غير قابل للنسخ يحفظه المتصفح، دون كلمة سر حتى لا تتأخر الاستجابة */
export async function createDevice(initial){await kv.clear();KEY=await S.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);await kv.put('vault',{v:1,dev:KEY});st8=Object.assign(S0(),initial);for(const c of COLS)await save(c);await flush()}
export async function openDevice(){const v=await kv.get('vault');if(!v?.dev)return false;KEY=v.dev;await loadAll();return true}
export async function createVault(pass,initial){const rk=rnd(32);const rec=code(6,4);await kv.clear();await kv.put('vault',{v:1,p:await wrap(pass,rk),r:await wrap(rec,rk),fails:0,until:0});KEY=await impKey(rk);await sessStart(rk);rk.fill(0);st8=Object.assign(S0(),initial);for(const c of COLS)await save(c);return rec}
export async function unlock(pass,byRec){const v=await kv.get('vault');if(Date.now()<v.until)throw{wait:Math.ceil((v.until-Date.now())/1e3)};let rk;try{rk=await unwrap(byRec?normCode(pass):pass,byRec?v.r:v.p)}catch{v.fails++;if(v.fails>=5)v.until=Date.now()+Math.min(3600,30*2**(v.fails-5))*1e3;await kv.put('vault',v);if(v.wipe&&v.fails>=10){await wipe();throw{wiped:true}}throw{left:Math.max(0,5-v.fails),wait:v.until>Date.now()?Math.ceil((v.until-Date.now())/1e3):0}}
 v.fails=0;v.until=0;await kv.put('vault',v);KEY=await impKey(rk);await sessStart(rk);rk.fill(0);await loadAll()}
export async function changePass(old,nw){const v=await kv.get('vault');const rk=await unwrap(old,v.p);v.p=await wrap(nw,rk);await kv.put('vault',v)}
export async function passFromRec(rec,nw){const v=await kv.get('vault');const rk=await unwrap(normCode(rec),v.r);v.p=await wrap(nw,rk);v.fails=0;v.until=0;await kv.put('vault',v)}
export async function newRecovery(pass){const v=await kv.get('vault');const rk=await unwrap(pass,v.p);const rec=code(6,4);v.r=await wrap(rec,rk);await kv.put('vault',v);return rec}
export async function vaultOpt(o){const v=await kv.get('vault');if(o)await kv.put('vault',Object.assign(v,o));return v}
export function lock(){KEY=null;PKEY=null;perf=null;st8=S0()}
export async function wipe(){lock();await kv.clear()}
const q={};
export function save(c){const k=KEY,o=st8[c];return q[c]=(q[c]||Promise.resolve()).then(async()=>{if(!k)return;await kv.put('c:'+c,await encJ(k,o,c))})}
export const flush=()=>Promise.all(Object.values(q));
/* الأداء: قفل ثانٍ بكلمة سر منفصلة */
/* نقاط استرجاع مشفّرة بالمفتاح نفسه */
export async function snapMake(l){if(!KEY)return;await flush();const at=stamp(),k='sn:'+at;await kv.put(k,await encJ(KEY,{l,at,s:st8},'snap'));const L=(await kv.keys()).filter(x=>String(x).startsWith('sn:')).sort();for(const x of L.slice(0,-5))await kv.del(x)}
export async function snapList(){const o=[];for(const k of(await kv.keys()).filter(x=>String(x).startsWith('sn:')).sort().reverse()){try{const x=await decJ(KEY,await kv.get(k),'snap');o.push({k,l:x.l,at:x.at})}catch{await kv.del(k)}}return o}
export async function snapRestore(k){const x=await decJ(KEY,await kv.get(k),'snap'),c=st8.cfg;const n=Object.assign(S0(),x.s);n.fold=st8.fold;n.cfg={...n.cfg,sk:c.sk,kat:c.kat,keys:c.keys,mkeys:c.mkeys,mkat:c.mkat};st8=n;for(const z of COLS)await save(z);await flush()}
export const perfExists=async()=>!!(await kv.get('perfv'));
export async function perfCreate(pass){const rk=rnd(32);await kv.put('perfv',await wrap(pass,rk));PKEY=await impKey(rk);perf={cards:{},notes:[],plans:[]};await perfSave()}
export async function perfUnlock(pass){const rk=await unwrap(pass,await kv.get('perfv'));PKEY=await impKey(rk);perf=await decJ(PKEY,await kv.get('perfd'),'perf')}
export async function perfSave(){await kv.put('perfd',await encJ(PKEY,perf,'perf'))}
export function perfLock(){PKEY=null;perf=null}
/* الصور */
export async function putPhoto(bytes){const id='ph:'+uid();await kv.put(id,await encB(KEY,bytes,id));return id}
export async function getPhoto(id){const b=await kv.get(id);return b?decB(KEY,b,id):null}
export const setPhoto=async(id,bytes)=>kv.put(id,await encB(KEY,bytes,id));
export async function backupObj(){const ks=await kv.keys(),ph={};for(const k of ks)if(String(k).startsWith('ph:'))ph[k]=b64(await getPhoto(k));const pv=await kv.get('perfv'),pd=await kv.get('perfd');return{v:1,at:stamp(),s:st8,ph,perf:pv?{v:pv,d:b64(pd)}:null}}
export async function restoreObj(o){const old=await kv.keys();for(const k of old)if(String(k).startsWith('ph:'))await kv.del(k);st8=Object.assign(S0(),o.s);for(const c of COLS)await save(c);for(const k in o.ph||{})await setPhoto(k,unb64(o.ph[k]));if(o.perf){await kv.put('perfv',o.perf.v);await kv.put('perfd',unb64(o.perf.d))}else{await kv.del('perfv');await kv.del('perfd')}perfLock();await flush()}
