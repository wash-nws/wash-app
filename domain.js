// منطق العمل: القوائم، استيراد كوبو، قواعد الالتزام، المخزون، المؤشرات
import{st8 as S,today,add,diff,dow,isWork,addWork,workBetween,weekStart,iso,monthEnd,stamp}from'./core.js';
import{FORMS}from'./schema.js';import{serialDate}from'./xlsx.js';
export const DOM={wq:'المياه',wm:'النفايات الطبية',ipc:'النظافة',in:'البنية التحتية',st:'المخزون',vs:'الزيارات'};
export const AXES={wq:'المياه',san:'الصرف الصحي والمراحيض',wm:'النفايات الطبية',ipc:'النظافة والتعقيم',hh:'نظافة الأيدي',st:'مخزون المواد',pw:'الطاقة',in:'البنية الإنشائية',ad:'الإدارة والتشغيل'};
export const SEV={critical:'حرجة',medium:'متوسطة',minor:'بسيطة',notice:'تنبيه'};
export const SEVD={critical:3,medium:14,minor:30};export const SEVO={critical:0,medium:1,minor:2,notice:3};
export const PRI={urgent:'عاجلة',high:'عالية',normal:'عادية'};
export const TST={new:'لم تبدأ',doing:'قيد التنفيذ',done:'منجزة',hold:'معلقة',cancel:'ملغاة'};
export const ACT=['زيارة ميدانية','جودة المياه','النفايات الطبية','النظافة والتعقيم','إشراف على أعمال تأهيل','استلام وتوزيع مواد','دراسة فنية / جدول كميات','طلب شراء / مناقصة','بيانات KoboToolbox','تدريب','تقرير','اجتماع / تنسيق','توظيف','أخرى'];
export const PACT=['زيارة دورية','إشراف أعمال تأهيل','توزيع مواد','زيارة طارئة','استلام في المستودع','عمل مكتبي','اجتماع','أخرى'];
export const PST={plan:'مخططة',done:'منفذة',post:'مؤجلة',cancel:'ملغاة'};
export const IST={open:'مفتوحة',doing:'قيد المعالجة',closed:'مغلقة'};
export const FST={on:'عامل',part:'عامل جزئياً',rehab:'قيد التأهيل',off:'متوقف'};
export const EVID={photo:'صورة',retest:'قراءة إعادة فحص',receipt:'إيصال موقّع',check:'تحقق المشرف ميدانياً'};
export const UNITS=['قطعة','علبة','كرتونة','كيس','لتر','غالون','كغ','غرام','قرص','رول','طقم','صندوق'];
export const FORM_SHORT={wash_wq_daily:'الفحص اليومي لجودة المياه',wash_wm_daily_audit:'التدقيق اليومي للنفايات',wash_ipc_daily:'الفحص اليومي للنظافة',wash_in_weekly:'الجولة الأسبوعية على البنية التحتية',wash_wm_handover:'تسليم النفايات الطبية',wash_wq_bacteriological:'الفحص الجرثومي',wash_wq_chemical:'الفحص الكيميائي الشهري',wash_capa_incidents:'الإجراءات التصحيحية والحوادث',wash_central_incinerator:'تشغيل المحرقة المركزية'};
/* ---------- الفريق والمراكز ---------- */
export const cfg=()=>S.cfg;export const me=()=>cfg().team?.find(u=>u.id===cfg().me)||{};
export const isSup=()=>cfg().role==='sup';
export const isMo=()=>cfg().role==='mo';
export const facs=all=>(cfg().facs||[]).filter(f=>!f.del&&(all||isSup()||isMo()||f.as===cfg().me));
export const fac=id=>(cfg().facs||[]).find(f=>f.id===id);
export const PLACES=()=>[...facs().map(f=>[f.id,f.code+' · '+f.name]),...(cfg().stores||[]).map(s=>[s.id,s.name]),['of','المكتب'],['ot','موقع آخر']];
export const place=id=>fac(id)?.name||(cfg().stores||[]).find(s=>s.id===id)?.name||({of:'المكتب',ot:'موقع آخر'}[id]||'—');
export const user=id=>cfg().team?.find(u=>u.id===id);export const uname=id=>user(id)?.name||'—';
export const assts=()=>(cfg().team||[]).filter(u=>u.role==='as'&&!u.del);
export const live=a=>a.filter(x=>!x.del);
/* ---------- الطوارئ: الحوادث الستة والحالات غير المخططة ---------- */
const X=(id,t,rep,dom,ic,steps,who)=>({id,t,rep,dom,ic,steps,who});
export const EMG=[
X('low_frc','كلور أقل من 0.2 ملغ/لتر مؤكد بفحص ثانٍ',30,'wq','drop',['إيقاف استخدام نقطة الشرب ووضع لافتة','كلورة الخزان فوراً حسب حجم المياه','تأمين مياه آمنة من مصدر آخر','إعادة الفحص بعد 30 دقيقة','التأكد من وصول القراءة إلى 0.5 أو أكثر خلال ساعتين'],'المراقب ثم المساعد ثم مسؤول أول المياه والإصحاح'),
X('needlestick','وخز بإبرة أو أداة حادة ملوثة',60,'wm','alert',['ترك الجرح ينزف بحرية وغسله بالماء الجاري والصابون دون عصر أو فرك','إبلاغ مدير المركز ونقطة الاتصال الطبية','إرسال المصاب لتقييم الوقاية بعد التعرض خلال ساعتين، وقبل 72 ساعة في كل الأحوال','إبلاغ المساعد خلال ساعة','إزالة سبب الإصابة: صندوق الأمان أو مكان الأداة'],'الموظف ثم مدير المركز ثم نقطة الاتصال الطبية'),
X('epi','انقطاع تغذية براد اللقاح أو حرارة خارج المجال',30,'in','snow',['إبقاء باب البراد مغلقاً','إعادة التغذية من المولدة أو مصدر بديل','إبلاغ مسؤول اللقاح، وهو وحده من يقرر نقل اللقاحات','تسجيل الحرارة ووقت الانقطاع ووقت العودة'],'المراقب ثم مسؤول اللقاح والمساعد'),
X('sewage','فيضان أو انسداد صرف في منطقة سريرية أو انتظار',60,'in','drop',['إغلاق المنطقة أمام المرضى','إيقاف استخدام المراحيض المتأثرة','إزالة المواد الصلبة ثم التطهير بمحلول كلور 0.5%','استدعاء فريق التسليك أو الشفط','إعادة فتح المنطقة بعد التحقق'],'المراقب ثم المساعد'),
X('no_water','انقطاع المياه أكثر من ساعتين خلال الدوام',60,'wq','drop',['الاتصال بمورد الصهاريج المحدد مسبقاً','فحص الصهريج والخرطوم ولون المياه قبل التفريغ','كلورة الخزان بعد التعبئة','قياس الكلور بعد 30 دقيقة','معالجة سبب الانقطاع'],'المراقب ثم المساعد ثم مسؤول اللوجستيات'),
X('bact','نتيجة جرثومية أكثر من 10 مستعمرات',120,'wq','flask',['إيقاف استخدام المياه للشرب','تأمين مياه آمنة','تنظيف الخزان وتعقيمه وفحص الأنابيب','إعادة الفحص الجرثومي','السماح بالاستخدام بعد نتيجة صفر'],'المساعد ثم مسؤول أول المياه والإصحاح'),
X('danger','خطر إنشائي أو كهربائي',15,'in','alert',['إبعاد الناس عن مكان الخطر وإغلاقه','فصل الكهرباء إذا كان الخطر كهربائياً وكان الفصل آمناً','عدم لمس أو إصلاح أي شيء قبل حضور مختص','تصوير المكان من مسافة آمنة'],'المساعد ثم مسؤول أول المياه والإصحاح'),
X('stockout','نفاد الكلور أو أقراص الفحص أو أكياس وحاويات النفايات',60,'st','box',['التأكد من الرصيد الفعلي في المركز','النقل من أقرب مركز أو من المستودع في اليوم نفسه','تسجيل الحركة بمذكرة تسليم','معرفة سبب عدم إرسال طلب التجديد'],'المراقب ثم المساعد'),
X('security','حالة أمنية تؤثر في الحركة أو في المركز',0,'ot','alert',['إيقاف الحركة والبقاء في مكان آمن','الاتصال بمسؤول الأمن في المنظمة واتباع تعليماته','إبلاغ المسؤول المباشر','عدم نشر أي تفاصيل على مجموعات المراسلة'],'مسؤول الأمن ثم المسؤول المباشر'),
X('other','حالة طارئة أخرى',60,'ot','alert',['إيقاف مصدر الخطر وحماية الناس','إبلاغ المسؤول المباشر','تنفيذ حل مؤقت في اليوم نفسه'],'المساعد ثم مسؤول أول المياه والإصحاح')];
export const emg=id=>EMG.find(e=>e.id===id)||EMG.at(-1);
/* ---------- الروتين الثابت من البروتوكول ---------- */
export function routine(d,role=cfg().role){const w=dow(d),r=[];if(!isWork(d))return r;const day=+d.slice(8),m=d.slice(0,7),wd=workIndex(d),last=workLeft(d);
 if(role==='as'){r.push(['msg','08:30','إرسال خطة اليوم إلى مجموعة القسم','#/msg/day']);r.push(['kobo','10:00','مراجعة سجلات كوبو لليوم السابق والاتصال بالمراقبين عند نقص أو قيمة غير مقبولة','#/kobo']);
  if(w===3){r.push(['waste','15:00','مطابقة سجلات تسليم النفايات مع إيصالات المحرقة','#/kobo/wash_wm_handover']);r.push(['stock','15:30','مراجعة مخزون المراكز والمستودع','#/stock']);r.push(['late','16:00','مراجعة الإجراءات التصحيحية المتأخرة','#/issues']);r.push(['pack','16:30','تصدير ملف الأسبوع وإرساله','#/sync'])}
  if(w===4){r.push(['upd','12:00','إرسال التحديث الأسبوعي','#/msg/week']);r.push(['meet','13:00','الاجتماع الأسبوعي مع مسودة حركة الأسبوع القادم','#/plan'])}
  if(wd<=3)r.push(['msum','16:00',`الملخص الشهري لنتائج الفحوص والإجراءات (يوم ${wd} من 3)`,'#/board']);
  if(day<=7&&w===0)r.push(['count','14:00','جرد المستودع ومطابقته مع سجل التوزيع','#/stock'])}
 else{r.push(['crit','08:30','مراجعة رسائل الصباح والحالات الحرجة','#/']);r.push(['track','16:30','مراجعة المهام والزيارات المتأخرة','#/tasks']);
  if(w===0)r.push(['cars','09:00','متابعة طلبات السيارات والمشتريات المفتوحة','#/plan']);
  if(w===3)r.push(['merge','17:00','استيراد ملفات المساعدين ودمجها قبل الاجتماع','#/sync']);
  if(w===4){r.push(['meet','13:00','الاجتماع الأسبوعي واعتماد خطة العمل والحركة','#/meet']);r.push(['qual','16:00','تقييم جودة المخرجات المستلمة','#/tasks']);r.push(['bk','16:30','النسخة الاحتياطية وتصدير ملف المتابعة','#/sync'])}
  if(wd<=3)r.push(['cards','15:00',`بطاقات الأداء الشهرية (يوم ${wd} من 3)`,'#/perf']);
  if(day<=7&&w===1)r.push(['sup','11:00','جلسات الإشراف الفردية مع المساعدين','#/perf']);
  if(last<=1)r.push(['dist','14:00','خطة توزيع المواد للشهر القادم','#/stock'])}
 r.push(['upddone','16:45','تحديث حالة المهام والزيارات قبل نهاية الدوام','#/tasks']);return r.filter((x,i,a)=>a.findIndex(y=>y[0]===x[0])===i).sort((a,b)=>a[1]<b[1]?-1:1)}
