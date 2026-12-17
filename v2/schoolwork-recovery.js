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
 const add=(source,key,date,kind,value)=>{if(!evidence(key,value))return;const sig=JSON.stringify([source,key,value]);if(seen.has(sig))return;seen.add(sig);items.push({source,key,date:date||'',kind,value:copy(value)});};
 function merge(a,b,path=''){if(a===undefined)return copy(b);if(b===undefined)return copy(a);if(Array.isArray(a)&&Array.isArray(b))return [...new Map([...a,...b].map(x=>[JSON.stringify(x),x])).values()];if(obj(a)&&obj(b)){const o=copy(a);for(const [k,v] of Object.entries(b)){if(['__proto__','constructor','prototype'].includes(k))continue;o[k]=merge(o[k],v,path+'.'+k);}return o;}if(JSON.stringify(a)!==JSON.stringify(b))conflicts.push({path});return a;}
 function core(value,source){if(!obj(value))return;for(const f of fields)if(evidence(f,value[f])){candidate[f]=merge(candidate[f],value[f],f);add(source,f,'','Saved state field',value[f]);}for(const [k,v] of Object.entries(value))if(!fields.includes(k)&&/writing|story|submission/i.test(k))add(source,k,'','Unclassified schoolwork — backup only',v);}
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
 if(/writing|story|reading|science|civic|social|math|submission|assignment/i.test(k)&&evidence(k,v??rawValue))add(source,k,(k.match(/\d{4}-\d{2}-\d{2}/)||[])[0]||'','Other local evidence — backup only',v??rawValue);
 }}
 // Keep raw fragments separate; never invent dates, grades, or completion.
 const archive={};for(const a of items){if(!/draft|backup only|unavailable|original answer key|Other local evidence/i.test(a.kind))continue;const str=JSON.stringify([a.key,a.value]);let h=2166136261;for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);const id='r'+(h>>>0).toString(16)+'_'+str.length;archive[id]={key:a.key,date:a.date,kind:a.kind,value:a.value};}
 if(Object.keys(archive).length)candidate.recoveredLocalEvidence=archive;
 return {candidate,items,conflicts,raw,startup:copy(startup),current:now};
}
const make=(t,v)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=v;return n;};
function mount(){
 const section=make('section');section.className='card section';section.id='schoolworkRecovery';section.hidden=true;section.style.margin='16px 0';
 const title=make('h2','Schoolwork Recovery'),intro=make('p','For Mom: scan this original student browser for locally saved work. Scanning does not change the cloud or delete anything.'),status=make('p','Sign in as the student to use recovery.');status.setAttribute('role','status');
 const scanBtn=make('button','Scan this device'),backup=make('button','Save private backup'),sync=make('button','Merge recovered work into cloud');for(const b of [scanBtn,backup,sync]){b.type='button';b.className='soft';}
 const list=make('div');section.append(title,intro,scanBtn,backup,sync,status,list);backup.disabled=true;sync.disabled=true;
 const target=document.getElementById('today')||document.querySelector('main');target?.prepend(section);
 let result=null,downloaded=false,busy=false;
 const student=()=>root.dataset.cloudRole==='student';
 function visibility(){section.hidden=!student();if(!student()){result=null;downloaded=false;list.replaceChildren();backup.disabled=true;sync.disabled=true;}}
 scanBtn.onclick=()=>{if(!student()||busy)return;try{result=scan();downloaded=false;list.replaceChildren();const dates=[...new Set(result.items.map(x=>x.date).filter(validDay))].sort();status.textContent=result.items.length+' local evidence groups found; '+dates.length+' explicitly dated days. Some groups contain older or duplicate records.';for(const d of dates)list.append(make('p',d+' · '+result.items.filter(x=>x.date===d).length+' evidence group(s)'));list.append(make('p','Undated or original-question fragments are preserved as evidence, not graded. '+result.conflicts.length+' conflicting state values retained in the private backup.'));backup.disabled=false;sync.disabled=true;}catch(e){status.textContent='Scan failed: '+String(e.message||e);}};
 backup.onclick=()=>{if(!student()||!result||busy)return;try{const blob=new Blob([JSON.stringify({format:'cloudberry-recovery-1',createdAt:new Date().toISOString(),startup:result.startup,current:result.current,candidate:result.candidate},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=make('a');a.href=url;a.download='cloudberry-private-schoolwork-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);downloaded=true;sync.disabled=false;status.textContent='Backup download requested. Confirm the file is saved before merging.';}catch(e){status.textContent='Backup failed: '+String(e.message||e);}};
 sync.onclick=async()=>{if(!student()||!result||!downloaded||busy)return;if(!confirm('Confirm you saved the private backup. Merge recovered evidence without replacing existing cloud values?'))return;if(!window.cloudberryRecoveryCloud){status.textContent='Recovery cloud connection is not ready. Keep the backup and try again when connected.';return;}busy=true;sync.disabled=backup.disabled=scanBtn.disabled=true;try{const response=await window.cloudberryRecoveryCloud.merge(result.candidate);status.textContent='Cloud verified: '+response.added+' new evidence values; '+response.conflicts+' existing conflicting values preserved. Open Mom’s View on the other device.';}catch(e){status.textContent='Recovery not confirmed: '+String(e.code||e.message||e)+'. Your original local backup is unchanged.';}finally{busy=false;scanBtn.disabled=false;backup.disabled=false;sync.disabled=false;}};
 new MutationObserver(visibility).observe(root,{attributes:true,attributeFilter:['data-cloud-role']});visibility();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();