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
 .parent-dashboard{border:2px solid #c7d8e8;background:linear-gradient(160deg,#f8fbff,#fff9fc);margin-bottom:18px}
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
let rangeStart='',rangeEnd='',weekOffset=0;
function detailRow(item,index){const row=el('details',undefined,'pd-row');const sum=el('summary');sum.append(document.createTextNode(prettyTime(item.at||item.date)+' · '+item.kind+' · '+item.title));if(item.grade!==null&&item.grade!==undefined)sum.append(el('span',item.grade+'%','pd-badge'));row.append(sum);if(item.summary)row.append(el('p',item.summary));for(const [label,value] of item.details||[]){row.append(el('p',label+': '+text(value)));}return row;}
function gradeStats(records,subject){const scores=records.filter(r=>r.subject===subject&&r.grade!==null&&r.grade!==undefined);if(!scores.length)return{count:0,average:null,last:null,best:null};const avg=Math.round(scores.reduce((n,r)=>n+r.grade,0)/scores.length);return{count:scores.length,average:avg,last:scores[0],best:Math.max(...scores.map(r=>r.grade))};}
function section(title,id,subtitle){const box=el('section',undefined,'pd-section');box.id=id;box.append(el('h3',title));if(subtitle)box.append(el('p',subtitle,'pd-muted'));return box;}
function addList(box,items,empty){if(!items.length){box.append(el('p',empty,'pd-empty'));return;}items.forEach((r,i)=>box.append(detailRow(r,i)));}
function render(){
 panel.replaceChildren();
 const h=el('div',undefined,'pd-head'),heading=el('div');heading.append(el('h2','📊 Gabriella’s Learning Dashboard'));heading.append(el('p','Dated schoolwork, saved scores, and reading records from the student account.','pd-muted'));h.append(heading);
 const actions=el('div',undefined,'pd-actions'),print=el('button','🖨️ Print / save PDF','soft');print.type='button';print.onclick=()=>window.print();actions.append(print);h.append(actions);panel.append(h);
 if(document.documentElement.dataset.cloudRole!=='parent'){panel.append(el('p','Sign in with the parent Google account to view Gabriella’s synced records.','notice'));return;}
 if(document.documentElement.dataset.parentDataReady!=='yes'){panel.append(el('p','Connecting to Gabriella’s cloud schoolwork…','notice'));return;}
 const state=window.cloudberryStateApi?.exportState?.()||{},all=buildData(state),records=all.filter(r=>(!rangeStart||r.date>=rangeStart)&&(!rangeEnd||r.date<=rangeEnd));
 
 const week=el('section',undefined,'pd-section');week.append(el('h3','🗓️ Weekly school dashboard'));
 const now=new Date(), monday=new Date(now);monday.setDate(now.getDate()-((now.getDay()+6)%7)+7*weekOffset);
 const days=Array.from({length:5},(_,i)=>{const d=new Date(monday);d.setDate(d.getDate()+i);return dayOf(d);});
 const nav=el('div',undefined,'pd-actions');for(const [label,delta] of [['← Previous week',-1],['Next week →',1]]){const b=el('button',label,'soft');b.type='button';b.onclick=()=>{weekOffset+=delta;render()};nav.append(b)}week.append(el('p',prettyDay(days[0])+' – '+prettyDay(days[4]),'pd-muted'),nav);
 const flow=state.subjectFlow||{}, daily=flow.dailyMathSets||{}, routine=state.dailyPlanRoutine||{};
 const done=(sub,d)=>Object.values(flow.done?.[sub]||{}).includes(d);
 const mathScore=d=>{const a=Object.entries(daily).filter(([k,v])=>k.startsWith(d+':')&&v.attempts?.length).flatMap(([k,v])=>v.attempts.slice(-1));return a.length?Math.round(a.reduce((n,x)=>n+x.correct,0)/a.reduce((n,x)=>n+x.total,0)*100):null};
 const gradeColor=n=>n>=90?'#d5f0d9':n>=80?'#dceaff':n>=70?'#fff0b8':n>=60?'#ffdbb5':'#ffd7d7';
 const letter=n=>n>=90?'A':n>=80?'B':n>=70?'C':n>=60?'D':'E';
 const scored=(sub,d)=>{const a=all.filter(x=>x.date===d&&x.subject===sub&&Number.isFinite(x.grade));return a.length?a[0].grade:null};
 const rows=[
 ['Signed in',d=>!!state.loginDays?.[d]],
 ['Math',d=>done('math',d),mathScore],
 ['The Good and the Beautiful',d=>done('tg',d),d=>scored('Language Arts',d)],
 ['BJU reading',d=>done('bju',d)],
 ['BJU questions submitted',d=>all.some(x=>x.date===d&&x.kind==='📚 BJU submitted answers'),d=>scored('BJU Reading',d)],
 ['Science',d=>!!routine[d]?.science||all.some(x=>x.date===d&&x.subject==='Science'&&x.grade!=null),d=>scored('Science',d)],
 ['History / Social Studies',d=>!!routine[d]?.enrichment||all.some(x=>x.date===d&&x.subject==='Social Studies'&&x.grade!=null),d=>scored('Social Studies',d)],
 ['Independent reading',d=>(state.readingLog||[]).some(x=>x.date===d&&x.source==='Independent reading')],
 ['Gratitude',d=>!!(state.gratitudeHistory?.[d]?.text||state.gratitude?.[d])],
 ['Prayer',d=>!!routine[d]?.prayer]
 ];
 const login=days.filter(d=>state.loginDays?.[d]).length;week.append(el('p',login+' of 5 weekdays with a recorded student sign-in. Older sign-ins may not be recorded.','pd-muted'));
 const wrap=el('div');wrap.style.overflowX='auto';const wt=el('table',undefined,'pd-summary-table');wt.style.minWidth='620px';const wh=el('tr');['Activity','Mon','Tue','Wed','Thu','Fri'].forEach(x=>wh.append(el('th',x)));wt.append(wh);
 for(const [label,check,grade] of rows){const tr=el('tr');tr.append(el('th',label));for(const d of days){const n=grade?grade(d):null,c=el('td');c.style.cssText='text-align:center;border-radius:8px;padding:8px;color:#253446;background:'+(n!==null?gradeColor(n):check(d)?'#d5f0d9':'#eef0f4');c.append(el('strong',check(d)?'✓':n!==null?'Work saved':'—'));if(n!==null)c.append(el('div',letter(n)+' · '+n+'%'));tr.append(c)}wt.append(tr)}wrap.append(wt);week.append(wrap);
 const legend=el('div',undefined,'pd-actions');for(const n of [95,85,75,65,55]){const c=el('span',letter(n),'pd-badge');c.style.cssText='background:'+gradeColor(n)+';color:#253446;padding:5px 10px;border-radius:8px';legend.append(c)}week.append(legend,el('p','✓ Completed or recorded · — no evidence yet. No score is not a zero. External lessons are only recorded when checked or a score is saved.','pd-muted'));panel.append(week);
 const controls=el('div',undefined,'pd-controls');const startLabel=el('label','From date'),start=el('input');start.type='date';start.value=rangeStart;start.onchange=()=>{rangeStart=start.value;render();};startLabel.append(start);const endLabel=el('label','Through date'),end=el('input');end.type='date';end.value=rangeEnd;end.onchange=()=>{rangeEnd=end.value;render();};endLabel.append(end);controls.append(startLabel,endLabel);const reset=el('button','All dates','soft');reset.type='button';reset.onclick=()=>{rangeStart='';rangeEnd='';render();};controls.append(reset);panel.append(controls);
 const completed=records.filter(r=>r.kind==='✅ Completed lesson').length,graded=records.filter(r=>r.grade!==null&&r.grade!==undefined).length,logCount=records.filter(r=>r.kind==='📕 Reading log'||r.kind==='📗 Book log').length,submissions=records.filter(r=>r.kind==='📚 BJU submitted answers').length;
 const stats=el('div',undefined,'pd-stats');[[records.length,'dated records'],[completed,'completed lessons'],[graded,'scored checks'],[logCount,'reading-log entries'],[submissions,'BJU submissions']].forEach(([n,label])=>{const c=el('div',undefined,'pd-stat');c.append(el('b',n),el('span',label,'pd-muted'));stats.append(c);});panel.append(stats);
 const subjects=['Math','BJU Reading','Language Arts','Science','Social Studies','Other'];const jumps=el('div',undefined,'pd-jumps pd-toolbar');jumps.append(el('strong','Jump to subject:'));subjects.forEach((name,i)=>{const b=el('a',name,'soft');b.href='#pd-'+i;jumps.append(b);});panel.append(jumps);
 const grid=el('div',undefined,'pd-subjects');subjects.forEach((name,i)=>{const subRecords=records.filter(r=>r.subject===name),st=gradeStats(records,name),link=el('a',undefined,'pd-subject-card');link.href='#pd-'+i;link.append(el('strong',name));link.append(el('span',st.count?st.average+'% cumulative average · '+st.count+' scored check(s)':subRecords.length?subRecords.length+' dated record(s) · no cumulative score recorded':'No dated records in this range'));if(st.last)link.append(el('span','Latest score '+st.last.grade+'% · '+prettyDay(st.last.date)));grid.append(link);});panel.append(grid);
 const summary=section('📈 Cumulative subject grades','pd-cumulative','Average is calculated from every saved scored check in the selected date range, including retakes. Ungraded submissions are not counted as zero.');
 const table=document.createElement('table');table.className='pd-summary-table';const thead=document.createElement('thead'),tr=document.createElement('tr');['Subject','Recorded scores','Average','Latest dated score'].forEach(x=>tr.append(el('th',x)));thead.append(tr);table.append(thead);const tbody=document.createElement('tbody');subjects.forEach(name=>{const st=gradeStats(records,name),row=document.createElement('tr');row.append(el('td',name),el('td',st.count?st.count+' scored check(s)':'No score recorded'),el('td',st.count?st.average+'%':'—'),el('td',st.last?st.last.grade+'% · '+prettyTime(st.last.at||st.last.date):'—'));tbody.append(row);});table.append(tbody);summary.append(table);panel.append(summary);
 const reading=section('📚 Reading log & BJU answers','pd-1','Each entry opens to show the saved response, question, date, and any score stored by the app.');
 const logRecords=records.filter(r=>r.kind==='📕 Reading log'||r.kind==='📗 Book log');reading.append(el('h4','Reading log'));addList(reading,logRecords,'No reading-log entries in this date range.');
 reading.append(el('h4','BJU Reading submissions'));const bju=records.filter(r=>r.kind==='📚 BJU submitted answers'||r.kind==='✏️ BJU draft · not submitted'||(r.subject==='BJU Reading'&&r.kind==='📖 Reading assessment'));addList(reading,bju,'No BJU answers recorded in this date range. A BJU response without a saved score is labeled “no score recorded.”');panel.append(reading);
 const math=section('🔢 Math work & chapter checks','pd-0','Every saved chapter-check submission appears separately, with the date, score, and question-by-question answers.');const mathItems=records.filter(r=>r.subject==='Math');addList(math,mathItems,'No math work is recorded in this date range.');
 const ch1=(state.chapterAssessments||[]).filter(a=>/chapter\s*1\s*:/i.test(a.chapter||'')).slice().sort((a,b)=>new Date(a.at)-new Date(b.at));if(ch1.length){const span=ch1.length>1?Math.round((new Date(ch1[ch1.length-1].at)-new Date(ch1[0].at))/60000)+' minutes apart':'one saved attempt';const note=el('p','Chapter 1 attempt check: '+ch1.length+' saved submissions · '+ch1.map(a=>a.pct+'%').join(' → ')+' · '+span+' · dates '+prettyTime(ch1[0].at)+(ch1.length>1?' to '+prettyTime(ch1[ch1.length-1].at):'')+'. These are separate saved attempts; the record cannot show whether each was an intentional retry or a rapid repeat tap.','notice');math.prepend(note);}
 const refresh=el('details',undefined,'pd-row'),sum=el('summary','Need a quick refresher? Chapter video links');refresh.append(sum);const selectedChapter=Number(document.querySelector('#chapterCheckSelect')?.value||'0')+1;const videos=VIDEO_MAP[String(selectedChapter)]||[];if(videos.length){videos.forEach(([label,url])=>{const a=el('a','▶ '+label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';const wrap=el('p');wrap.append(a);refresh.append(wrap);});}else refresh.append(el('p','No chapter-matched refresher links are available yet.'));math.append(refresh);panel.append(math);
 for(const [i,name] of [['2','Language Arts'],['3','Science'],['4','Social Studies'],['5','Other']]){const box=section('📘 '+name,'pd-'+i,'Dated completed lessons and scored work only; planned work is not counted as completed.');addList(box,records.filter(r=>r.subject===name&&r.kind!=='💗 Gratitude journal'),'No dated work recorded in this date range.');panel.append(box);}
 const journal=section('💗 Gratitude journal','pd-gratitude','Saved entries remain separate from graded schoolwork.');addList(journal,records.filter(r=>r.kind==='💗 Gratitude journal'),'No saved gratitude entries in this date range.');panel.append(journal);
 const scienceStory=el('details',undefined,'pd-row');scienceStory.append(el('summary','🌳 Science fair story · Forests as Living Watersheds'));[
 'A forest is more than a collection of trees. It is an interconnected watershed in which precipitation, soil, vegetation, microorganisms, and streams influence one another. When rain lands on leaves, some evaporates before it reaches the ground. Other water moves slowly into the soil through pathways created by roots and burrowing animals. Scientists call this process infiltration.',
 'In urban and suburban developments, roofs and paved roads create impervious surfaces. These surfaces reduce infiltration and accelerate surface runoff. During a strong storm, runoff may reach a stream faster than it would in a wooded watershed, potentially increasing peak streamflow, erosion, and downstream flooding.',
 'However, removing trees does not automatically cause every flood. Storm intensity, soil saturation, topography, drainage infrastructure, and development design all matter. Researchers compare watersheds carefully to avoid confusing correlation with causation.',
 'Charles County faces difficult land-use choices. Builders may need space for new housing, while residents want safe roads, clean streams, and wildlife habitat. Rain gardens, permeable pavement, tree preservation, and stormwater ponds can each help, but no single solution eliminates every risk.',
 'Consider the evidence: What information would you need to decide whether a new neighborhood is changing flood risk? Explain how you would separate the effects of tree removal from rainfall intensity.'
 ].forEach(t=>scienceStory.append(el('p',t)));
 const key=el('details',undefined,'pd-row');key.append(el('summary','Parent answer key · 5-question science reading check'));[
 '1. B — Some rain evaporates from leaves; some moves into the soil.',
 '2. B — Roofs and paved roads reduce infiltration and speed runoff.',
 '3. C — Rainfall, soil saturation, topography, drainage, and development design also affect flooding.',
 '4. A — Housing needs are weighed alongside safe roads, clean streams, and wildlife habitat.',
 '5. C — Compare watershed/streamflow evidence while accounting for rainfall and other possible causes.'
 ].forEach(t=>key.append(el('p',t)));const story=section('🌱 Science fair reference','pd-story','Parent reference copy of the science fair story and its answer key.');story.append(scienceStory,key);panel.append(story);
 panel.append(el('p','Only records saved in Gabriella’s study account can be shown here. “No score recorded” means the app did not save a grade for that response; it does not mean zero.','pd-muted'));
}
window.addEventListener('cloudberry:remote-update',render);window.addEventListener('cloudberry:parent-connected',render);window.addEventListener('cloudberry:save',render);document.querySelector('.tab[data-view="mom"]')?.addEventListener('click',render);render();
})();