const workIndex=d=>{let n=0;for(let x=d.slice(0,8)+'01';x<=d;x=add(x,1))if(isWork(x))n++;return n};
const workLeft=d=>{let n=0;for(let x=add(d,1);x<=monthEnd(d.slice(0,7));x=add(x,1))if(isWork(x))n++;return n};
/* ---------- المهام ---------- */
export const tOpen=t=>!t.del&&(t.st==='new'||t.st==='doing'||t.st==='hold');
export const tLate=(t,d=today())=>tOpen(t)&&t.due<d;
export const myTasks=u=>live(S.tasks).filter(t=>!u||t.as===u);
export const dayLoad=(u,d)=>({t:myTasks(u).filter(t=>tOpen(t)&&t.due===d),p:live(S.plan).filter(p=>p.as===u&&p.d===d&&p.st==='plan')});
export const nextNo=(a,p)=>{const k=p+'-'+(me().pre||S.sync?.dv||''),r=new RegExp('^'+k+'\\d+$');return k+String(1+a.reduce((m,x)=>r.test(x.no||'')?Math.max(m,+x.no.slice(k.length)):m,0)).padStart(3,'0')};
/* ---------- استيراد كوبو ---------- */
const strip=s=>String(s??'').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
const last=k=>String(k).split('/').pop();
export function detect(sheets){let best=null;for(const[sn,rows]of Object.entries(sheets)){const hd=(rows[0]||[]).map(strip);for(const[id,f]of Object.entries(FORMS)){const n=Object.entries(f.f).filter(([k,d])=>!d.r&&hd.some(x=>last(x)===k||(d.l&&x===strip(d.l))));const all=Object.values(f.f).filter(d=>!d.r).length;const s=n.length/all;if(n.length>=6&&(!best||s>best.s))best={id,sn,s}}}return best}
function colmap(hd,f,rep){const m={};hd.forEach((x,i)=>{x=strip(x);const k=last(x);if(f.f[k]&&(f.f[k].r||null)===rep){m[k]??=i;return}for(const n in f.f){const d=f.f[n];if((d.r||null)===rep&&d.l&&strip(d.l)===x&&m[n]===undefined){m[n]=i;return}}if(k.startsWith('_'))m[k]??=i});return m}
function val(v,d,f){if(v===undefined||v===null||v==='')return null;if(d.t==='date')return typeof v==='number'?serialDate(v):String(v).slice(0,10);if(d.t==='dateTime')return typeof v==='number'?new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,16):String(v).slice(0,16);
 if(d.t==='time'){if(typeof v==='number'){const m=Math.round((v%1)*1440);return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}return String(v).slice(0,5)}
 if(d.t==='integer'||d.t==='decimal'){const n=typeof v==='number'?v:parseFloat(String(v).replace(',','.'));return isFinite(n)?n:null}
 if(d.t==='select_one'&&d.c!=='facility'){const c=f.c[d.c]||{};v=String(v).trim();if(c[v]!==undefined)return v;const e=Object.entries(c).find(([,l])=>strip(l)===strip(v));return e?e[0]:v}
 if(d.t==='select_multiple'){const c=f.c[d.c]||{};v=String(v).trim();const p=v.split(/\s+/);if(p.every(x=>c[x]!==undefined))return p;return Object.entries(c).filter(([,l])=>v.includes(strip(l))).map(e=>e[0])}
 return typeof v==='number'&&d.t!=='calculate'?String(v):v}
