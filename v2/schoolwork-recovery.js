/* Recovery scanner. No data leaves device until an explicit authenticated sync. */
(function(){
'use strict';
const root=document.documentElement, copy=x=>JSON.parse(JSON.stringify(x)), obj=x=>x&&typeof x==='object'&&!Array.isArray(x), parse=x=>{try{return JSON.parse(x)}catch{return null}};
const relevant=k=>/^(cloudberry(?:[-:]|$)|studybuddy(?:[-:]|$)|study-buddy(?:[-:]|$))/i.test(k)&&!/auth|token|password|credential|secret|recovery-snapshot/i.test(k);
const localKeys=()=>{const out={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&relevant(k))out[k]=localStorage.getItem(k);}return out;};
let startup={};try{startup=localKeys();}catch(e){}
const validDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s));
const validTime=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}/.test(s)&&Number.isFinite(Date.parse(s));
const evidence=(k,v)=>v!==null&&v!==undefined&&v!==''&&(!Array.isArray(v)||v.length)&&(!obj(v)||Object.keys(v).length);
const fields=['subjectFlow','mathPracticeAttempts','bjuAnswers','bjuDrafts','bjuMultipleChoice','dailyPlanRoutine','dailyPlanChecks','taskDates','v2Lessons','learningPassport','grades','chapterAssessments','readingLog','readingGrades','libraryBooks','mathDaily','gratitude','gratitudeHistory','mathReasoningCredits','subjectReasoning','watchedMovies','scienceFair','loginDays','sessions','mathVideosWatched','dailyMathSubmissions','writingSubmissions','stories','writing','writingDrafts','storyDrafts'];
function scan(){
 const now=localKeys(),raw={...startup,...now},candidate={},items=[],seen=new Set(),conflicts=[];
 const put=(path,value)=>{let x=candidate;for(const p of path.slice(0,-1))x=x[p]||(x[p]={});const k=path.at(-1);if(x[k]===undefined)x[k]=copy(value);};
 const add=(source,key,date,kind,value)=>{if(!evidence(key,value))return;const sig=JSON.stringify([key,value]);if(seen.has(sig))return;seen.add(sig);items.push({source,key,date:date||'',kind,value:copy(value)});};
 function merge(a,b,path=''){if(a===undefined)return copy(b);if(b===undefined)return copy(a);if(Array.isArray(a)&&Array.isArray(b))return [...new Map([...a,...b].map(x=>[JSON.stringify(x),x])).values()];if(obj(a)&&obj(b)){const o=copy(a);for(const [k,v] of Object.entries(b)){if(['__proto__','constructor','prototype'].includes(k))continue;o[k]=merge(o[k],v,path+'.'+k);}return o;}if(JSON.stringify(a)!==JSON.stringify(b))conflicts.push({path});return a;}
 function core(value,source){if(!obj(value))return;for(const f of fields)if(evidence(f,value[f])){candidate[f]=merge(candidate[f],value[f],f);add(source,f,'','Saved state field',value[f]);}for(const [k,v] of Object.entries(value))if(!fields.includes(k)&&k!=='recoveredLocalEvidence'&&/writing|story|submission/i.test(k))add(source,k,'','Unclassified schoolwork — backup only',v);}
 for(const [source,bag] of [['Before app sync',startup],['Current device',now]]){for(const [k,rawValue] of Object.entries(bag)){
 const v=parse(rawValue);
 if(k==='cloudberry-companion-v2'){core(v,source);continue;}
 if(k==='cloudberry-subject-flow-v1'&&obj(v)){candidate.subjectFlow=merge(candidate.subjectFlow,v,'subjectFlow');add(source,k,'','Lesson history',v);continue;}
 let m=k.match(/^cloudberry-math-draft-(\d{4}-\d{2}-\d{2}):(\d+)$/);
 if(m&&obj(v)&&Array.isArray(v.answers)&&v.answers.some(a=>String(a||'').trim())){add(source,k,m[1],'Math draft / scratch work',v);continue;}
 m=k.match(/^cloudberry-routine-(\d{4}-\d{2}-\d{2})$/);if(m&&obj(v)&&Object.values(v).some(Boolean)){put(['dailyPlanRoutine',m[1]],v);add(source,k,m[1],'Historical checklist',v);continue;}
 m=k.match(/^cloudberry-plan-done:(\d{4}-\d{2}-\d{2})$/);if(m&&obj(v)&&Object.values(v).some(Boolean)){put(['dailyPlanChecks',m[1]],v);add(source,k,m[1],'Historical checklist',v);continue;}
 m=k.match(/^cloudberry:bju:answers:(.+)$/);if(m&&!m[1].endsWith(':submitted')&&obj(v)&&Object.values(v).some(a=>String(a||'').trim())){const title=m[1],stamp=bag[k+':submitted']||raw[k+':submitted'];add(source,k,validTime(stamp)?stamp.slice(0,10):'','BJU '+(validTime(stamp)?'submitted local answers':'draft'),v);if(validTime(stamp)){put(['bjuAnswers',title],{submittedAt:stamp,questions:Object.keys(v).map(i=>'Original question '+(Number(i)+1)+' (text unavailable)'),answers:Object.values(v),recovered:true});}continue;}
 m=k.match(/^cloudberry:bju:mc:(.+)$/);if(m&&obj(v)&&Object.keys(v).length){add(source,k,'','BJU quiz selections — original answer key needed',v);continue;}
 m=k.match(/^cloudberry-math-attempts-(\d+)$/);if(m&&obj(v)&&Object.keys(v).length){add(source,k,'','Math problem answers — original dates unavailable',v);continue;}
 m=k.match(/^cloudberry-gratitude-(\d{4}-\d{2}-\d{2})$/);if(m&&rawValue.trim()){put(['gratitude',m[1]],rawValue);add(source,k,m[1],'Gratitude entry',rawValue);continue;}
 if(k==='cloudberry:watchedMovies'&&obj(v)){candidate.watchedMovies=merge(candidate.watchedMovies,v,'watchedMovies');add(source,k,'','Movie history',v);continue;}
 if(k==='cloudberry-sciencefair-2026-v1'&&obj(v)){candidate.scienceFair=merge(candidate.scienceFair,v,'scienceFair');add(source,k,'','Science fair work',v);continue;}
 if(!/subject-flow|recovery|backup/i.test(k)&&/writing|story|reading|science|civic|social|math|submission|assignment/i.test(k)&&evidence(k,v??rawValue))add(source,k,(k.match(/\d{4}-\d{2}-\d{2}/)||[])[0]||'','Other local evidence — backup only',v??rawValue);
 }}
 // Keep raw fragments separate; never invent dates, grades, or completion.
 const archive={};for(const a of items){if(!/draft|backup only|unavailable|original answer key|Other local evidence/i.test(a.kind))continue;const str=JSON.stringify([a.key,a.value]);let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);const id='r'+(h>>>0).toString(16)+'_'+str.length;archive[id]={key:a.key,date:a.date,kind:a.kind,value:a.value};}
 if(Object.keys(archive).length)candidate.recoveredLocalEvidence=archive;
 return {candidate,items,conflicts,raw,startup:copy(startup),current:now};
}
const make=(t,v)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=v;return n;};

