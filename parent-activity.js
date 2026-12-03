/* Parent-only academic dashboard built from Gabriella's synced records. */
(function(){
'use strict';
const parent=document.getElementById('mom');
if(!parent)return;
const panel=document.createElement('section');
panel.id='parentActivityJournal';
panel.className='section card parent-dashboard';
parent.insertBefore(panel,parent.querySelector('#momContent'));
const style=document.createElement('style');
style.textContent=`
 .parent-dashboard{border:0;background:transparent;box-shadow:none;margin:0;padding:0}.pd-switch{display:flex;gap:4px;background:#e8edf4;padding:4px;border-radius:12px;margin:12px 0}.pd-switch button{flex:1;border:0;background:transparent;border-radius:9px;padding:11px;font-weight:700;color:#526075}.pd-switch button[aria-selected=true]{background:white;color:#315c91;box-shadow:0 2px 6px #23304418}.pd-week-table{width:100%;table-layout:fixed;border-spacing:4px;border-collapse:separate;font-size:13px}.pd-week-table th:first-child{width:31%;text-align:left}.pd-week-table th{font-weight:650;color:#526075}.pd-week-table td{height:40px;vertical-align:middle}.pd-week-table td div{font-size:11px;white-space:nowrap}.pd-week-table th,.pd-week-table td{padding:3px}.pd-legacy-hidden{display:none!important}.pd-weekcard{background:white;border:1px solid #e5e9ef;border-radius:16px;padding:12px}.pd-compact-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0}.pd-compact-stats .pd-stat{padding:10px;min-width:0}.pd-compact-stats .pd-stat b{font-size:1.45rem}.pd-compact-stats .pd-muted{font-size:12px}@media(max-width:480px){.pd-week-table{font-size:11px;border-spacing:2px}.pd-week-table td div{font-size:10px}.pd-week-table th:first-child{width:33%}.pd-weekcard{padding:7px}.pd-compact-stats .pd-stat{padding:8px}.pd-head h2{font-size:1.25rem}}
 .pd-head{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;flex-wrap:wrap}
 .pd-head h2{margin:0}.pd-actions,.pd-jumps{display:flex;gap:8px;flex-wrap:wrap}
 .pd-muted{color:#786d7e;font-size:.9rem}.pd-stats,.pd-subjects{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;margin:15px 0}
 .pd-stat,.pd-subject-card{background:#fff;border:1px solid #eadfe7;border-radius:15px;padding:13px}
 .pd-stat b{display:block;font-size:1.18rem}.pd-subject-card{color:inherit;text-decoration:none;display:block}.pd-subject-card:hover{border-color:#d83f88;box-shadow:0 4px 14px #7e45651a}
 .pd-subject-card strong{display:block}.pd-subject-card span{font-size:.88rem;color:#786d7e}
 .pd-section{margin:18px 0;padding:16px;background:#fff;border:1px solid #eee1e8;border-radius:18px;scroll-margin-top:16px}
 .pd-section h3{margin:0 0 6px}.pd-controls{display:flex;align-items:end;gap:9px;flex-wrap:wrap;margin:16px 0}
 .pd-controls label{display:grid;gap:4px;font-size:.83rem;font-weight:700}.pd-controls input{max-width:190px;border:1px solid #d8dde2;border-radius:10px;padding:8px}
 .pd-row{margin:9px 0;padding:12px;border:1px solid #eee5ea;border-radius:12px;background:#fffdfd}
 .pd-row summary{cursor:pointer;font-weight:750}.pd-row p{margin:8px 0;white-space:pre-wrap}.pd-badge{display:inline-block;padding:3px 8px;background:#fff2c8;border-radius:999px;font-size:.78rem;margin-left:5px}
 .pd-toolbar{position:sticky;top:0;z-index:2;background:#fffbfe;padding:8px 0;border-bottom:1px solid #eee1e8}
 .pd-empty{color:#786d7e;font-style:italic}.pd-summary-table{width:100%;border-collapse:collapse}.pd-summary-table th,.pd-summary-table td{text-align:left;padding:9px 8px;border-bottom:1px solid #eee5ea;vertical-align:top}
 @media(max-width:600px){.pd-summary-table{font-size:.86rem}.pd-summary-table th,.pd-summary-table td{padding:7px 4px}}
 @media print{body{background:#fff!important}.parent-dashboard{box-shadow:none;border:0}.pd-toolbar,.pd-actions,.pd-jumps,.pd-controls button,#momContent,#syncTestPanel,#momGradeDashboard{display:none!important}.pd-section,.pd-row{break-inside:avoid;box-shadow:none}}
`;
document.head.append(style);
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;}
function dayOf(value){if(!value)return'';const s=String(value);if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const d=new Date(value);return Number.isFinite(d.getTime())?[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'):'';}
function prettyDay(iso){if(!iso)return'Undated';return new Date(iso+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function prettyTime(value){const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit'}):prettyDay(dayOf(value));}
function text(v){if(v==null)return'';if(typeof v==='string'||typeof v==='number'||typeof v==='boolean')return String(v);if(Array.isArray(v))return v.map(text).join(' • ');return Object.entries(v).map(([k,x])=>k+': '+text(x)).join(' • ');}
function score(record){for(const key of ['pct','score','percent','percentage']){const n=Number(record?.[key]);if(record?.[key]!=null&&Number.isFinite(n)&&n>=0&&n<=100)return n;}return null;}
function subjectFor(label,explicit){const s=String(explicit||label||'').toLowerCase();if(/government|social stud|history|geography|civics/.test(s))return'Social Studies';if(/science|watershed|experiment/.test(s))return'Science';if(/math|singapore|chapter\s*[1-9]|multiples|factors|addition|subtraction|fractions|division|place value/.test(s))return'Math';if(/tgatb|good and beautiful|language arts|writing|grammar|spelling/.test(s))return'Language Arts';if(/bju|reading|book|story|comprehension|literature/.test(s))return'BJU Reading';return'Other';}
function buildData(s){
 const records=[];
 const add=(r)=>{const date=dayOf(r.at||r.date||r.submittedAt);records.push({...r,date,details:r.details||[]});};
 const flow=s.subjectFlow||{},done=flow.done||{},api=window.CloudberryFlow||{},mathSteps=api.mathSteps||[],bjuSteps=api.bjuSteps||[];
 for(const sub of ['math','tg','bju'])for(const [step,when] of Object.entries(done[sub]||{})){
  const i=Number(step),name=sub==='math'?(mathSteps[i]?mathSteps[i][0]+' · '+mathSteps[i][1]:'Math step '+(i+1)):sub==='tg'?'The Good and the Beautiful · Lesson '+(13+i):bjuSteps[i]?.[0]||'BJU reading '+(i+1);
  add({at:when,subject:sub==='math'?'Math':sub==='tg'?'Language Arts':'BJU Reading',kind:'✅ Completed lesson',title:name,summary:'Completion date recorded in the study plan.'});
 }
 for(const [step,g] of Object.entries(flow.practiceGrades||{}))if(g?.at){add({at:g.at,subject:'Math',kind:'📐 Math practice grade',title:'Practice checkpoint '+(Number(step)+1),grade:score({pct:g.lastPercent}),summary:(g.correct??'—')+'/'+(g.questionCount??'—')+' correct · best '+(g.bestPercent??'—')+'% · '+(g.status||''),details:(g.answers||[]).map((a,i)=>['Answer '+(i+1),a])});}
 for(const a of s.chapterAssessments||[])if(a?.at){add({at:a.at,subject:'Math',kind:'🧮 Chapter check',title:a.chapter||'Singapore Math chapter check',grade:score(a),summary:(a.correct??'—')+'/'+(a.total??'—')+' correct',details:(a.answers||[]).map((q,i)=>['Question '+(i+1)+': '+(q.question||''),'Gabriella: '+(q.selected||'')+' · Expected: '+(q.correct||'')+' · '+(q.isCorrect?'Correct':'Review')])});}
 for(const [title,r] of Object.entries(s.bjuAnswers||{}))if(r?.submittedAt){add({at:r.submittedAt,subject:'BJU Reading',kind:'📚 BJU submitted answers',title,grade:score(r),summary:r.score==null&&r.pct==null?'Submitted · no score is stored for this response':(score(r)+'%'),details:(r.questions||[]).map((q,i)=>['Question '+(i+1)+': '+q,'Gabriella’s answer: '+(r.answers?.[i]||'(blank)')])});}
 for(const [title,d] of Object.entries(s.bjuDrafts||{}))if(d?.updatedAt&&!s.bjuAnswers?.[title]?.submittedAt){const answers=Object.entries(d.answers||{}).filter(([,v])=>String(v).trim());if(answers.length)add({at:d.updatedAt,subject:'BJU Reading',kind:'✏️ BJU draft · not submitted',title,summary:answers.length+' answer(s) saved in progress',details:answers.map(([i,a])=>['Question '+(Number(i)+1)+': '+(d.questions?.[Number(i)]||''),a])});}
 for(const r of s.readingLog||[])if(r?.date){add({date:r.date,subject:'BJU Reading',kind:'📕 Reading log',title:r.title||'Reading',summary:[r.type,r.author,r.chapters,r.status,r.assessment].filter(Boolean).join(' · ')||'Reading entry',details:[r.notes?['Notes',r.notes]:null].filter(Boolean)});}
 for(const r of s.libraryBooks||[])if(r?.date){add({date:r.date,subject:'BJU Reading',kind:'📗 Book log',title:r.title||'Book',summary:[r.author,r.source,r.notes].filter(Boolean).join(' · ')||'Book recorded'});}
 for(const r of s.readingGrades||[])if(r?.at){add({at:r.at,subject:subjectFor(r.title,r.subject||r.source),kind:'📖 Reading assessment',title:r.title||'Reading',grade:score(r),summary:r.score==null&&r.pct==null?'Completed · no score recorded':(score(r)+'% · '+(r.feedback||'')),details:Array.isArray(r.answers)?r.answers.map((a,i)=>['Question '+(i+1)+': '+(a.question||''),'Answer: '+(a.answer||a.selected||'')+' · '+(a.correct?'Correct':'Review')]):r.response?[['Gabriella’s response',r.response]]:[]});}
 for(const r of s.grades||[])if(r&&score(r)!==null){const subject=subjectFor(r.name,r.subject);add({at:r.at,subject,kind:'📝 Graded check',title:r.name||'Assessment',grade:score(r),summary:(r.correct??'—')+'/'+(r.total??'—')+' correct',details:(r.answers||[]).map((a,i)=>['Question '+(i+1)+': '+(a.question||''),'Gabriella: '+(a.selected||'')+' · Correct answer: '+(a.correct||'')+' · '+(a.isCorrect?'Correct':'Review')])});}
 for(const [date,history] of Object.entries(s.mathPracticeAttempts||{}))for(const x of history?.history||[])if(x?.at||x?.date){add({at:x.at||x.date,subject:'Math',kind:'✏️ Math practice attempt',title:x.lesson||'Math practice · Step '+(Number(date)+1),summary:(x.question||'')+(x.studentAnswer?' · Gabriella: '+x.studentAnswer:'')+(x.hintUsed?' · hint used':''),details:x.correctAnswer?[['Expected answer',x.correctAnswer]]:[]});}
 for(const x of s.sessions||[])if(x?.at){const subject=subjectFor(x.skill);add({at:x.at,subject,kind:'🧠 Skill practice',title:x.skill||'Practice',summary:[x.ok===true?'Correct':x.ok===false?'Needs review':'',x.hints?'Hint used':'Independent'].filter(Boolean).join(' · '),details:[x.question?['Question',x.question]:null,x.studentAnswer!=null?['Gabriella’s answer',x.studentAnswer]:null,x.expectedAnswer?['Expected answer',x.expectedAnswer]:null,x.feedback?['Feedback',x.feedback]:null].filter(Boolean)});}
 for(const [key,d] of Object.entries(s.mathDaily||{})){const date=dayOf(key.split(':')[0]),details=(d.answers||[]).map((a,i)=>['Answer '+(i+1),String(a||'')+(d.work?.[i]?' · work: '+d.work[i]:'')]);if(date&&details.some(([,a])=>a.trim()))add({date,subject:'Math',kind:'📝 Math lesson work',title:'Saved workbook work',summary:details.length+' saved response(s)',details});}
 for(const [step,w] of Object.entries(s.mathVideosWatched||{}))if(w?.at)add({at:w.at,subject:'Math',kind:'🎬 Math refresher watched',title:w.lesson||'Math video · Step '+(Number(step)+1),summary:'Video completion recorded.'});
 for(const [key,v] of Object.entries(flow.dailyMathSets||{})){const a=v.attempts?.slice(-1)[0];if(a&&a.total)add({at:a.at,subject:'Math',kind:'Daily skill grade',title:mathSteps[Number(key.split(':')[1])]?.join(' · ')||'Daily math',grade:Math.round(a.correct/a.total*100),summary:a.correct+'/'+a.total+' correct',details:(a.answers||[]).map(x=>[x.question,'Answer: '+x.studentAnswer+' · Expected: '+x.correctAnswer]).concat(a.scratch?[['Scratch work',a.scratch]]:[])});}
 const gratitude=s.gratitudeHistory||{},plain=s.gratitude||{};for(const date of new Set([...Object.keys(gratitude),...Object.keys(plain)])){const r=gratitude[date]||{},body=r.text||plain[date];if(body)add({date,subject:'Other',kind:'💗 Gratitude journal',title:'Gabriella’s gratitude',summary:body,details:r.prayer?[['Prayer she read',r.prayer]]:[]});}
 return records.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||new Date(b.at||b.date||0)-new Date(a.at||a.date||0));
}
const VIDEO_MAP={
 '1':[['Place value','https://www.youtube.com/watch?v=T5Qf0qSSJFI'],['Rounding','https://www.youtube.com/watch?v=fd-E18EqSVk']],
 '2':[['Multi-digit addition','https://www.mathantics.com/lesson/multi-digit-addition'],['Multi-digit subtraction','https://www.mathantics.com/lesson/multi-digit-subtraction']],
 '3':[['Greatest common factor','https://www.youtube.com/watch?v=CUEOL3_Wm3Y'],['Prime factorization','https://www.youtube.com/watch?v=XGbOiYhHY2c'],['Least common multiple','https://www.youtube.com/watch?v=Nu6AC6X3_E4']],
 '4':[['Multi-digit multiplication · Part 1','https://www.mathantics.com/lesson/multi-digit-multiplication-pt1'],['Multi-digit multiplication · Part 2','https://www.mathantics.com/lesson/multi-digit-multiplication-pt2']],
 '5':[['Basic division','https://www.mathantics.com/lesson/basic-division'],['Long division','https://www.mathantics.com/lesson/long-division']],
 '6':[['Comparing fractions','https://www.mathantics.com/lesson/comparing-fractions'],['Fractions on a number line','https://www.mathantics.com/lesson/fractions-on-the-number-line']],
 '7':[['Adding and subtracting fractions','https://www.mathantics.com/lesson/adding-and-subtracting-fractions']],
 '8':[['Data and graphs','https://www.mathantics.com/lesson/data-and-graphs']]
};
let rangeStart='',rangeEnd='',weekOffset=0,mode=new URLSearchParams(location.search).get('parent')==='work'?'work':'dashboard',subjectFilter='All subjects',page=0;
function detailRow(item,index){const row=el('details',undefined,'pd-row');const sum=el('summary');sum.append(document.createTextNode(prettyTime(item.at||item.date)+' · '+item.kind+' · '+item.title));if(item.grade!==null&&item.grade!==undefined)sum.append(el('span',item.grade+'%','pd-badge'));row.append(sum);if(item.summary)row.append(el('p',item.summary));for(const [label,value] of item.details||[]){row.append(el('p',label+': '+text(value)));}return row;}
function gradeStats(records,subject){const scores=records.filter(r=>r.subject===subject&&r.grade!==null&&r.grade!==undefined);if(!scores.length)return{count:0,average:null,last:null,best:null};const avg=Math.round(scores.reduce((n,r)=>n+r.grade,0)/scores.length);return{count:scores.length,average:avg,last:scores[0],best:Math.max(...scores.map(r=>r.grade))};}
function section(title,id,subtitle){const box=el('section',undefined,'pd-section');box.id=id;box.append(el('h3',title));if(subtitle)box.append(el('p',subtitle,'pd-muted'));return box;}
function addList(box,items,empty){if(!items.length){box.append(el('p',empty,'pd-empty'));return;}items.forEach((r,i)=>box.append(detailRow(r,i)));}
function render(){
 panel.replaceChildren();
 for(const child of parent.children){if(child!==panel)child.classList.toggle('pd-legacy-hidden',document.documentElement.dataset.cloudRole==='parent');}
 const h=el('div',undefined,'pd-head'),heading=el('div');heading.append(el('h2','Cloudberry Academy'));heading.append(el('p','Parent view · Gabriella','pd-muted'));h.append(heading);
 const actions=el('div',undefined,'pd-actions'),print=el('button','🖨️ Print / save PDF','soft');print.type='button';print.onclick=()=>window.print();actions.append(print);h.append(actions);panel.append(h);
 if(document.documentElement.dataset.cloudRole!=='parent'){panel.append(el('p','Sign in with the parent Google account to view Gabriella’s synced records.','notice'));return;}
 if(document.documentElement.dataset.parentDataReady!=='yes'){panel.append(el('p','Connecting to Gabriella’s cloud schoolwork…','notice'));return;}
 const state=window.cloudberryStateApi?.exportState?.()||{},all=buildData(state),records=all.filter(r=>(!rangeStart||r.date>=rangeStart)&&(!rangeEnd||r.date<=rangeEnd));
 const tabs=el('div',undefined,'pd-switch');tabs.setAttribute('role','tablist');for(const [key,label] of [['dashboard','Dashboard'],['work','Schoolwork']]){const b=el('button',label);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(mode===key));b.onclick=()=>{mode=key;page=0;const u=new URL(location.href);u.searchParams.set('parent',key);history.replaceState(null,'',u);render();window.scrollTo({top:0,behavior:'instant'});};tabs.append(b)}panel.append(tabs);
 if(mode==='dashboard'){
 
 const week=el('section',undefined,'pd-weekcard');week.append(el('h3','Weekly overview'));
 const now=new Date(), monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7)+7*weekOffset);
 const days=Array.from({length:5},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return dayOf(d);});
 const nav=el('div',undefined,'pd-actions');for(const [label,delta] of [['← Previous week',-1],['Next week →',1]]){const b=el('button',label,'soft');b.type='button';b.onclick=()=>{weekOffset+=delta;render()};nav.append(b)}week.append(el('p',prettyDay(days[0])+' – '+prettyDay(days[4]),'pd-muted'),nav);
 const flow=state.subjectFlow||{}, daily=flow.dailyMathSets||{}, routine=state.dailyPlanRoutine||{};
 const inferredMath=window.CloudberryFlow?.mathEvidence?.(state)||{};
 const mathDone={...inferredMath,...(flow.done?.math||{})};
 const done=(sub,d)=>Object.values(sub==='math'?mathDone:flow.done?.[sub]||{}).includes(d);
 const attended=d=>!!state.loginDays?.[d]||['math','tg','bju'].some(sub=>done(sub,d))||Object.values(routine[d]||{}).some(v=>v===true)||Object.values(state.taskDates?.[d]||{}).some(v=>v===true)||Object.values(state.dailyPlanChecks?.[d]||{}).some(v=>v===true)||all.some(x=>x.date===d);
 const mathScore=d=>{const a=Object.entries(daily).filter(([k,v])=>k.startsWith(d+':')&&v.attempts?.length).flatMap(([k,v])=>v.attempts.slice(-1));if(a.length)return Math.round(a.reduce((n,x)=>n+x.correct,0)/a.reduce((n,x)=>n+x.total,0)*100);const answers=new Map();for(const [idx,v] of Object.entries(state.mathPracticeAttempts||{}))for(const x of v.history||[])if((x.date||dayOf(x.at))===d&&x.question&&typeof x.correct==='boolean')answers.set(idx+':'+x.question,x.correct);return answers.size?Math.round([...answers.values()].filter(Boolean).length/answers.size*100):null;};
 const gradeColor=n=>n>=90?'#d5f0d9':n>=80?'#dceaff':n>=70?'#fff0b8':n>=60?'#ffdbb5':'#ffd7d7';
 const letter=n=>n>=90?'A':n>=80?'B':n>=70?'C':n>=60?'D':'E';
 const scored=(sub,d)=>{const a=all.filter(x=>x.date===d&&x.subject===sub&&Number.isFinite(x.grade));return a.length?a[0].grade:null};
 const rows=[
 ['Attendance',attended],
 ['Math',d=>done('math',d),mathScore],
 ['TGATB',d=>done('tg',d),d=>scored('Language Arts',d)],
 ['BJU reading',d=>done('bju',d)],
 ['BJU questions',d=>all.some(x=>x.date===d&&x.kind==='📚 BJU submitted answers'),d=>scored('BJU Reading',d)],
 ['Science',d=>!!routine[d]?.science||all.some(x=>x.date===d&&x.subject==='Science'&&x.grade!=null),d=>scored('Science',d)],
 ['History',d=>!!routine[d]?.enrichment||all.some(x=>x.date===d&&x.subject==='Social Studies'&&x.grade!=null),d=>scored('Social Studies',d)],
 ['Independent reading',d=>(state.readingLog||[]).some(x=>x.date===d&&x.source==='Independent reading')],
 ['Gratitude',d=>!!(state.gratitudeHistory?.[d]?.text||state.gratitude?.[d])],
 ['Prayer',d=>!!routine[d]?.prayer]
 ];
 const login=days.filter(attended).length;const ms=days.map(mathScore).filter(n=>n!==null);const completed=days.filter(d=>done('math',d)&&done('tg',d)).length;const cards=el('div',undefined,'pd-compact-stats');for(const [v,label] of [[login+'/5','Days attended'],[ms.length?Math.round(ms.reduce((a,b)=>a+b,0)/ms.length)+'%':'—','Math average'],[completed+'/5','Core days done']]){const c=el('div',undefined,'pd-stat');c.append(el('b',v),el('span',label,'pd-muted'));cards.append(c)}week.append(cards);
 const wrap=el('div');const wt=el('table',undefined,'pd-week-table');const wh=el('tr');['Activity','Mon','Tue','Wed','Thu','Fri'].forEach(x=>wh.append(el('th',x)));wt.append(wh);
 const bjuNoQuestions=d=>{if(d>dayOf(new Date())||d==='2026-12-03')return false;const idx=Object.keys(flow.done?.bju||{}).find(k=>flow.done.bju[k]===d);const story=idx!==undefined?window.CloudberryFlow?.bjuSteps?.[Number(idx)]?.[0]:d===dayOf(new Date())?window.CloudberryFlow?.item?.('bju',d)?.story:null;if(!story)return false;const saved=state.bjuAnswers?.[story]||state.bjuDrafts?.[story]||state.bjuMultipleChoice?.[story];if(saved?.questions?.length)return false;return !['Thanks a Million','The Beginning of the Armadillos'].includes(story);};
 for(const [label,check,grade] of rows){const tr=el('tr');tr.append(el('th',label));for(const d of days){const n=grade?grade(d):null,c=el('td');c.style.cssText='text-align:center;border-radius:7px;color:#253446;background:'+(n!==null?gradeColor(n):check(d)?'#d5f0d9':'#eef0f4');c.append(el('strong',check(d)?'✓':n!==null?'•':label==='BJU questions'&&bjuNoQuestions(d)?'N/A':'—'));if(n!==null)c.append(el('div',n+'%'));tr.append(c)}wt.append(tr)}wrap.append(wt);week.append(wrap);
 const legend=el('div',undefined,'pd-actions');for(const n of [95,85,75,65,55]){const c=el('span',letter(n),'pd-badge');c.style.cssText='background:'+gradeColor(n)+';color:#253446;padding:5px 10px;border-radius:8px';legend.append(c)}week.append(legend,el('p','✓ Completed or recorded · N/A no questions assigned · — no evidence yet. No score is not a zero. External lessons are only recorded when checked or a score is saved.','pd-muted'));panel.append(week);const foot=el('p','Open Schoolwork to see answers, grades, and reading history. Attendance uses recorded sign-ins or saved school activity.','pd-muted');panel.append(foot);return;}
 const controls=el('div',undefined,'pd-controls');const startLabel=el('label','From date'),start=el('input');start.type='date';start.value=rangeStart;start.onchange=()=>{rangeStart=start.value;render();};startLabel.append(start);const endLabel=el('label','Through date'),end=el('input');end.type='date';end.value=rangeEnd;end.onchange=()=>{rangeEnd=end.value;render();};endLabel.append(end);controls.append(startLabel,endLabel);const reset=el('button','All dates','soft');reset.type='button';reset.onclick=()=>{rangeStart='';rangeEnd='';render();};controls.append(reset);panel.append(controls);
 
 const bar=el('div',undefined,'pd-controls');const label=el('label','Subject');const select=el('select');const options=['All subjects','Math','Language Arts','BJU Reading','Science','Social Studies','Other'];for(const name of options){const o=el('option',name);o.value=name;select.append(o)}select.value=subjectFilter;select.onchange=()=>{subjectFilter=select.value;page=0;render()};label.append(select);bar.append(label);panel.append(bar);
 const filtered=records.filter(r=>subjectFilter==='All subjects'||r.subject===subjectFilter);const size=12;page=Math.max(0,Math.min(page,Math.ceil(filtered.length/size)-1));const list=section('Saved schoolwork','pd-records',filtered.length+' records · tap an entry to see answers and work');addList(list,filtered.slice(page*size,(page+1)*size),'No saved records match this selection.');panel.append(list);
 const pager=el('div',undefined,'pd-actions');for(const [name,delta,disabled] of [['← Previous',-1,page===0],['Next →',1,(page+1)*size>=filtered.length]]){const b=el('button',name,'soft');b.disabled=disabled;b.onclick=()=>{page+=delta;render()};pager.append(b)}pager.append(el('span','Page '+(page+1)+' of '+Math.max(1,Math.ceil(filtered.length/size)),'pd-muted'));panel.append(pager);
 const archive=el('details',undefined,'pd-section');archive.append(el('summary','Advanced records & original parent tools'));const old=el('div');archive.append(old);archive.addEventListener('toggle',()=>{for(const child of parent.children){if(child!==panel)child.classList.toggle('pd-legacy-hidden',!archive.open)}});panel.append(archive);
 panel.append(el('p','Saved student records remain in the existing account. Ungraded work is not counted as zero.','pd-muted'));
}
window.addEventListener('cloudberry:remote-update',render);window.addEventListener('cloudberry:parent-connected',render);window.addEventListener('cloudberry:save',render);document.querySelector('.tab[data-view="mom"]')?.addEventListener('click',render);render();
})();