const FK=['facility','b_facility'];
export function facCode(v){v=strip(v);const F=cfg().facs||[];return(F.find(f=>f.code===v)||F.find(f=>(f.kobo&&strip(f.kobo)===v)||strip(f.name)===v||(f.old||[]).includes(v)))?.id||null}
export function parseKobo(sheets){const b=detect(sheets);if(!b)throw new Error('form');const f=FORMS[b.id],rows=sheets[b.sn],m=colmap(rows[0],f,null);const reps={};const rn=[...new Set(Object.values(f.f).map(d=>d.r).filter(Boolean))];
 for(const r of rn)for(const[sn,rs]of Object.entries(sheets)){if(sn===b.sn||!rs.length)continue;const c=colmap(rs[0].map?rs[0]:[],f,r);const keys=Object.keys(c).filter(k=>f.f[k]);if(!keys.length)continue;for(const x of rs.slice(1)){if(!x||!x.length)continue;const pk=x[c._submission__uuid]??('i'+x[c._parent_index]);const o={};keys.forEach(k=>o[k]=val(x[c[k]],f.f[k],f));((reps[r]??={})[pk]??=[]).push(o)}}
 const out=[],bad=[];rows.slice(1).forEach((x,i)=>{if(!x||!x.some(v=>v!==undefined&&v!==''))return;const o={_id:String(x[m._uuid]??x[m._id]??'')};for(const k in m)if(f.f[k]&&f.f[k].t!=='image'&&!FK.includes(k))o[k]=val(x[m[k]],f.f[k],f);
  if(f.f.facility){const c=x[m.facility];o.facility=facCode(c);if(!o.facility){bad.push({row:i+2,why:`المركز غير معرّف: ${strip(c)||'فارغ'}`});return}}
  const dk=f.f.visit_date?'visit_date':'op_date';o.d=o[dk];if(!/^\d{4}-\d\d-\d\d$/.test(o.d||'')){bad.push({row:i+2,why:'التاريخ غير صالح'});return}if(o.d>add(today(),1)){bad.push({row:i+2,why:'تاريخ في المستقبل: '+o.d});return}
  if(!o._id)o._id=[b.id,o.facility,o.d,o.person||'',i].join('|');const ix=x[m._index]??i+1;o._sub=x[m._submission_time]?String(typeof x[m._submission_time]==='number'?serialDate(x[m._submission_time]):x[m._submission_time]).slice(0,19):null;
  const st=x[m._validation_status];if(/not.?approved|غير/i.test(String(st||'')))o._rej=1;for(const r of rn)o[r]=(reps[r]?.[x[m._uuid]]||reps[r]?.['i'+ix]||[]);delete o.visit_date;out.push(o)});
 return{id:b.id,rows:out,bad,total:rows.length-1}}