const backupDB=()=>new Promise((resolve,reject)=>{const req=indexedDB.open('cloudberry-schoolwork-recovery',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('snapshots'))req.result.createObjectStore('snapshots',{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Backup database is blocked'));});
async function preserve(result){
 const id=new Date().toISOString()+'-'+Math.random().toString(36).slice(2),payload=JSON.stringify({format:'cloudberry-recovery-2',createdAt:new Date().toISOString(),startup:result.startup,current:result.current,candidate:result.candidate});
 let db;try{db=await backupDB();await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readwrite');tx.objectStore('snapshots').add({id,payload});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Backup transaction aborted'));});const saved=await new Promise((resolve,reject)=>{const tx=db.transaction('snapshots','readonly'),req=tx.objectStore('snapshots').get(id);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});if(saved?.payload!==payload)throw Error('Backup read-back mismatch');return {id,bytes:new Blob([payload]).size,payload,storage:'IndexedDB'};}
 catch(e){const key='cloudberry-recovery-snapshot-'+id;localStorage.setItem(key,payload);if(localStorage.getItem(key)!==payload)throw Error('Backup read-back mismatch');return {id,bytes:new Blob([payload]).size,payload,storage:'localStorage'};}finally{db?.close();}
}
async function loadExisting(){
 let db;try{db=await backupDB();const records=await new Promise((resolve,reject)=>{const req=db.transaction('snapshots','readonly').objectStore('snapshots').getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 const first=records.sort((a,b)=>a.id.localeCompare(b.id)).find(r=>{const p=parse(r.payload);return obj(p?.candidate)&&Object.keys(p.candidate).length;});if(first)return {id:first.id,payload:first.payload,bytes:new Blob([first.payload]).size,storage:'IndexedDB'};
 }finally{db?.close();}
 return null;
}
function mount(){
 const section=make('section');section.className='card section';section.id='schoolworkRecovery';section.hidden=true;section.style.margin='16px 0';
 const title=make('h2','Schoolwork Recovery'),intro=make('p','For Mom: scan, verify a private on-device backup, then merge without replacing existing cloud records. No Files app needed.'),status=make('p','Ready to scan.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const scanBtn=make('button','Load existing verified backup'),backup=make('button','Export extra copy (optional)'),sync=make('button','Merge recovered work into cloud');for(const b of [scanBtn,backup,sync]){b.type='button';b.className='soft';}
 const checks=make('div'),list=make('div');section.append(title,intro,scanBtn,sync,backup,status,checks,list);backup.disabled=true;sync.disabled=true;
 const target=document.getElementById('today')||document.querySelector('main');target?.prepend(section);
 let result=null,verifiedBackup=null,busy=false,cloud=null;
 const student=()=>root.dataset.cloudRole==='student';
 function paint(){checks.replaceChildren();for(const [label,value] of [['Local scan',result?(result.items.length?result.items.length+' evidence groups found':'Existing backup loaded'):'Not run'],['Private backup',verifiedBackup?'Verified on this device · '+Math.round(verifiedBackup.bytes/1024)+' KB':'Not verified'],['Cloud merge',cloud?'Confirmed by server read-back · '+cloud.added+' new evidence values':'Not confirmed'],['Parent View',cloud?'Ready for parent to check':'Not confirmed']]){const p=make('p');p.append(make('strong',label+': '),document.createTextNode(value));checks.append(p);}scanBtn.disabled=busy;backup.disabled=busy||!verifiedBackup;sync.disabled=busy||!verifiedBackup||!result;}
 function visibility(){section.hidden=!student();if(!student()){result=null;verifiedBackup=null;cloud=null;list.replaceChildren();}paint();}
 scanBtn.onclick=async()=>{if(!student()||busy)return;busy=true;result=null;verifiedBackup=null;cloud=null;list.replaceChildren();status.textContent='Reading existing private backup…';paint();try{verifiedBackup=await loadExisting();if(verifiedBackup){const p=parse(verifiedBackup.payload);result={candidate:p.candidate,items:[],conflicts:[]};status.textContent='Existing backup read and verified. No new copy created.';}else{result=scan();verifiedBackup=await preserve(result);status.textContent='First private backup verified.';}list.append(make('p','Original backup retained. Recovery will send only supported schoolwork records, not duplicate full state fragments.'));}catch(e){status.textContent='Backup not verified: '+String(e.message||e)+'. Original storage was not deleted.';}finally{busy=false;paint();}};

 backup.onclick=()=>{if(!student()||!verifiedBackup||busy)return;const blob=new Blob([verifiedBackup.payload],{type:'application/json'}),url=URL.createObjectURL(blob),a=make('a');a.href=url;a.download='cloudberry-private-schoolwork-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Extra download requested. The in-app backup is already verified.';};
 sync.onclick=async()=>{if(!student()||!result||!verifiedBackup||busy)return;if(!window.cloudberryRecoveryCloud){status.textContent='Cloud connection not ready. Your verified backup is retained; retry when connected.';return;}busy=true;cloud=null;status.textContent='Merging and checking the actual cloud record…';paint();try{const candidate=copy(result.candidate);delete candidate.recoveredLocalEvidence;cloud=await window.cloudberryRecoveryCloud.merge(candidate);status.textContent='Cloud verified: '+cloud.added+' new evidence values; '+cloud.conflicts+' conflicting existing values preserved. Check Mom’s View.';}catch(e){status.textContent='Cloud recovery not confirmed: '+String(e.code||'')+' '+String(e.message||e)+'. Your verified private backup is retained.';}finally{busy=false;paint();}};
 new MutationObserver(visibility).observe(root,{attributes:true,attributeFilter:['data-cloud-role']});visibility();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();