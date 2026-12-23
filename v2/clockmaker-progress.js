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
const schoolDate=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const assigned=()=>{const lesson=window.cloudberryTgLessonForDate?.(schoolDate()),chapters=assignmentForLesson(lesson);return {lesson,chapters};};
function fraction(record){if(record?.completedAt)return 1;const p=record?.position,listen=p&&p.parts>0?(p.clip+(p.duration>0?p.seconds/p.duration:0))/p.parts:0;return Math.max(0,Math.min(1,Math.max(record?.readFraction||0,listen||0)));}
function location(n,f){return Math.round(100*(words.slice(0,n-1).reduce((a,b)=>a+b,0)+words[n-1]*f)/totalWords);}
const readingPages={1:116,2:120,3:124,4:129,5:133,6:137,7:142,8:150,9:152,10:158,11:162,12:170,13:175,14:182,15:189,16:193,17:196,18:196,19:202,20:209,21:209,22:213};
const make=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const fmt=t=>t?new Date(t).toLocaleString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}):'';
const entries=()=>state().clockmakerChapters||{}, get=n=>entries()[n]||{};
const progress=make('section',null,{id:'clockmakerProgress',class:'section card'}), parentPanel=make('section',null,{id:'clockmakerMomProgress',class:'section card'}), form=make('section',null,{id:'clockmakerCourseQuestions',class:'section card'});
view.prepend(progress);view.append(form);const journal=document.getElementById("parentActivityJournal");if(journal?.after)journal.after(parentPanel);else mom.prepend(parentPanel);
let selected=Number(sel.value),lastPositionSave=0,lastReadSave=0,restored=false,restoring=false,lastOpen=0;const draft={};
function update(n,patch){if(!can()||!Number.isInteger(n)||n<1||n>22)return false;const s=JSON.parse(JSON.stringify(state())),at=new Date().toISOString();s.clockmakerChapters={...(s.clockmakerChapters||{}),[n]:{...(s.clockmakerChapters?.[n]||{}),...patch,updatedAt:at}};api().importState(s);window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:JSON.parse(JSON.stringify(s))}));return true;}
function latest(){return Object.entries(entries()).filter(([,a])=>a.startedAt||a.completedAt||a.audioReachedEnd).sort((a,b)=>String(b[1].updatedAt||'').localeCompare(String(a[1].updatedAt||'')))[0];}
function summary(panel,asParent){panel.replaceChildren(make('h3','The Clockmaker’s Son · Reading progress'));if(asParent&&(!isParent()||!loaded())){panel.append(make('p','Waiting for verified student cloud records…'));return;}if(!can()&&!asParent&&!isParent()){panel.append(make('p','Sign in to view or track reading.'));return;}
 const all=entries(),count=Object.values(all).filter(a=>a.completedAt).length,last=latest(),assignment=assigned(),n=asParent?Number(last?.[0]||assignment.chapters[0]||1):Number(sel.value),rec=all[n]||{},fr=fraction(rec);
 const loc=make('div',null,{id:asParent?'clockmakerParentBookPlace':'clockmakerStudentBookPlace'}),locText=make('p',null,{class:'book-place-text'}),locBar=make('progress',null,{max:'100',value:String(location(n,fr)),'aria-label':'Estimated position through book'});locBar.style.width='100%';
 locText.textContent=(last||!asParent?'Book position: Chapter '+n+' · about '+location(n,fr)+'% through the book':'Assigned location: Chapter '+n+' · actual reading position not yet recorded');if(asParent&&!last)locBar.hidden=true;loc.append(locText,locBar,make('small','Position is estimated from chapter lengths and saved reading/listening progress. This is separate from chapters confirmed complete.'));
 panel.append(loc);
 if(assignment.chapters.length){const title='TGATB Lesson '+assignment.lesson+' · Assigned '+(assignment.chapters.length>1?'chapters ':'chapter ')+assignment.chapters.join(' & ');panel.append(make('strong',title));const earlier=Array.from({length:assignment.chapters[0]-1},(_,i)=>i+1).filter(x=>!all[x]?.completedAt);if(earlier.length)panel.append(make('p','Earlier chapters without confirmed completion: '+earlier.join(', ')+'. Confirm past reading or catch up before moving on; no past completion dates are assumed.'));
 if(!asParent){const next=assignment.chapters.find(x=>!all[x]?.completedAt)||assignment.chapters.at(-1),go=make('button','Open assigned chapter '+next,{type:'button'});go.onclick=()=>{sel.value=String(next);sel.dispatchEvent(new Event('change'));};panel.append(go);}}
 else if(assignment.lesson===32||assignment.lesson===42)panel.append(make('p','TGATB Lesson '+assignment.lesson+' · Book discussion; no new chapter assigned.'));
 const bar=make('progress',null,{max:'22',value:String(count),'aria-label':'Chapters completed'});bar.style.width='100%';
 panel.append(make('strong',count+' of 22 chapters completed'),bar,make('p',last?'Latest activity: Chapter '+last[0]+' · '+fmt(last[1].updatedAt):'No chapter activity has been synced yet. Previously read chapters are not assumed complete.'));
 if(last&&last[1].position&& !last[1].completedAt)panel.append(make('p','Latest audiobook position: Part '+(last[1].position.clip+1)+' of '+last[1].position.parts+' · '+Math.floor(last[1].position.seconds/60)+'m '+Math.floor(last[1].position.seconds%60)+'s'));
 const list=make('div');list.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:6px';
 for(let n=1;n<=22;n++){const a=all[n]||{},b=make(asParent?'div':'button',null,asParent?{}:{type:'button'});b.style.cssText='border:1px solid #c4bfcb;padding:9px;border-radius:9px;text-align:left;background:'+(a.completedAt?'#dcf5df':a.startedAt?'#fff3d2':'#f4f2f6')+';color:#30273b';b.append(make('strong',(a.completedAt?'✓ ':a.startedAt?'◐ ':'○ ')+'Chapter '+n),make('div',a.completedAt?fmt(a.completedAt):a.audioReachedEnd?'Audio ended; confirm reading':a.startedAt?'In progress':'Not recorded'));if(questionMap[n])b.append(make('small',a.questionsSubmittedAt?' · Questions submitted':' · Course questions'+(a.completedAt?' due':'')));if(!asParent){b.onclick=()=>{sel.value=String(n);sel.dispatchEvent(new Event('change'));};b.setAttribute('aria-label','Open chapter '+n);b.dataset.goto='clockmaker';}list.append(b);}
 panel.append(list);
 if(asParent){for(const [n,a] of Object.entries(all).filter(([,a])=>a.completedAt).sort((x,y)=>String(y[1].completedAt).localeCompare(String(x[1].completedAt)))){const p=make('p','✓ Chapter '+n+' completed '+fmt(a.completedAt));panel.append(p);}
 for(const [n,a] of Object.entries(all).filter(([,a])=>a.questionsSubmittedAt)){const d=make('details');d.append(make('summary','Chapter '+n+' questions · submitted '+fmt(a.questionsSubmittedAt)+' · Needs parent review'));(questionMap[n]?.qs||[]).forEach(([q],i)=>d.append(make('p',q+' — '+(a.answers?.[i]||'No response'))));panel.append(d);}}
}
function renderQuestions(){const n=Number(sel.value),a=get(n),q=questionMap[n],editable=can();form.replaceChildren(make('h3','Chapter '+n+' · Reading check'));
 const b=make('button',a.completedAt?'✓ Reading completed':'I finished reading Chapter '+n,{type:'button'});b.disabled=!editable||!!a.completedAt;b.onclick=()=>{if(!can()||get(n).completedAt)return;const at=new Date().toISOString();if(update(n,{startedAt:get(n).startedAt||at,completedAt:at,completionMethod:'student-confirmed'})){window.dispatchEvent(new CustomEvent('cloudberry:celebrate',{detail:{message:'Chapter '+n+' finished! Great reading!'}}));render();}};
 form.append(make('p',a.completedAt?'Finished '+fmt(a.completedAt):a.audioReachedEnd?'The narration reached the end. Confirm when you have finished reading.':'Mark the chapter finished only after you read or follow the whole chapter.'),b);
 if(!q){form.append(make('p','No chapter-specific comprehension questions found in the TGATB Unit 2 course book. Reading only (PDF p. '+readingPages[n]+').'));return;}
 form.append(make('p','TGATB Level 5 · Unit 2 · printed page '+q.printed+' (PDF page '+q.page+'). Parent checks answers; no automatic grade.'));
 if(a.questionsSubmittedAt){form.append(make('p','Questions submitted '+fmt(a.questionsSubmittedAt)+' · Awaiting Mom’s review.'));}
 const fields=[],values=draft[n]||(draft[n]=[...(a.answers||[])]);
 for(const [i,[prompt,choices]] of q.qs.entries()){const field=make('fieldset');field.append(make('legend',(i+1)+'. '+prompt));let control;if(choices){control=make('select',null,{'aria-label':'Question '+(i+1)});control.append(make('option','Choose an answer',{value:''}));choices.forEach(c=>control.append(make('option',c,{value:c})));}else control=make('textarea',null,{rows:'3','aria-label':'Question '+(i+1),placeholder:'Write your answer here'});control.value=values[i]||'';control.disabled=!editable||!!a.questionsSubmittedAt;control.oninput=()=>{values[i]=control.value;};field.append(control);fields.push(control);form.append(field);}
 const submit=make('button','Submit TGATB questions for Mom',{type:'button'});submit.disabled=!editable||!!a.questionsSubmittedAt||!a.completedAt;const feedback=make('p',a.completedAt?'':'Finish the reading before submitting answers.',{role:'status'});submit.onclick=()=>{if(!can()||!get(n).completedAt||get(n).questionsSubmittedAt)return;const answers=fields.map(x=>x.value.trim());if(answers.some(x=>!x)){feedback.textContent='Please answer each course-book question.';return;}update(n,{answers,questionsSubmittedAt:new Date().toISOString()});render();};form.append(submit,feedback);
}
function render(){summary(progress,false);summary(parentPanel,true);renderQuestions();}
function restore(){if(!can()){restored=false;return;}if(restored)return;restored=true;const last=latest(),assignment=assigned();const n=Number(last?.[0]||assignment.chapters[0]||1);if(n!==Number(sel.value)){restoring=true;try{sel.value=String(n);sel.dispatchEvent(new Event('change'));}finally{restoring=false;}}}
window.CloudberryClockmaker={
 assignmentForLesson,
 completed(n){return !!get(n).completedAt;},
 openAssigned(n){if(n){sel.value=String(n);sel.dispatchEvent(new Event('change'));}},
 opened(n){if(!can()||restoring)return;const a=get(n);if(!a.startedAt||lastOpen!==n){lastOpen=n;update(n,{startedAt:a.startedAt||new Date().toISOString()});}},
 audioFinished(n){if(can()&&!get(n).audioReachedEnd)update(n,{startedAt:get(n).startedAt||new Date().toISOString(),audioReachedEnd:true});},
 readingPosition(n,ratio){if(!can()||restoring||!Number.isFinite(ratio)||ratio<=0)return;ratio=Math.min(1,Math.max(0,ratio));const book=document.getElementById('clockmakerStudentBookPlace');if(book){const p=book.querySelector('.book-place-text'),bar=book.querySelector('progress');if(p)p.textContent='Book position: Chapter '+n+' · about '+location(n,ratio)+'% through the book';if(bar)bar.value=location(n,ratio);}if(Date.now()-lastReadSave<10000&&ratio<.99)return;const a=get(n);if(Math.abs((a.readFraction||0)-ratio)<.015)return;lastReadSave=Date.now();update(n,{startedAt:a.startedAt||new Date().toISOString(),readFraction:ratio});},
 position(n,clip,parts,seconds,duration){if(!can()||!Number.isFinite(seconds)||!Number.isFinite(duration)||seconds<1||Date.now()-lastPositionSave<30000)return;lastPositionSave=Date.now();update(n,{startedAt:get(n).startedAt||new Date().toISOString(),position:{clip,parts,seconds,duration}});}
};
sel.addEventListener('change',()=>{selected=Number(sel.value);summary(progress,false);renderQuestions();});
const textReader=document.getElementById('clockmakerReadingText');if(textReader)textReader.addEventListener('scroll',()=>{const extent=textReader.scrollHeight-textReader.clientHeight;if(extent>0&&textReader.scrollTop>0)window.CloudberryClockmaker.readingPosition(Number(sel.value),textReader.scrollTop/extent);},{passive:true});
window.addEventListener('cloudberry:remote-update',()=>{render();restore();});window.addEventListener('cloudberry:math-ready',()=>{render();restore();});
new MutationObserver(()=>{render();restore();}).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-math-data-ready','data-parent-data-ready']});
render();restore();window.dispatchEvent(new Event('cloudberry:remote-update'));
})();