export function mergeKobo(p){const a=S.kobo[p.id]??=[];const ix=new Map(a.map((r,i)=>[r._id,i]));let n=0,u=0,s=0;const seen=new Set();for(const r of p.rows){if(seen.has(r._id))continue;seen.add(r._id);const i=ix.get(r._id);if(i===undefined){a.push(r);n++}else if(JSON.stringify(a[i])!==JSON.stringify(r)){a[i]=r;u++}else s++}a.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0);return{n,u,s}}
export const K=(id,f)=>(S.kobo[id]||[]).filter(r=>!r._rej&&(!f||r.facility===f));
/* ---------- قواعد الالتزام ---------- */
const V=(o)=>o;const yes=v=>v==='yes',no=v=>v==='no';
const CAPDOM={wm:'wm',wq:'wq',ipc:'ipc',in:'in'};
const consec=(rows,bad)=>{const o=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];if(a.d===b.d)continue;const gap=workBetween(a.d,b.d);if(gap<=1&&bad(a)&&bad(b))o.push(b)}return o};
export const rdCorrected=r=>r.frc_retest!=null&&r.frc_retest>=0.5;
export function violations(asof=today(),from=add(asof,-35)){const out=[];const F=facs(),c=cfg();const P=(f,dom,sev,ref,text,d,o={})=>out.push({id:[f.id,ref,o.now?'':d||'',o.k||''].join('~'),f:f.id,dom,sev,ref,text,d:d||asof,...o});
 for(const f of F){const on=f.st==='on'||f.st==='part',mon=f.mon&&f.mon<=asof;const inR=r=>r.d>=from&&r.d<=asof;const W=K('wash_wq_daily',f.id).filter(inR),M=K('wash_wm_daily_audit',f.id).filter(inR),H=K('wash_ipc_daily',f.id).filter(inR),N=K('wash_in_weekly',f.id).filter(inR);
  /* المياه اليومية */
  const crit=[];
  for(const r of W){const R=r.frc_rep||[];R.forEach((x,i)=>{if(x.frc==null)return;if(x.frc<0.2&&!rdCorrected(x)){P(f,'wq','critical','4.6',`قراءة كلور ${x.frc} ملغ/لتر ${x.reading_time||''} لم تُصحح إلى 0.5 خلال ساعتين`,r.d,{k:'a'+i,crit:1});crit.push(['wq',r.d,'a'+i])}
    else if(x.frc<0.2)P(f,'wq','notice','4.6',`قراءة كلور ${x.frc} صُححت إلى ${x.frc_retest}`,r.d,{k:'b'+i});else if((x.frc<0.5||x.frc>2)&&x.frc_retest==null)P(f,'wq','notice','4.3',`قراءة كلور ${x.frc} بلا إعادة فحص`,r.d,{k:'c'+i})});
   if(R.length<3)P(f,'wq','notice','4.1',`${R.length===0?'لا قراءات':R.length===1?'قراءة واحدة فقط':'قراءتان فقط'} للكلور${r.few_readings_why?`: ${r.few_readings_why}`:''}`,r.d,{k:'n'});
   if(yes(r.tanker_today)&&no(r.tank_chlorinated))P(f,'wq','medium','4.7',`تعبئة من صهريج دون كلورة${r.not_chlorinated_why?`: ${r.not_chlorinated_why}`:''}`,r.d,{k:'t'});
   if(yes(r.sensory))P(f,'wq','medium','4.2',`لون أو رائحة أو طعم غير مقبول: ${r.sensory_detail||''}`,r.d,{k:'s'});
   if(r.ph==='lt6_8'||r.ph==='gt8_2')P(f,'wq','notice','4.3','درجة الحموضة خارج سلّم الألوان، وتحتاج تحققاً بالجهاز',r.d,{k:'p'})}
  consec(W,r=>(r.frc_rep||[]).some(x=>x.frc>=0.2&&x.frc<0.5)).forEach(r=>P(f,'wq','medium','4.8','كلور منخفض (من 0.2 إلى أقل من 0.5) في يومين متتاليين',r.d,{k:'2d'}));
  const wk={};W.forEach(r=>(r.frc_rep||[]).forEach(x=>{if(x.frc!=null&&x.frc<0.2&&rdCorrected(x)){const w=weekStart(r.d);(wk[w]??=[]).push(r.d)}}));for(const w in wk)if(new Set(wk[w]).size>1)P(f,'wq','medium','7','كلور أقل من 0.2 تكرر في الأسبوع نفسه رغم تصحيحه',wk[w].at(-1),{k:'rep'});
  /* الجرثومي والكيميائي */
  const B=K('wash_wq_bacteriological',f.id).filter(r=>r.d<=asof),C=K('wash_wq_chemical',f.id).filter(r=>r.d<=asof);
  if(on){const l=B.at(-1),s=f.start||c.start;if(l?diff(asof,l.d)>15:s&&diff(asof,s)>15)P(f,'wq','medium','4.1',l?`الفحص الجرثومي تجاوز 15 يوماً، وآخر فحص قبل ${diff(asof,l.d)} يوماً`:'لا يوجد فحص جرثومي مسجل',asof,{k:'bd',now:1});
   const lc=C.at(-1);if(lc?diff(asof,lc.d)>31:s&&diff(asof,s)>31)P(f,'wq','medium','4.1',lc?`الفحص الكيميائي تجاوز شهراً، وآخر فحص قبل ${diff(asof,lc.d)} يوماً`:'لا يوجد فحص كيميائي مسجل',asof,{k:'cd',now:1})}
  B.forEach((r,i)=>{if(r.d<from)return;const n=cfu(r);if(n>10){P(f,'wq','critical','4.5',`نتيجة جرثومية ${n>=999?'كثيرة لا يمكن عدّها':n+' مستعمرة'} في 100 مل`,r.d,{k:'bh',crit:1});crit.push(['wq',r.d,'bh'])}else if(n>0){const re=B.slice(i+1).find(x=>diff(x.d,r.d)<=2);if(!re&&diff(asof,r.d)>2)P(f,'wq','medium','4.5',`نتيجة جرثومية ${n} دون إعادة فحص خلال 48 ساعة`,r.d,{k:'bl'})}if(no(r.thio)&&r.frc>0)P(f,'wq','notice','4.5','عبوة العينة بلا ثيوكبريتات الصوديوم، والنتيجة غير مؤكدة',r.d,{k:'bt'})});
  C.forEach((r,i)=>{if(r.d<from)return;const e=chemBad(r);if(e.length){const re=C.slice(i+1).find(x=>diff(x.d,r.d)<=7);if(!re&&diff(asof,r.d)>7)P(f,'wq','medium','4.4',`${e.join('، ')} خارج الحد دون إعادة فحص خلال أسبوع`,r.d,{k:'ce'});else P(f,'wq','notice','4.4',`${e.join('، ')} خارج الحد المقبول`,r.d,{k:'cn'})}});
  /* النظافة */
  for(const r of H){const g=[['ipc5','محلول الكلور 0.1% لم يُحضّر اليوم'],['ipc6','محلول الكلور 0.5% غير متوفر'],['ipc4','مناشف قماشية مشتركة'],['ipc9','خلط الممسحات الملونة']];g.forEach(([k,t])=>no(r[k])&&P(f,'ipc','notice','5',t+(r[k+'_act']?`: ${r[k+'_act']}`:''),r.d,{k}));
   if(no(r.ipc2)||no(r.ipc3))P(f,'ipc','notice','5.3',`${no(r.ipc2)?'نقص صابون':'انقطاع ماء'} في محطة غسل يدين${r.ipc2_act||r.ipc3_act?`: ${r.ipc2_act||r.ipc3_act}`:''}`,r.d,{k:'h1'});
   if(no(r.ipc10))P(f,'st','medium','5','مخزون الصابون يكفي أقل من 7 أيام',r.d,{k:'so'});if(no(r.ipc11))P(f,'st','medium','5','مخزون الكلور الحبيبي يكفي أقل من 7 أيام',r.d,{k:'ht'})}
  consec(H,r=>no(r.ipc2)||no(r.ipc3)).forEach(r=>{P(f,'ipc','critical','5.3','محطة غسل يدين بلا صابون أو ماء في يومين متتاليين',r.d,{k:'h2',crit:1});crit.push(['ipc',r.d,'h2'])});
  consec(H,r=>no(r.ipc7)||no(r.ipc8)).forEach(r=>P(f,'ipc','medium','5.2','منطقة سريرية أو مرحاض غير نظيف في يومين متتاليين',r.d,{k:'cl'}));
  /* النفايات */
  for(const r of M){if(no(r.wm2)){P(f,'wm','critical','3',`صندوق أمان تجاوز ثلاثة أرباعه أو أداة حادة خارجه${r.wm2_act?`: ${r.wm2_act}`:''}`,r.d,{k:'w2',crit:1});crit.push(['wm',r.d,'w2'])}if(no(r.wm4)){P(f,'wm','critical','3',`أدوات حادة أو نفايات معدية في الكيس الأسود${r.wm4_act?`: ${r.wm4_act}`:''}`,r.d,{k:'w4',crit:1});crit.push(['wm',r.d,'w4'])}
   if(no(r.wm6))P(f,'wm','medium','3','نفايات معدية تجاوزت مدة التخزين المسموحة',r.d,{k:'w6'});[['wm1','حاوية أو كيس غير صحيح في إحدى الغرف'],['wm3','أكياس غير مربوطة أو نقل غير آمن'],['wm5','مخزن النفايات غير مطابق'],['wm7','عمال التنظيف دون معدات الحماية'],['wm8','أكياس زرقاء بلا كتابة']].forEach(([k,t])=>no(r[k])&&P(f,'wm','notice','3',t+(r[k+'_act']?`: ${r[k+'_act']}`:''),r.d,{k}))}
  const ws={};M.forEach(r=>{const w=weekStart(r.d);(ws[w]??=[]).push(score(r,'wm'))});const av=w=>ws[w]?ws[w].reduce((a,b)=>a+b,0)/ws[w].length:null;for(const w in ws){const p=av(add(w,-7));if(p!=null&&p<80&&av(w)<80)P(f,'wm','medium','3','متوسط تدقيق النفايات أقل من 80% لأسبوعين متتاليين',w<asof?(add(w,4)<asof?add(w,4):asof):asof,{k:'80'+w})}
  K('wash_wm_handover',f.id).filter(inR).forEach(r=>{if(!yes(r.receipt)&&diff(asof,r.d)>3)P(f,'wm','medium','3',`تسليم نفايات بلا إيصال منذ ${diff(asof,r.d)} يوماً`,r.d,{k:'rc'+r._id.slice(-6)});if(!r.plate)P(f,'wm','medium','3','تسليم نفايات بلا رقم لوحة',r.d,{k:'pl'+r._id.slice(-6)});if(yes(r.rejected))P(f,'wm','medium','3',`حمولة مرفوضة: ${r.rejected_why||''}`,r.d,{k:'rj'+r._id.slice(-6)})});
  /* البنية التحتية */
  const IT=FORMS.wash_in_weekly.f;for(const r of N){for(const k in IT)if(IT[k].c==='cond'&&r[k]==='major')P(f,'in','medium','6',`عطل رئيسي: ${IT[k].l.replace(/\s*\(.*|\s+إن وجدت.*/,'')}${r[k+'_act']?` – ${r[k+'_act']}`:''}`,r.d,{k});
   if(r.toilets_total>0&&r.toilets_ok===0){P(f,'in','critical','6','لا يوجد مرحاض صالح للاستخدام',r.d,{k:'tl',crit:1});crit.push(['in',r.d,'tl'])}if(no(r.epi_fridge)){P(f,'in','critical','6.2',`براد اللقاح: ${r.epi_fridge_act||'التغذية أو الحرارة أو السجل غير مطابق'}`,r.d,{k:'ep',crit:1});crit.push(['in',r.d,'ep'])}
   if(r.pit_level==='gt_3q')P(f,'in','minor','6.1','الجورة الفنية فوق ثلاثة أرباعها، وتحتاج شفطاً',r.d,{k:'pit'})}
  const ln=N.at(-1);if(ln){if(!ln.last_tank_clean)P(f,'in','minor','4.8','تاريخ آخر تنظيف للخزان غير معروف',ln.d,{k:'tu'});else if(diff(asof,ln.last_tank_clean)>183)P(f,'in','minor','4.8',`مرّ ${diff(asof,ln.last_tank_clean)} يوماً على تنظيف الخزان`,ln.d,{k:'tc'})}
  if(mon&&on&&(ln?diff(asof,ln.d)>8:diff(asof,f.mon)>8))P(f,'in','notice','6',ln?`آخر جولة أسبوعية قبل ${diff(asof,ln.d)} يوماً`:'لا توجد جولة أسبوعية مسجلة',asof,{k:'wkl',now:1});
  /* نقص الاستبيانات ليوم العمل السابق */
  if(mon&&on&&lastImport()){const li=lastImport();let y=add(asof<li?asof:li,-1);while(!isWork(y))y=add(y,-1);if(y>=f.mon){const ms=[['wash_wq_daily','المياه'],['wash_wm_daily_audit','النفايات'],['wash_ipc_daily','النظافة']].filter(([k])=>!K(k,f.id).some(r=>r.d===y)).map(x=>x[1]);if(ms.length)P(f,'wq','notice','2.4',`استبيان ناقص ليوم ${y.slice(5).split('-').reverse().join('/')}: ${ms.join('، ')}`,y,{k:'ms'})}}
  /* الإجراءات التصحيحية */
  const CA=K('wash_capa_incidents',f.id).filter(r=>r.d<=asof);
  CA.forEach(r=>{const dom={wm:'wm',wq:'wq',ipc:'ipc',in:'in'}[r.domain]||'in';const sid=r._id.slice(-6);if(r.status!=='closed'&&r.target_date&&r.target_date<asof)P(f,dom,r.severity||'medium','8',`إجراء تصحيحي متأخر ${diff(asof,r.target_date)} يوماً: ${r.observation||''}`,r.target_date,{k:'cl'+sid,now:1});
   if(r.d<from)return;if(r.status==='closed'&&!(r.evidence||[]).length)P(f,dom,'medium','8',`إجراء مغلق بلا دليل: ${r.observation||''}`,r.close_date||r.d,{k:'ce'+sid});if(r.target_date&&SEVD[r.severity]&&diff(r.target_date,r.d)>SEVD[r.severity])P(f,dom,'notice','8.1',`موعد الإغلاق أبعد من المهلة (${SEVD[r.severity]} يوماً)، ويحتاج موافقة`,r.d,{k:'ct'+sid});
   if(no(r.reported_on_time))P(f,dom,'notice','7','الإبلاغ الأول عن الحادث تأخر عن المهلة',r.d,{k:'cr'+sid});if(yes(r.critical_incident)&&diff(asof,r.d)>2&&!live(S.visits).some(v=>v.f===f.id&&v.d>=r.d&&diff(v.d,r.d)<=2))P(f,'vs','medium','7','لم تتم زيارة خلال 48 ساعة من حادث حرج',r.d,{k:'cv'+sid})});
  for(const[dom,d,k]of crit)if(diff(asof,d)>=1&&!CA.some(r=>r.domain===CAPDOM[dom]&&diff(r.d,d)>=0&&diff(r.d,d)<=1)&&!live(S.issues).some(i=>i.f===f.id&&i.v&&i.v.startsWith(f.id+'~')&&i.v.includes('~'+d+'~')&&i.v.endsWith(k)))P(f,dom,'critical','8','مشكلة حرجة بلا إجراء تصحيحي خلال 24 ساعة',d,{k:'nc'+k});
  /* الزيارات */
  const lv=lastVisit(f.id,asof);if(f.st==='rehab'){const s=activeWork(f.id,asof);if(s){const n=lv?diff(asof,lv):diff(asof,s.s);if(n>2)P(f,'vs','medium','ب.6',lv?`موقع تأهيل لم يُزر منذ ${n} أيام`:'موقع تأهيل بلا زيارة مسجلة',asof,{k:'rv',now:1})}}else if(on){const s=f.start||c.start;const n=lv?diff(asof,lv):s?diff(asof,s):0;if(n>14)P(f,'vs','medium','ب.6',lv?`آخر زيارة قبل ${n} يوماً`:'لا توجد زيارة مسجلة',asof,{k:'vd',now:1})}
  live(S.visits).filter(v=>v.f===f.id&&!v.sent&&v.d>=from&&workBetween(v.d,asof)>2).forEach(v=>P(f,'vs','notice','ب.6','تقرير زيارة لم يُسلّم خلال يومي عمل',v.d,{k:'vr'+v.id}));
  /* المخزون */
  if(on)for(const m of stock(f.id)){if(m.days==null)continue;if(m.bal<=0&&m.crit)P(f,'st','critical','ب.7',`نفاد ${m.n}`,asof,{k:'s0'+m.id,now:1});else if(m.days<30)P(f,'st','medium','ب.7',`${m.n}: الرصيد يكفي ${Math.max(0,Math.floor(m.days))} يوماً تقريباً`,asof,{k:'s1'+m.id,now:1})}}
 return out.filter(v=>v.d<=asof).sort((a,b)=>SEVO[a.sev]-SEVO[b.sev]||(a.d<b.d?1:-1))}
