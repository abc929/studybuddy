/* V2 parent portfolio/history: read-only view over shared V1/V2 student state. */
(function(){
'use strict';
const root=document.documentElement,mom=document.getElementById('mom');
if(!mom)return;
const panel=document.createElement('section');
panel.id='v2PortfolioHistory';
panel.className='section card';
mom.append(panel);
const style=document.createElement('style');
style.textContent=`
#v2PortfolioHistory .ph-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}
#v2PortfolioHistory .ph-stat{border:1px solid #eadfe7;border-radius:14px;padding:10px;background:#fff}
#v2PortfolioHistory .ph-stat b{display:block;font-size:1.35rem}
#v2PortfolioHistory details{margin:8px 0;padding:10px;border:1px solid #eee1e8;border-radius:12px;background:#fffdfd}
#v2PortfolioHistory summary{cursor:pointer;font-weight:750}
#v2PortfolioHistory .ph-muted{color:#786d7e;font-size:.88rem}
#v2PortfolioHistory .ph-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
#v2PortfolioHistory .ph-card{border:1px solid #eee1e8;border-radius:14px;padding:12px;background:#fff}
`;
document.head.append(style);
const el=(t,v,c)=>{const n=document.createElement(t);if(v!==undefined)n.textContent=String(v);if(c)n.className=c;return n;};
const day=v=>{if(!v)return'';const s=String(v);if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const d=new Date(v);return Number.isFinite(d.getTime())?d.toISOString().slice(0,10):'';};
const when=v=>{const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleString():String(v||'');};
const score=r=>{for(const k of ['pct','score','percent','percentage']){const n=Number(r?.[k]);if(Number.isFinite(n)&&n>=0&&n<=100)return n;}return null;};
const text=v=>v==null?'':typeof v==='string'||typeof v==='number'||typeof v==='boolean'?String(v):Array.isArray(v)?v.map(text).join(' • '):Object.entries(v).map(([k,x])=>k+': '+text(x)).join(' • ');

function collect(state){
 const rows=[],seen=new Set();
 const add=(r)=>{const key=[r.kind,r.title,r.at||r.date,r.path].join('|');if(seen.has(key))return;seen.add(key);rows.push(r);};
 const flow=state.subjectFlow||{},done=flow.done||{},mathSteps=window.CloudberryFlow?.mathSteps||[],bjuSteps=window.CloudberryFlow?.bjuSteps||[];
 for(const [sub,label] of [['math','Math'],['tg','Language Arts'],['bju','BJU Reading']]){
  for(const [idx,at] of Object.entries(done[sub]||{})){
   const i=Number(idx);
   const title=sub==='math'?(mathSteps[i]?.join(' · ')||'Math step '+(i+1)):sub==='tg'?'The Good and the Beautiful · Lesson '+(13+i):(bjuSteps[i]?.[0]||'BJU reading '+(i+1));
   add({kind:'Completed lesson',subject:label,title,at,path:'subjectFlow.done.'+sub+'.'+idx});
  }
 }
 for(const a of state.chapterAssessments||[])if(a?.at)add({kind:'Math chapter check',subject:'Math',title:a.chapter||'Chapter check',at:a.at,grade:score(a),summary:(a.correct??'—')+'/'+(a.total??'—')+' correct',path:'chapterAssessments'});
 for(const [title,r] of Object.entries(state.bjuAnswers||{}))if(r?.submittedAt)add({kind:'BJU written response',subject:'BJU Reading',title,at:r.submittedAt,grade:score(r),summary:(r.answers||[]).filter(Boolean).length+' response(s) saved',details:(r.questions||[]).map((q,i)=>[q,r.answers?.[i]||'(blank)']),path:'bjuAnswers.'+title});
 for(const [key,r] of Object.entries(state.dailyMathSubmissions||{}))if(r?.submittedAt)add({kind:'Submitted math work',subject:'Math',title:r.lesson||key,at:r.submittedAt,grade:score(r),summary:r.status||'Submitted',path:'dailyMathSubmissions.'+key});
 for(const [key,r] of Object.entries(state.v2Lessons||{}))if(r?.submittedAt||r?.completedAt)add({kind:'V2 lesson submission',subject:/civic/i.test(key)?'Social Studies':/science/i.test(key)?'Science':'Other',title:r.title||r.lesson||key,at:r.submittedAt||r.completedAt,grade:score(r),summary:r.status||'Completed',path:'v2Lessons.'+key});
 for(const [key,r] of Object.entries(state.learningPassport||{}))if(r?.completedAt)add({kind:'Learning Passport',subject:'Portfolio',title:r.title||r.place||key,at:r.completedAt,summary:[r.category,r.country,r.place].filter(Boolean).join(' · '),details:(r.questions||[]).map((q,i)=>[q,r.responses?.[i]||'']),path:'learningPassport.'+key});
 for(const r of state.readingLog||[])if(r?.date)add({kind:'Reading log',subject:'BJU Reading',title:r.title||'Reading',date:r.date,summary:[r.author,r.chapters,r.status].filter(Boolean).join(' · '),path:'readingLog'});
 for(const r of state.readingGrades||[])if(r?.at)add({kind:'Reading assessment',subject:'BJU Reading',title:r.title||'Reading',at:r.at,grade:score(r),summary:r.feedback||'Completed',path:'readingGrades'});
 for(const r of state.grades||[])if(r?.at)add({kind:'Graded check',subject:r.subject||'Assessment',title:r.name||'Assessment',at:r.at,grade:score(r),summary:(r.correct??'—')+'/'+(r.total??'—')+' correct',path:'grades'});
 for(const [step,w] of Object.entries(state.mathVideosWatched||{}))if(w?.at)add({kind:'Math refresher watched',subject:'Math',title:w.lesson||'Math video · Step '+(Number(step)+1),at:w.at,path:'mathVideosWatched.'+step});


 // Include actual daily attempts, not just completion marks or video views.
 for(const [key,set] of Object.entries(flow.dailyMathSets||{})){const [date,idx]=key.split(':');for(const [i,a] of (set.attempts||[]).entries()){if(!a||!a.total)continue;add({kind:'Daily math attempt',subject:'Math',title:mathSteps[Number(idx)]?.join(' · ')||'Math practice',at:a.at||date,grade:Math.round(100*a.correct/a.total),summary:a.correct+'/'+a.total+' correct',details:[...(a.answers||[]).map(q=>[q.question,'Student: '+q.studentAnswer+' | Expected: '+q.correctAnswer]),...(a.scratch?[['Scratch work',a.scratch]]:[])],path:'subjectFlow.dailyMathSets.'+key+'.attempts.'+i});}}
 for(const [idx,set] of Object.entries(state.mathPracticeAttempts||{})){for(const [i,a] of (set.history||[]).entries()){if(!a.question||!(a.at||a.date))continue;add({kind:'Math problem response',subject:'Math',title:a.question,at:a.at||a.date,summary:a.correct?'Correct':'Needs review',details:[['Student answer',a.studentAnswer],['Expected',a.correctAnswer]],path:'mathPracticeAttempts.'+idx+'.history.'+i});}}
 for(const [title,r] of Object.entries(state.bjuDrafts||{}))if(r.updatedAt)add({kind:'Reading draft',subject:'BJU Reading',title,at:r.updatedAt,summary:'Saved draft — not necessarily submitted',details:(r.questions||[]).map((q,i)=>[q,r.answers?.[i]||'']),path:'bjuDrafts.'+title});
 for(const [title,r] of Object.entries(state.bjuMultipleChoice||{}))if(r.updatedAt)add({kind:'Reading knowledge check',subject:'BJU Reading',title,at:r.updatedAt,summary:'Recorded answers',details:(r.questions||[]).map((q,i)=>[q.question,q.choices?.[r.answers?.[i]?.selected]||'Not answered']),path:'bjuMultipleChoice.'+title});
 for(const [key,r] of Object.entries(state.mathReasoningCredits||{}))if(r.at)add({kind:'Math challenge',subject:'Math',title:r.title||'Daily challenge',at:r.at,summary:r.earned?'Bonus credit earned':'Attempt saved',details:[['Question',r.question],['Answer',r.answer]],path:'mathReasoningCredits.'+key});
 for(const [date,r] of Object.entries(state.gratitudeHistory||{}))if(r.savedAt)add({kind:'Gratitude journal',subject:'Other',title:'Daily gratitude',at:r.savedAt,details:[['Entry',r.text]],path:'gratitudeHistory.'+date});
 // Catch legacy/unknown submitted work so old writing/story records are not invisible.
 const skipTop=new Set(['chapterAssessments','bjuAnswers','dailyMathSubmissions','v2Lessons','learningPassport','readingLog','readingGrades','grades','mathVideosWatched','subjectFlow']);
 const walk=(obj,pathParts,depth)=>{
  if(!obj||typeof obj!=='object'||depth>5)return;
  if(Array.isArray(obj)){obj.forEach((x,i)=>walk(x,pathParts.concat(i),depth+1));return;}
  const at=obj.submittedAt||obj.completedAt||obj.at||obj.date;
  if(at&&pathParts.length){
   const p=pathParts.join('.');
   const hay=(p+' '+text(obj.title||'')+' '+text(obj.lesson||'')+' '+text(obj.name||'')+' '+text(obj.type||'')).toLowerCase();
   if(/writing|story|tgatb|good.?and.?beautiful|language|submission|assignment|work/.test(hay)){
    add({kind:/writing|story|tgatb|language/.test(hay)?'Writing / language artifact':'Saved submission',subject:/writing|story|tgatb|language/.test(hay)?'Language Arts':'Other',title:obj.title||obj.lesson||obj.name||pathParts[pathParts.length-1],at,grade:score(obj),summary:obj.status||obj.summary||obj.prompt||'Saved student work',path:p,details:Object.entries(obj).filter(([k,v])=>!['submittedAt','completedAt','at','date'].includes(k)&&['string','number','boolean'].includes(typeof v)).slice(0,8)});
   }
  }
  for(const [k,v] of Object.entries(obj))walk(v,pathParts.concat(k),depth+1);
 };
 for(const [k,v] of Object.entries(state))if(!skipTop.has(k))walk(v,[k],0);
 return rows.sort((a,b)=>String(b.at||b.date||'').localeCompare(String(a.at||a.date||'')));
}
function render(){
 panel.replaceChildren();
 if(root.dataset.cloudRole!=='parent'){return;}
 panel.append(el('h2','📁 Gabriella’s Portfolio & History'));
 panel.append(el('p','Read-only view of the same saved V1/V2 school record. This does not rewrite or migrate Gabriella’s work.','ph-muted'));
 if(root.dataset.parentDataReady!=='yes'){panel.append(el('p','Waiting for verified cloud progress…'));return;}
 const state=window.cloudberryStateApi?.exportState?.()||{},rows=collect(state);
 const recent=rows.filter(r=>day(r.at||r.date)>='2026-12-05'&&day(r.at||r.date)<='2026-12-17');panel.append(el('p','December 5–17: '+recent.length+' saved evidence records across '+new Set(recent.map(r=>day(r.at||r.date))).size+' dates. Individual attempts and drafts are evidence, not separate completed assignments.'));
 const completions=rows.filter(r=>r.kind==='Completed lesson').length;
 const graded=rows.filter(r=>Number.isFinite(r.grade)),avg=graded.length?Math.round(graded.reduce((n,r)=>n+r.grade,0)/graded.length):null;
 const writing=rows.filter(r=>r.subject==='Language Arts'&&/artifact|submission|response|completed/i.test(r.kind+' '+r.summary));
 const bju=rows.filter(r=>r.subject==='BJU Reading');
 const math=rows.filter(r=>r.subject==='Math');
 const stats=el('div',undefined,'ph-stats');
 for(const [v,l] of [[rows.length,'Saved records'],[completions,'Completed lessons'],[writing.length,'Writing / language'],[bju.length,'Reading records'],[math.length,'Math records'],[avg==null?'—':avg+'%','Recorded-score avg']]){const c=el('div',undefined,'ph-stat');c.append(el('b',v),el('span',l,'ph-muted'));stats.append(c);}
 panel.append(stats);
 const groups=[['✍️ Writing & Language Arts',rows.filter(r=>r.subject==='Language Arts')],['📚 Reading',bju],['🔢 Math',math],['🔬 Science & Social Studies',rows.filter(r=>['Science','Social Studies'].includes(r.subject))],['🌍 Passport & Other Portfolio',rows.filter(r=>['Portfolio','Other'].includes(r.subject))]];
 for(const [title,items] of groups){
  const box=el('section',undefined,'ph-card');box.append(el('h3',title),el('p',items.length+' saved record(s)','ph-muted'));
  if(!items.length)box.append(el('p','No saved records surfaced in this category yet.','ph-muted'));
  items.forEach(r=>{const d=el('details');const s=el('summary',(r.at||r.date?when(r.at||r.date)+' · ':'')+r.kind+' · '+r.title+(Number.isFinite(r.grade)?' · '+r.grade+'%':''));d.append(s);if(r.summary)d.append(el('p',r.summary));for(const pair of r.details||[])d.append(el('p',pair[0]+': '+text(pair[1])));d.append(el('p','Record source: '+r.path,'ph-muted'));box.append(d);});
  panel.append(box);
 }
 panel.append(el('p','If a day has no synced evidence, it stays “no evidence yet” rather than being counted as a zero or automatically marked incomplete.','ph-muted'));
}
for(const evt of ['cloudberry:parent-connected','cloudberry:remote-update','cloudberry:save'])window.addEventListener(evt,render);
document.querySelector('.tab[data-view="mom"]')?.addEventListener('click',render);
new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready','data-parent-updated-at']});
render();
})();