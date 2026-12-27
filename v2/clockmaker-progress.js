/* Clockmaker's Son: explicit chapter completion, actual TGATB comprehension references,
   student-only saves and read-only parent reports. Source: TGATB Level 5 Course Book 4.0 Part 1. */
(function(){
'use strict';
const root=document.documentElement,sel=document.getElementById('clockmakerChapter'),view=document.getElementById('clockmaker'),mom=document.getElementById('mom');if(!sel||!view||!mom)return;
const api=()=>window.cloudberryStateApi, state=()=>api()?.exportState()||{}, can=()=>root.dataset.cloudRole==='student'&&root.dataset.mathDataReady==='yes', isParent=()=>root.dataset.cloudRole==='parent', loaded=()=>root.dataset.parentDataReady==='yes';
/* Course-book exact prompts, with PDF/printed page references. Answer options from the course book
   are read in the family's own copy; no made-up exercises or auto-grading. */
const questionMap={
 2:{page:120,printed:105,qs:[['What is one thing Fritz did NOT do to try to find his way home?',['Ask the two girls in the forest for help','Follow a human-made pathway','Follow the river','Pray for help']],['Fritz wishes he had a better friendship with his brother Peter.',['True','False']]]},
 4:{page:129,printed:114,qs:[['Why does it bother Fritz to be called the clockmaker’s son? Start with “It bothers Fritz” to answer with a complete sentence.']]},
 5:{page:133,printed:118,qs:[['What is surprising about the Winkler family’s response when Fritz informs them there’s no time to lose and the hay needs to be saved?',['Frau Winkler helps the Vogel family without hesitation.','Roman grabs a hay rake and works despite having a broken shoulder.','The family does not help save the hay and instead starts back home.','Herr Winkler helps but asks Frau Winkler and Roman to stay in the wagon.']],['Which word could describe the mood on the farm when Fritz returns?',['happy','tense','furious','celebratory']]]},
 6:{page:137,printed:122,qs:[['How could you describe Fritz’s mood at the beginning of Chapter 6?',['sad and depressed','happy and content','angry and resentful']],['Why did Fritz climb the tree?',['to save his sister Elsie','to pick some fruit','to see over the hill','to show how high he could climb']]]},
 7:{page:142,printed:127,qs:[['What gift did Herr Engel give to Fritz?',['a soft blanket','money','his Bible']],['What did Fritz need to do before he could move forward on his new path toward God’s love and comfort?',['find a job','forgive his sister Elsie','have surgery on his feet']]]},
 8:{page:150,printed:135,qs:[['Write down 2 new things Fritz learns about his family members in this chapter. Why do you think he is noticing these things now and not before?']]},
 10:{page:158,printed:143,qs:[['Fill in the blanks with the correct first name of each Vogel family member. Use the six clues/diagram on printed page 143.'],['Jakob is impatient with Fritz as he is learning to walk.',['True','False']],['What happened the first time Fritz tried to walk with crutches? How did that make Fritz feel? Finish the sentence, and then add another sentence.']]},
 11:{page:162,printed:147,qs:[['What happens when Peter tries to carry Fritz to school?']]},
 12:{page:170,printed:155,qs:[['Why doesn’t Fritz say “thank you” to the person who bought him the beautiful chestnut-brown horse?',['He wants to write a thank-you note instead.','He is afraid the horse was supposed to be for someone else.','He doesn’t know who bought the horse for him.','He is so overwhelmed with gratitude that he can’t speak.']],['If Fritz wins the poetry contest, he wants to buy a new Bible.',['True','False']]]},
 14:{page:182,printed:167,qs:[['How did Fritz respond when Günter scattered Fritz’s poems?',['Fritz shouted at Günter.','Fritz forgave Günter for hurting him.','Fritz told the teacher Günter lost the poems.']]]},
 16:{page:196,printed:181,qs:[['How does Fritz keep a positive mindset no matter what is happening in his life?']]},
 22:{page:213,printed:198,qs:[['How has Fritz’s perspective on his life and purpose changed since the beginning of his story?']]}
};
// Word counts from the existing 22 chapter texts: estimated position, not proof of reading.
const words=[1845,2066,2042,2056,1827,1618,1835,1601,2118,1751,2303,1585,1209,1078,2076,926,1033,1147,1714,1198,1515,1364],totalWords=words.reduce((a,b)=>a+b,0);
const lessonChapters={21:[1],22:[2],23:[3],24:[4],25:[5],26:[6],27:[7],28:[8],29:[9],30:[10],31:[11],32:[],33:[12],34:[13],35:[14],36:[15],37:[16],38:[17,18],39:[19],40:[20,21],41:[22],42:[]};
const assignmentForLesson=n=>lessonChapters[n]||[];
const schoolDate=(t=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
const assigned=()=>{const lesson=window.cloudberryTgLessonForDate?.(schoolDate()),chapters=assignmentForLesson(lesson);return {lesson,chapters};};
function fraction(record){if(record?.completedAt)return 1;const p=record?.position,listen=p&&p.parts>0?(p.clip+(p.duration>0?p.seconds/p.duration:0))/p.parts:0;return Math.max(0,Math.min(1,Math.max(record?.readFraction||0,listen||0)));}
function location(n,f){return Math.round(100*(words.slice(0,n-1).reduce((a,b)=>a+b,0)+words[n-1]*f)/totalWords);}
const readingPages={1:116,2:120,3:124,4:129,5:133,6:137,7:142,8:150,9:152,10:158,11:162,12:170,13:175,14:182,15:189,16:193,17:196,18:196,19:202,20:209,21:209,22:213};
const make=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const fmt=t=>t?new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):'';
const entries=()=>state().clockmakerChapters||{}, get=n=>entries()[n]||{};
const progress=make('section',null,{id:'clockmakerProgress',class:'section card'}), parentPanel=make('section',null,{id:'clockmakerMomProgress',class:'section card'}), form=make('section',null,{id:'clockmakerCourseQuestions',class:'section card'});
view.prepend(progress);view.append(form);const journal=document.getElementById("parentActivityJournal");if(journal?.after)journal.after(parentPanel);else mom.prepend(parentPanel);
let selected=Number(sel.value),lastPositionSave=0,lastReadSave=0,restored=false,restoring=false,lastOpen=0,allowNavigation=false;const draft={};
const hasRead=a=>!!(a?.readAt||a?.readReportedAt||a?.completedAt);
const hasAnswers=(n,a)=>!questionMap[n]||!!(a?.questionsSubmittedAt&&questionMap[n].qs.every((_,i)=>typeof a.answers?.[i]==='string'&&a.answers[i].trim()));
const complete=(n,a)=>hasRead(a)&&hasAnswers(n,a);
const readLabel=a=>a.readAt?'Read '+fmt(a.readAt):a.readOn?'Read on '+a.readOn+' (reported '+fmt(a.readReportedAt)+')':a.readReportedAt?'Previously read · reported '+fmt(a.readReportedAt)+' · reading date unknown':a.completedAt?'Previously confirmed read '+fmt(a.completedAt):'Not recorded';
const completeLabel=(n,a)=>questionMap[n]?fmt(a.questionsSubmittedAt):fmt(a.readAt||a.completedAt||a.readReportedAt);
const nextUnread=all=>Array.from({length:22},(_,i)=>i+1).find(n=>!hasRead(all[n]));
const pending=all=>Array.from({length:22},(_,i)=>i+1).filter(n=>hasRead(all[n])&&!complete(n,all[n]));
function updateMany(patches){if(!can())return false;const s=JSON.parse(JSON.stringify(state())),at=new Date().toISOString();s.clockmakerChapters={...(s.clockmakerChapters||{})};for(const [key,patch] of Object.entries(patches)){const n=Number(key);if(!Number.isInteger(n)||n<1||n>22)return false;s.clockmakerChapters[n]={...(s.clockmakerChapters[n]||{}),...patch,updatedAt:at};}api().importState(s);window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:JSON.parse(JSON.stringify(s))}));return true;}
function update(n,patch){return updateMany({[n]:patch});}
function latest(){return Object.entries(entries()).filter(([,a])=>a.startedAt||hasRead(a)||a.audioReachedEnd).sort((a,b)=>String(b[1].updatedAt||'').localeCompare(String(a[1].updatedAt||'')))[0];}
function readChapter(n){const a=get(n);if(hasRead(a))return true;const at=new Date().toISOString();return update(n,{startedAt:a.startedAt||at,readAt:at,readMethod:'student-confirmed',...(!questionMap[n]?{completedAt:at,completionMethod:'student-confirmed'}:{})});}
function navigate(n,{silent=false}={}){if(!Number.isInteger(n)||n<1||n>22)return;allowNavigation=true;const oldRestoring=restoring;restoring=silent;try{sel.value=String(n);sel.dispatchEvent(new Event('change'));}finally{allowNavigation=false;restoring=oldRestoring;}}
function requestOpen(n){if(!Number.isInteger(n)||n<1||n>22)return;if(!can()){navigate(n,{silent:true});return;}
 const all=entries(),block=Array.from({length:n-1},(_,i)=>i+1).find(k=>!complete(k,all[k]||{}));if(block){if(hasRead(all[block]))showReflection(block,n);else{navigate(block);showReadingGate(block,n);}return;}navigate(n);
}
const dialog=make('dialog',null,{id:'clockmakerReflection','aria-labelledby':'clockmakerReflectionTitle'});dialog.style.cssText='width:min(94vw,590px);max-width:590px;max-height:88vh;overflow:auto;border:2px solid #e6c4d9;border-radius:20px;padding:22px;color:#432c4d;background:#fffaf8;box-shadow:0 20px 65px #34203b55';document.body.append(dialog);
const modalStyle=make('style','dialog#clockmakerReflection::backdrop{background:#2c193c88}#clockmakerReflection fieldset{border:1px solid #e8d0df;border-radius:10px;padding:10px;margin:12px 0}#clockmakerReflection select,#clockmakerReflection textarea{width:100%;padding:10px;border:1px solid #cbb4c5;border-radius:9px;background:white;color:#432c4d}');document.head.append(modalStyle);
let returnFocus=null;
function openModal(){const player=document.getElementById('clockmakerAudio');if(player&&!player.paused)player.pause();if(!dialog.open){returnFocus=document.activeElement;if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');}}
function closeModal(){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');returnFocus?.focus?.();}
function showReadingGate(n,target){if(!can())return;dialog.replaceChildren(make('h2','Chapter '+n+' comes first',{id:'clockmakerReflectionTitle'}),make('p','Finish reading this chapter before moving to Chapter '+target+'. If you already read it, confirm that here.'));
 const back=make('button','Keep reading',{type:'button',class:'soft'}),finish=make('button','I have read Chapter '+n,{type:'button',class:'primary'});back.onclick=closeModal;finish.onclick=()=>{if(!readChapter(n))return;closeModal();render();if(questionMap[n])showReflection(n,target);else requestOpen(target);};dialog.append(back,finish);openModal();}
function showReflection(n,target=n+1){if(!can())return;const q=questionMap[n],a=get(n);if(!q||complete(n,a)){if(target<=22)requestOpen(target);return;}
 dialog.replaceChildren(make('h2','Chapter '+n+' · Pause & reflect',{id:'clockmakerReflectionTitle'}),make('p','Great work! Answer the course-book questions before starting the next chapter.'),make('p','TGATB Level 5 · Unit 2 · printed page '+q.printed+' (PDF page '+q.page+'). Mom will review your answers. No automatic grade.'));
 const values=draft[n]||(draft[n]=[...(a.answers||[])]),fields=[];
 if(!hasRead(a)){const confirm=make('label');const checked=make('input',null,{type:'checkbox'});confirm.append(checked,document.createTextNode(' I finished reading or listening to the whole chapter.'));dialog.append(confirm);checked.onchange=()=>{if(checked.checked){readChapter(n);render();checked.disabled=true;}};}
 for(const [i,[prompt,choices]] of q.qs.entries()){const field=make('fieldset');field.append(make('legend',(i+1)+'. '+prompt));let control;if(choices){control=make('select',null,{'aria-label':'Question '+(i+1)});control.append(make('option','Choose an answer',{value:''}));choices.forEach(c=>control.append(make('option',c,{value:c})));}else control=make('textarea',null,{rows:'3','aria-label':'Question '+(i+1),placeholder:'Write your answer here'});control.value=values[i]||'';control.oninput=()=>{values[i]=control.value;};field.append(control);fields.push(control);dialog.append(field);}
 const feedback=make('p','',{role:'status','aria-live':'polite'}),submit=make('button','Submit answers and continue',{type:'button',class:'primary'}),later=make('button','Finish later',{type:'button',class:'soft'});
 later.onclick=()=>{closeModal();render();};submit.onclick=()=>{if(!can())return;if(!hasRead(get(n))){feedback.textContent='Confirm that you finished reading first.';return;}const answers=fields.map(f=>f.value.trim());if(answers.some(x=>!x)){feedback.textContent='Please answer every question before continuing.';return;}const at=new Date().toISOString();if(!update(n,{answers,questionsSubmittedAt:at,completedAt:at,completionMethod:'reading-and-reflection'}))return;delete draft[n];closeModal();render();window.dispatchEvent(new CustomEvent('cloudberry:celebrate',{detail:{message:'Chapter '+n+' complete! Great reading and reflection!'}}));if(target<=22&&target!==n)requestOpen(target);};
 dialog.append(feedback,submit,later);openModal();
}
function reportPriorRead(){if(!can())return;const choose=make('select',null,{'aria-label':'Last chapter you have actually read'});choose.append(make('option','Choose a chapter',{value:''}));for(let i=1;i<=22;i++)choose.append(make('option','Chapter '+i,{value:String(i)}));const date=make('input',null,{type:'date',max:schoolDate(),'aria-label':'Date read, only if known and same day for all chapters'}),message=make('p','',{role:'status'}),save=make('button','Record reading history',{type:'button',class:'primary'}),cancel=make('button','Cancel',{type:'button',class:'soft'});
 dialog.replaceChildren(make('h2','Record earlier reading',{id:'clockmakerReflectionTitle'}),make('p','Choose the last chapter you finished. This records each chapter up to and including that number as read, not as having answered its questions.'),choose,make('p','If you know all these chapters were read on the same date, enter it. Otherwise leave the date blank; the report date is recorded separately.'),date,message,save,cancel);
 cancel.onclick=closeModal;save.onclick=()=>{const last=Number(choose.value);if(!last||last>22)return;const patches={},at=new Date().toISOString();for(let n=1;n<=last;n++){if(hasRead(get(n)))continue;patches[n]={readReportedAt:at,readMethod:'student-reported-prior-reading',...(date.value?{readOn:date.value}:{}),...(!questionMap[n]?{completedAt:at,completionMethod:'prior-reading-reported'}:{})};}if(!Object.keys(patches).length){message.textContent='Those chapters already have reading records.';return;}if(!updateMany(patches))return;closeModal();render();};openModal();
}
function summary(panel,asParent){
 panel.replaceChildren(make('h3','The Clockmaker’s Son · Reading progress'));if(asParent&&(!isParent()||!loaded())){panel.append(make('p','Waiting for verified student cloud records…'));return;}if(!can()&&!asParent&&!isParent()){panel.append(make('p','Sign in to view or track reading.'));return;}
 const all=entries(),readCount=Object.values(all).filter(hasRead).length,count=Object.keys(all).filter(n=>complete(Number(n),all[n])).length,last=latest(),due=pending(all),unread=nextUnread(all),assignment=assigned(),n=asParent?(unread||22):Number(sel.value),rec=all[n]||{},fr=hasRead(rec)?1:fraction(rec);
 const loc=make('div',null,{id:asParent?'clockmakerParentBookPlace':'clockmakerStudentBookPlace'}),locText=make('p',null,{class:'book-place-text'}),locBar=make('progress',null,{max:'100',value:String(location(n,fr)),'aria-label':'Estimated position through book'});locBar.style.width='100%';locText.textContent=asParent?(unread?'Next unread chapter: '+unread:'All chapters reported read'):'Book position: Chapter '+n+' · about '+location(n,fr)+'% through the book';loc.append(locText,locBar);panel.append(loc);
 panel.append(make('strong',readCount+' of 22 chapters read · '+count+' of 22 chapters complete'),make('p',due.length?'Reading recorded; reflection questions due: Chapter '+due.join(', '):'No reflection questions pending for recorded reading.'));
 if(assignment.chapters.length)panel.append(make('p','TGATB Lesson '+assignment.lesson+' · Assigned chapter'+(assignment.chapters.length>1?'s ':' ')+assignment.chapters.join(' & ')));
 if(!asParent&&can()){const report=make('button','Record earlier chapters read',{type:'button',class:'soft'}),go=make('button',due.length?'Answer Chapter '+due[0]+' reflection':unread?'Continue with Chapter '+unread:'Review final chapter',{type:'button',class:'primary'});report.onclick=reportPriorRead;go.onclick=()=>{if(due.length)showReflection(due[0],unread||22);else requestOpen(unread||22);};panel.append(go,report);}
 if(last)panel.append(make('p','Latest recorded activity: Chapter '+last[0]+' · '+fmt(last[1].updatedAt)));
 const list=make('div');list.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:6px';
 for(let n=1;n<=22;n++){const a=all[n]||{},done=complete(n,a),read=hasRead(a),b=make(asParent?'div':'button',null,asParent?{}:{type:'button'});b.style.cssText='border:1px solid #c4bfcb;padding:9px;border-radius:9px;text-align:left;background:'+(done?'#dcf5df':read?'#fff3d2':a.startedAt?'#e8eefb':'#f4f2f6')+';color:#30273b';b.append(make('strong',(done?'✓ ':read?'◐ ':'○ ')+'Chapter '+n),make('div',done?'Complete · '+completeLabel(n,a):read?'Read · questions due':a.audioReachedEnd?'Audio ended; confirm reading':a.startedAt?'In progress':'Not recorded'));if(read)b.append(make('small',readLabel(a)));if(!asParent){b.onclick=()=>requestOpen(n);b.setAttribute('aria-label','Open chapter '+n);}list.append(b);}
 panel.append(list);
 if(asParent){for(const [n,a] of Object.entries(all).filter(([,a])=>a.questionsSubmittedAt)){const d=make('details');d.append(make('summary','Chapter '+n+' questions · submitted '+fmt(a.questionsSubmittedAt)+' · Needs parent review'));(questionMap[n]?.qs||[]).forEach(([q],i)=>d.append(make('p',q+' — '+(a.answers?.[i]||'No response'))));panel.append(d);}}
}
function renderQuestions(){const n=Number(sel.value),a=get(n),read=hasRead(a),done=complete(n,a);form.replaceChildren(make('h3','Chapter '+n+' · Reading check'));
 const b=make('button',done?'✓ Chapter complete':read?'Answer reflection questions':'I finished reading Chapter '+n,{type:'button',class:'primary'});b.disabled=!can()||done;b.onclick=()=>{if(!can())return;if(!readChapter(n))return;render();if(questionMap[n])showReflection(n);else window.dispatchEvent(new CustomEvent('cloudberry:celebrate',{detail:{message:'Chapter '+n+' complete!'}}));};
 form.append(make('p',done?'Reading and assigned questions complete. '+readLabel(a):read?readLabel(a)+' · Course questions still need to be answered.':a.audioReachedEnd?'Narration ended. Confirm that you finished reading or listening.':'Confirm only after reading or listening to the whole chapter.'),b);
 if(!questionMap[n])form.append(make('p','No chapter-specific questions found in the provided TGATB course book (PDF p. '+readingPages[n]+'). Reading confirmation completes this chapter.'));
 if(done&&n<22){const next=make('button','Next chapter',{type:'button',class:'soft'});next.disabled=!can();next.onclick=()=>requestOpen(n+1);form.append(next);}
}
function render(){summary(progress,false);summary(parentPanel,true);renderQuestions();}
function restore(){if(!can()){restored=false;return;}if(restored)return;restored=true;const all=entries(),last=latest(),unread=nextUnread(all),n=Number(last&&!hasRead(last[1])?last[0]:unread||22);if(n!==Number(sel.value))navigate(n,{silent:true});}
window.CloudberryClockmaker={
 assignmentForLesson,
 planForDate(date,s,lesson){
  if(date<'2026-12-28'||date>'2026-12-31')return assignmentForLesson(lesson);
  const asOf={};const before=t=>t&&schoolDate(new Date(t))<date;
  for(const [n,a] of Object.entries(s?.clockmakerChapters||{})){const copy={...a};for(const k of ['readAt','readReportedAt','completedAt','questionsSubmittedAt'])if(!before(copy[k]))delete copy[k];asOf[n]=copy;}
  const n=pending(asOf)[0]||nextUnread(asOf);return n?[n]:[];
 },
 completed(n){return complete(Number(n),get(n));},
 read(n){return hasRead(get(n));},
 openAssigned(n){if(n)requestOpen(Number(n));},
 opened(n){if(!can()||restoring)return;const a=get(n);if(!a.startedAt&&!hasRead(a)||lastOpen!==n&&!hasRead(a)){lastOpen=n;update(n,{startedAt:a.startedAt||new Date().toISOString()});}},
 audioFinished(n){if(!can())return;if(!get(n).audioReachedEnd)update(n,{startedAt:get(n).startedAt||new Date().toISOString(),audioReachedEnd:true});render();if(questionMap[n]&&!complete(n,get(n)))showReflection(n);else if(!hasRead(get(n)))showReadingGate(n,Math.min(n+1,22));},
 readingPosition(n,ratio){if(!can()||restoring||!Number.isFinite(ratio)||ratio<=0)return;ratio=Math.min(1,Math.max(0,ratio));const book=document.getElementById('clockmakerStudentBookPlace');if(book){const p=book.querySelector('.book-place-text'),bar=book.querySelector('progress');if(p)p.textContent='Book position: Chapter '+n+' · about '+location(n,ratio)+'% through the book';if(bar)bar.value=location(n,ratio);}if(Date.now()-lastReadSave<10000&&ratio<.99)return;const a=get(n);if(Math.abs((a.readFraction||0)-ratio)<.015)return;lastReadSave=Date.now();update(n,{startedAt:a.startedAt||new Date().toISOString(),readFraction:ratio});},
 position(n,clip,parts,seconds,duration){if(!can()||!Number.isFinite(seconds)||!Number.isFinite(duration)||seconds<1||Date.now()-lastPositionSave<30000)return;lastPositionSave=Date.now();update(n,{startedAt:get(n).startedAt||new Date().toISOString(),position:{clip,parts,seconds,duration}});}
};
document.addEventListener('change',e=>{if(e.target!==sel||allowNavigation||!can())return;const next=Number(sel.value);sel.value=String(selected);e.stopImmediatePropagation();requestOpen(next);},true);
sel.addEventListener('change',()=>{selected=Number(sel.value);summary(progress,false);renderQuestions();});
const textReader=document.getElementById('clockmakerReadingText');if(textReader)textReader.addEventListener('scroll',()=>{const extent=textReader.scrollHeight-textReader.clientHeight;if(extent>0&&textReader.scrollTop>0)window.CloudberryClockmaker.readingPosition(Number(sel.value),textReader.scrollTop/extent);},{passive:true});
window.addEventListener('cloudberry:remote-update',()=>{render();restore();});window.addEventListener('cloudberry:math-ready',()=>{render();restore();});
new MutationObserver(()=>{render();restore();}).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-math-data-ready','data-parent-data-ready']});
render();restore();window.dispatchEvent(new Event('cloudberry:remote-update'));
})();