export const cfu=r=>yes(r.tntc)?999:Math.round((r.colonies||0)*100/(r.volume||100));
export const chemBad=r=>[['turbidity','العكارة',v=>v>=5],['ec','الناقلية',v=>v>1400],['no3','النترات',v=>v>50],['no2','النتريت',v=>v>3],['nh3','الأمونيا',v=>v>1.5],['fluoride','الفلوريد',v=>v>1.5]].filter(([k,,t])=>r[k]!=null&&t(r[k])).map(x=>x[1]);
export const score=(r,t)=>{if(r.score!=null&&r.score!==''&&isFinite(+r.score))return+r.score;if(t==='wm'){const k=[1,2,3,4,5,6,7,8].map(i=>r['wm'+i]).filter(v=>v&&v!=='na');return k.length?Math.round(k.filter(yes).length*100/k.length):0}if(t==='ipc')return[2,3,4,5,6,7,8,9,10,11].filter(i=>yes(r['ipc'+i])).length*10;const k=Object.entries(FORMS.wash_in_weekly.f).filter(([,d])=>d.c==='cond').map(([n])=>r[n]).filter(v=>v&&v!=='na');return k.length?Math.round(k.filter(v=>v==='ok').length*100/k.length):0};
export const lastImport=()=>{const t=S.sync.kobo?.wash_wq_daily;return t?iso(new Date(t)):null};
export const lastVisit=(f,d=today())=>live(S.visits).filter(v=>v.f===f&&v.d<=d).map(v=>v.d).sort().at(-1)||null;
export const activeWork=(f,d=today())=>live(S.works).find(w=>w.f===f&&w.st!=='done'&&w.s<=d);
export const active=(vs,d=today())=>vs.filter(v=>!isHandled(v,d)&&(v.now||v.d>=add(d,-7)));
export const isHandled=(v,d=today())=>{const x=S.handled[v.id];if(!x)return false;if(x.ref){const r=[...S.tasks,...S.issues].find(q=>q.id===x.ref);if(r&&!r.del&&(r.st==='closed'||r.st==='done')&&v.now)return r.at>=add(d,-2);return !!r&&!r.del&&r.st!=='cancel'}return !v.now||x.until>=d};
let cache=null;export const bust=()=>{cache=null};
export const curV=()=>cache&&cache.d===today()?cache.v:(cache={d:today(),v:violations()}).v;
export function cell(f,dom,av){const x=av.filter(v=>v.f===f.id&&v.dom===dom).sort((a,b)=>SEVO[a.sev]-SEVO[b.sev])[0];if(x)return x.sev;const d=add(today(),-7);const has={wq:K('wash_wq_daily',f.id).some(r=>r.d>=d),wm:K('wash_wm_daily_audit',f.id).some(r=>r.d>=d),ipc:K('wash_ipc_daily',f.id).some(r=>r.d>=d),in:K('wash_in_weekly',f.id).some(r=>r.d>=add(d,-1)),st:stock(f.id).some(m=>m.days!=null),vs:!!lastVisit(f.id)}[dom];return has?'ok':'nd'}
/* ---------- المستحقات: ما يجب أن يدخل في الخطة ---------- */
export function dues(u){const o=[],t=today();for(const f of facs().filter(f=>!u||f.as===u)){const on=f.st==='on'||f.st==='part';const L=(k)=>K(k,f.id).at(-1)?.d;const s=f.start||cfg().start||t;if(f.st==='rehab'&&activeWork(f.id)){const n=lastVisit(f.id)||activeWork(f.id).s;o.push({f:f.id,k:'rehab',t:'زيارة إشراف على التأهيل',due:add(n,2)})}
  if(on){o.push({f:f.id,k:'visit',t:'زيارة دورية',due:add(lastVisit(f.id)||s,14)});o.push({f:f.id,k:'bact',t:'فحص جرثومي',due:add(L('wash_wq_bacteriological')||s,15)});o.push({f:f.id,k:'chem',t:'فحص كيميائي',due:add(L('wash_wq_chemical')||s,30)});const n=K('wash_in_weekly',f.id).at(-1);if(n?.last_tank_clean)o.push({f:f.id,k:'tank',t:'تنظيف الخزان وتعقيمه',due:add(n.last_tank_clean,183)})}}
 return o.sort((a,b)=>a.due<b.due?-1:1)}
/* ---------- المخزون ---------- */
export const mats=()=>(cfg().mats||[]).filter(m=>!m.del);
export function stock(f){const mv=live(S.moves).filter(m=>m.to===f||m.from===f).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.at<b.at?-1:1),isF=!!fac(f);return mats().map(m=>{let bal=0,ld=null,cnt=null;for(const x of mv){if(x.m!==m.id)continue;if(x.k==='count'){bal=x.q;cnt=x.d;ld=x.d}else{if(isF&&ld&&m.use){bal=Math.max(0,bal-m.use/30*diff(x.d,ld))}if(x.to===f)bal+=x.q;if(x.from===f)bal-=x.q;ld=x.d}}
  if(ld===null)return{...m,bal:null,days:null};if(isF&&m.use)bal=Math.max(0,bal-m.use/30*Math.max(0,diff(today(),ld)));bal=/^(كغ|لتر|غالون)$/.test(m.u)?Math.round(bal*10)/10:Math.floor(bal+.001);return{...m,bal,cnt,ld,days:isF?(m.use?bal/(m.use/30):null):(m.use?bal/(m.use/30*Math.max(1,(cfg().facs||[]).filter(q=>!q.del&&q.store===f&&(q.st==='on'||q.st==='part')).length)):null)}})}
/* ---------- المؤشرات الشهرية ---------- */
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null;const pct=(a,b)=>b?Math.round(a*100/b):null;
export function workdays(a,b){let n=0;for(let d=a;d<=b;d=add(d,1))if(isWork(d))n++;return n}
export function kpi(m,only){const a=m+'-01',e=monthEnd(m),b=e<today()?e:today(),inM=r=>r.d>=a&&r.d<=b;const F=facs().filter(f=>!only||f.id===only);const g=k=>F.flatMap(f=>K(k,f.id).filter(inM));const W=g('wash_wq_daily');const rd=W.flatMap(r=>(r.frc_rep||[]).filter(x=>x.frc!=null));const bt=g('wash_wq_bacteriological'),ch=g('wash_wq_chemical'),ho=g('wash_wm_handover'),cp=F.flatMap(f=>K('wash_capa_incidents',f.id));
 let need=0,got=0;for(const f of F){if(!f.mon||!(f.st==='on'||f.st==='part'))continue;const s=f.mon>a?f.mon:a;const li=lastImport();const en=li&&li<b?li:b;if(s>en)continue;need+=3*workdays(s,en);['wash_wq_daily','wash_wm_daily_audit','wash_ipc_daily'].forEach(k=>got+=new Set(K(k,f.id).filter(r=>r.d>=s&&r.d<=en&&isWork(r.d)).map(r=>r.d)).size)}
 const ids=new Set(F.map(f=>f.id)),pl=live(S.plan).filter(p=>inM(p)&&ids.has(p.p)&&p.st!=='cancel'&&p.st!=='post'&&!p.un&&(p.d<today()||p.st==='done')),T=live(S.tasks).filter(t=>t.due>=a&&t.due<=b&&(t.due<today()||t.st==='done')&&t.st!=='cancel'&&t.st!=='hold'&&(!only||t.p===only)),nw=live(S.tasks).filter(t=>t.cr>=a&&t.cr<=b&&t.st!=='cancel'&&(!only||t.p===only));
 const is=live(S.issues).filter(i=>ids.has(i.f)&&i.due>=a&&i.due<=b),inc=live(S.incidents).filter(i=>ids.has(i.f)&&i.d>=a&&i.d<=b);const cd=cp.filter(r=>r.target_date>=a&&r.target_date<=b);const rep=inc.filter(i=>i.rep!=null);const onF=F.filter(f=>f.st==='on'||f.st==='part').length;
 return{frcOk:pct(rd.filter(x=>x.frc>=0.5&&x.frc<=1).length,rd.length),rdN:rd.length,bad:rd.filter(x=>x.frc<0.2&&!rdCorrected(x)).length,bact:bt.length,bactNeed:onF*2,bactPos:bt.filter(r=>cfu(r)>0).length,bactHigh:bt.filter(r=>cfu(r)>10).length,chem:ch.length,chemNeed:onF,wm:avg(g('wash_wm_daily_audit').map(r=>score(r,'wm'))),wmOk:pct(g('wash_wm_daily_audit').filter(r=>score(r,'wm')===100).length,g('wash_wm_daily_audit').length),ho:ho.length,hoOk:ho.filter(r=>yes(r.receipt)).length,ipc:avg(g('wash_ipc_daily').map(r=>score(r,'ipc'))),hw:pct(g('wash_ipc_daily').filter(r=>!no(r.ipc2)&&!no(r.ipc3)).length,g('wash_ipc_daily').length),inf:avg(g('wash_in_weekly').map(r=>score(r,'in'))),wkN:g('wash_in_weekly').length,comp:pct(Math.min(got,need),need),got,need,
  capaDue:cd.length+is.length,capaOk:cd.filter(r=>r.status==='closed'&&r.close_date<=r.target_date).length+is.filter(i=>i.st==='closed'&&i.closed<=i.due).length,vPlan:pl.length,vDone:pl.filter(p=>p.st==='done').length,vis:live(S.visits).filter(v=>ids.has(v.f)&&inM(v)).length,tDue:T.length,tOk:T.filter(t=>t.st==='done'&&t.doneAt<=t.due).length,tNew:nw.length,tUn:nw.filter(t=>t.un).length,inc:inc.length,incOk:rep.filter(i=>i.rep<=emg(i.t).rep||!emg(i.t).rep).length,incRep:rep.length}}
export function rag(f,m){const k=kpi(m,f.id);const c=[];const s=(v,g,r,inv)=>v==null?null:inv?(v<=g?'g':v>=r?'r':'y'):(v>=g?'g':v<r?'r':'y');c.push(['قراءات الكلور ضمن المجال المثالي',k.frcOk,'%',s(k.frcOk,90,75)]);c.push(['قراءات أقل من 0.2 غير مصححة',k.rdN?k.bad:null,'',k.rdN?(k.bad?'r':'g'):null]);c.push(['فحوص جرثومية فوق الصفر',k.bact?k.bactPos:null,'',k.bact?(k.bactHigh?'r':k.bactPos?'y':'g'):null]);c.push(['تدقيقات نفايات مطابقة',k.wmOk,'%',s(k.wmOk,90,75)]);c.push(['أيام توفر الصابون والماء',k.hw,'%',s(k.hw,95,80)]);c.push(['اكتمال الاستبيانات',k.comp,'%',s(k.comp,95,85)]);c.push(['إجراءات مغلقة في موعدها',k.capaDue?pct(k.capaOk,k.capaDue):null,'%',k.capaDue?s(pct(k.capaOk,k.capaDue),80,60):null]);const l=c.map(x=>x[3]).filter(Boolean);return{c,all:!l.length?null:l.includes('r')?'r':l.includes('y')?'y':'g'}}
export function scoreCard(u,m,card={}){const a=m+'-01',e=monthEnd(m),b=e<today()?e:today();const T=live(S.tasks).filter(t=>t.as===u&&t.due>=a&&t.due<=b&&(t.due<today()||t.st==='done')&&t.st!=='cancel'&&t.st!=='hold');const q=T.filter(t=>t.q).map(t=>t.q);const pl=live(S.plan).filter(p=>p.as===u&&p.d>=a&&p.d<=b&&p.st!=='cancel'&&!p.un&&(p.d<today()||p.st==='done')&&!(p.st==='post'&&!String(p.why).startsWith('أخرى'))&&fac(p.p));const I=live(S.issues).filter(i=>i.fu===u&&i.due>=a&&i.due<=b);
 const r=[{n:'الالتزام بمواعيد المهام',w:.3,tg:90,v:T.length?Math.min(1,T.filter(t=>t.st==='done'&&t.doneAt<=t.due).length/T.length):null,x:`${T.filter(t=>t.st==='done'&&t.doneAt<=t.due).length} من ${T.length}`},{n:'جودة المخرجات',w:.2,tg:85,v:q.length?q.reduce((x,y)=>x+y,0)/q.length/3:null,x:q.length?`متوسط ${(q.reduce((x,y)=>x+y,0)/q.length).toFixed(1)} من 3`:'لا تقييمات'},{n:'تنفيذ الزيارات المخططة',w:.2,tg:90,v:pl.length?pl.filter(p=>p.st==='done').length/pl.length:null,x:`${pl.filter(p=>p.st==='done').length} من ${pl.length}`},{n:'إغلاق الملاحظات في موعدها',w:.1,tg:80,v:I.length?I.filter(i=>i.st==='closed'&&i.closed<=i.due).length/I.length:null,x:`${I.filter(i=>i.st==='closed'&&i.closed<=i.due).length} من ${I.length}`},{n:'المبادرة وحل المشكلات',w:.1,tg:80,v:card.ini?card.ini/5:null,x:card.ini?`${card.ini} من 5`:'لم يُقيَّم'},{n:'التعاون والالتزام بالإجراءات',w:.1,tg:80,v:card.coo?card.coo/5:null,x:card.coo?`${card.coo} من 5`:'لم يُقيَّم'}];
 const ok=r.filter(x=>x.v!=null),w=ok.reduce((s,x)=>s+x.w,0);const tot=w?ok.reduce((s,x)=>s+x.v*x.w,0)/w:null;return{r,tot,w,lv:tot==null?'—':tot>=.9?'ممتاز':tot>=.75?'جيد':tot>=.6?'يحتاج إلى تحسين':'غير مقبول'}}
/* ---------- الكلور ---------- */
export const dose=(v,c,p)=>v*c/(p/100);export const liquidMl=(v,c,p)=>v*c/(p*10)*1000;
export const solG=(pc,l,p)=>pc*10*l/(p/100);
/* ---------- الدمج ---------- */
export const SYNC=['tasks','plan','visits','issues','incidents','moves','works','leaves','meetings'];
export function mergeCol(loc,inc){const ix=new Map(loc.map((x,i)=>[x.id,i]));const r={n:0,u:0,s:0,conf:[]};const bare=({at,by,vs,h,ok,q,qn,...o})=>JSON.stringify(Object.keys(o).sort().map(k=>[k,o[k]]));for(const x of inc){const i=ix.get(x.id);if(i===undefined){loc.push(x);ix.set(x.id,loc.length-1);r.n++;continue}const l=loc[i];if(l.at===x.at||(l.vs||[]).includes(x.at)){r.s++;continue}if((x.vs||[]).includes(l.at)){loc[i]=x;r.u++;continue}if(bare(l)===bare(x)){if(x.at>l.at)loc[i]=x;r.s++;continue}if(l.em0&&x.em0&&(!(l.vs||[]).length||!(x.vs||[]).length)){if((x.vs||[]).length||(!(l.vs||[]).length&&x.at>l.at)){loc[i]=x;r.u++}else r.s++;continue}r.conf.push({l,x})}return r}
