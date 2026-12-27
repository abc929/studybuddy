/* Supplemental curriculum. All student records use the existing authenticated state and save bus. */
(function(){
'use strict';
const {lessons,bank}=window.CloudberryCurriculumContent;
const root=document.documentElement, api=()=>window.cloudberryStateApi, state=()=>api()?.exportState()||{}, ready=()=>root.dataset.cloudRole==='student'&&root.dataset.mathDataReady==='yes', parent=()=>root.dataset.cloudRole==='parent';
const day=(t=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(t);
const entries=(s=state())=>Object.values(s.curriculumAttempts||{});
const attempts=(id,s=state())=>entries(s).filter(a=>a.lessonId===id).sort((a,b)=>b.at.localeCompare(a.at));
const done=a=>a&&(a.subject==='Writing'||a.correct===a.total);
const complete=(id,s)=>attempts(id,s).some(done);
function planForDate(date,s){if(date==='2026-12-23')return ['SCI-B-1','SS-B-1'].map(id=>lessons.find(l=>l.id===id)).filter(Boolean);if(date>='2026-12-28'&&date<='2026-12-31'){const byId=id=>lessons.find(l=>l.id===id),nextScience=()=>lessons.filter(l=>l.subject==='Science'&&!l.id.startsWith('HOL-')).find(l=>!attempts(l.id,s).some(a=>done(a)&&a.day<date));if(date==='2026-12-28')return [nextScience()].filter(Boolean);if(date==='2026-12-29')return ['HOL-SS-1','HOL-BIBLE'].map(byId);if(date==='2026-12-30'){const science=day()<date&&nextScience()?.id==='SCI-B-1'?byId('SCI-B-2'):nextScience();return [science,byId('HOL-FAIR')].filter(Boolean);}return ['HOL-SS-2','HOL-GOALS'].map(byId);}if(date<'2027-01-04')return [];const weekday=new Date(date+'T12:00:00').getDay();if(!weekday||weekday===6)return [];const subjects=weekday===5?['Science','Writing']:weekday%2?['Science']:['Social Studies'];
return subjects.map(subject=>lessons.filter(l=>l.subject===subject&&!l.id.startsWith('HOL-')).find(l=>!attempts(l.id,s).some(a=>done(a)&&a.day<date))).filter(Boolean);}
function completedOn(id,date,s){return attempts(id,s).some(a=>a.day<=date&&done(a));}
const make=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
const selected={},panels={},answers={},drafts={};let timer;
const parentBox=make('section',null,{class:'section card',id:'curriculumParent'});
function save(s){api().importState(s);window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:JSON.parse(JSON.stringify(s))}));}
function link(url,label){return make('a',label,{href:url,target:'_blank',rel:'noopener noreferrer'});}
function current(subject){return lessons.find(l=>l.id===selected[subject])||planForDate(day(),state()).find(l=>l.subject===subject)||lessons.find(l=>l.subject===subject&&!complete(l.id,state()))||lessons.find(l=>l.subject===subject);}
function remaining(a){return a&&!done(a)?Math.max(0,300000-(Date.now()-Date.parse(a.at))):0;}
function render(subject){const panel=panels[subject];if(!panel)return;const l=current(subject);selected[subject]=l.id;
 const prev=attempts(l.id),last=prev[0],passed=prev.some(done),qs=bank[l.id]||[],can=ready(),isWriting=subject==='Writing';
 const heading=make('h3',subject==='Writing'?'Writing & enrichment':'Grade 5 '+subject+' curriculum');
 const sel=make('select',null,{id:'curriculum'+({'Science':'Science','Social Studies':'Social','Writing':'Writing'}[subject]),'aria-label':subject+' lesson'});
 for(const item of lessons.filter(x=>x.subject===subject)){const o=make('option',(complete(item.id,state())?'✓ ':'')+item.title,{value:item.id});sel.append(o);}sel.value=l.id;
 sel.onchange=()=>{selected[subject]=sel.value;render(subject);};
 const info=make('p',l.unit+(subject==='Social Studies'&&!l.id.startsWith('HOL-')?' · Canadian history and civics (compare with U.S. studies)':''));
 const source=make('p','Original worksheet: '+l.file+' · PDF page '+l.page+(l.endPage&&l.endPage!==l.page?'–'+l.endPage:'')+(isWriting?' · article p. '+l.article+' · rubric p. '+l.key:''));
 const f=make('input',null,{type:'file',accept:'application/pdf','aria-label':'Choose original worksheet PDF',class:'curriculumPdfChoice'});
 const open=make('a','Open selected PDF at worksheet page',{target:'_blank',rel:'noopener noreferrer'});open.hidden=true;let blob;
 f.onchange=()=>{if(blob)URL.revokeObjectURL(blob);const file=f.files[0];if(!file){open.hidden=true;return;}blob=URL.createObjectURL(file);open.href=blob+'#page='+l.page;open.hidden=false;};
 const pdfLabel=make('p','Choose the original PDF from your downloads; it stays on this device.');pdfLabel.append(document.createElement('br'),f,document.createElement('br'),open);
 const text=make('p',isWriting?'Your assignment: '+l.task:l.intro||'Complete the publisher worksheet, then try these original practice questions.');
 const status=make('p',passed?(isWriting?'Submitted · awaiting parent review':'✓ Practice mastered') : last?'Last score: '+last.pct+'%':'Not yet submitted',{class:'notice',role:'status'});
 const feedback=make('div');if(last&&!isWriting){feedback.append(make('p','Last attempt: '+last.correct+' of '+last.total+' correct.'));for(const [i,q] of qs.entries())if(last.answers?.[i]!==q.answers[0])feedback.append(make('p',q.question+' — review: '+q.answers[0]+'.'));const alt=lessons.find(x=>x.unit===l.unit&&x.id!==l.id);if(!passed&&alt)feedback.append(link(alt.video,'Watch a related lesson: '+alt.title));}
 const controls=make('div');const puzzle=l.puzzle?window.CloudberryHolidayWeek?.puzzle(l.puzzle):null;if(puzzle)controls.append(puzzle);let button;
 if(isWriting){const response=make('textarea',null,{rows:'6',placeholder:'Type your writing or describe the paper assignment you completed','aria-label':'Writing response'});response.value=drafts[l.id]??last?.response??'';response.oninput=()=>{drafts[l.id]=response.value;};response.disabled=!can||passed;controls.append(response);
 button=make('button','Submit writing for Mom',{type:'button'});button.onclick=()=>{if(!ready()||complete(l.id,state())||!response.value.trim())return; const puzzleWork=puzzle?.cloudberryResult?.();if(puzzle&&!puzzleWork?.complete){status.textContent='Complete the puzzle before submitting your writing.';return;}S({response:response.value.trim(),...(puzzleWork?{puzzleWork}:{})});};
 }else{const picked=answers[l.id]||(answers[l.id]={});qs.forEach((q,i)=>{const field=make('fieldset');field.append(make('legend',q.question));const shift=(i+prev.length)%q.answers.length;for(let j=0;j<q.answers.length;j++){const v=q.answers[(j+shift)%q.answers.length],lab=make('label'),input=make('input',null,{type:'radio',name:l.id+'-'+i,value:v});input.checked=picked[i]===v;input.disabled=!can||passed||remaining(last)>0;input.onchange=()=>{picked[i]=v;};lab.append(input,document.createTextNode(' '+v));lab.style.display='block';field.append(lab);}controls.append(field);});
 button=make('button','Submit practice',{type:'button'});button.onclick=()=>{if(!ready()||complete(l.id,state())||remaining(attempts(l.id)[0])||qs.some((q,i)=>!picked[i])){if(ready()&&!complete(l.id,state())&&!remaining(attempts(l.id)[0]))status.textContent='Answer each question before submitting.';return;}const vals=qs.map((q,i)=>picked[i]),correct=qs.filter((q,i)=>vals[i]===q.answers[0]).length;delete answers[l.id];S({answers:vals,correct,total:qs.length,pct:Math.round(correct*100/qs.length)});};}
 function S(extra){const s=JSON.parse(JSON.stringify(state())),at=new Date().toISOString(),id='curriculum-'+l.id+'-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random());const a={id,lessonId:l.id,title:l.title,subject:l.subject,at,day:day(),...extra};s.curriculumAttempts={...(s.curriculumAttempts||{}),[id]:a};if(!isWriting){s.grades=[{id,name:l.title,subject,at,pct:a.pct,correct:a.correct,total:a.total,answers:a.answers},...(s.grades||[])];}save(s);if(done(a))window.dispatchEvent(new CustomEvent('cloudberry:celebrate',{detail:{message:'Wonderful work! '+(isWriting?'Writing submitted.':'Practice mastered!')}}));render(subject);}
 button.disabled=!can||passed||remaining(last)>0;const cooldown=make('p',remaining(last)>0?'Retake available in '+Math.ceil(remaining(last)/1000)+' seconds':'');cooldown.dataset.curriculumCooldown=l.id;
 controls.append(button,cooldown);
 panel.replaceChildren(heading,sel,info);if(l.video)panel.append(link(l.video,l.id==='HOL-SS-2'?'Read: Find elected officials':'▶ Watch lesson video'));if(l.file)panel.append(source,pdfLabel);panel.append(text,status,feedback,controls);
 if(!can&&!parent())panel.append(make('p','Sign in as student and wait for cloud data before submitting.'));if(parent())panel.append(make('p','Parent preview · student submissions only.'));
 if(last&&can)panel.append(make('p','Saved to this device; check the app cloud sync status for server confirmation.'));
}
function renderParent(){const s=state(),loaded=parent()&&root.dataset.parentDataReady==='yes';parentBox.replaceChildren(make('h3','Grade 5 curriculum progress'));
 if(!parent()){parentBox.append(make('p','Parent account required.'));return;}if(!loaded){parentBox.append(make('p','Waiting for verified cloud records…'));return;}
 for(const subject of ['Science','Social Studies','Writing']){const subset=lessons.filter(l=>l.subject===subject),num=subset.filter(l=>complete(l.id,s)).length;parentBox.append(make('p',subject+': '+num+' / '+subset.length+' '+(subject==='Writing'?'submitted':'mastered')));}
 for(const a of entries(s).sort((a,b)=>b.at.localeCompare(a.at))){const d=make('details');d.append(make('summary',a.title+' · '+a.day+' · '+(a.subject==='Writing'?'Awaiting parent review':a.pct+'%')));if(a.response){d.append(make('p',a.response));if(a.puzzleWork)d.append(make('p','Puzzle work: '+a.puzzleWork.correct+' of '+a.puzzleWork.total+' letters matched · '+JSON.stringify(a.puzzleWork)));}else for(const [i,q] of (bank[a.lessonId]||[]).entries())d.append(make('p',q.question+' — '+(a.answers?.[i]||'No answer')+' · correct: '+q.answers[0]));parentBox.append(d);}
}
// When a supplemental lesson is assigned, suppress the legacy Miacademy prompt for that subject only.
const assignmentStyle=make('style',`html[data-curriculum-science-today="yes"] #science-tab .assignedSubjectIntro,html[data-curriculum-social-today="yes"] #social-tab .assignedSubjectIntro{display:none!important}`);
document.head.append(assignmentStyle);
function refresh(){const assigned=planForDate(day(),state());root.dataset.curriculumScienceToday=assigned.some(l=>l.subject==='Science')?'yes':'no';root.dataset.curriculumSocialToday=assigned.some(l=>l.subject==='Social Studies')?'yes':'no';for(const sub of Object.keys(panels))render(sub);renderParent();}
for(const [subject,view] of [['Science','science-tab'],['Social Studies','social-tab'],['Writing','science-tab']]){const p=make('section',null,{class:'section card',id:'curriculum-'+subject.replace(' ','-')});panels[subject]=p;document.getElementById(view)?.prepend(p);}
document.getElementById('mom')?.append(parentBox);
window.CloudberryCurriculum={planForDate,completedOn,openLesson(id){const l=lessons.find(x=>x.id===id);if(!l)return;selected[l.subject]=id;render(l.subject);panels[l.subject]?.scrollIntoView({block:'start'});}};
window.addEventListener('cloudberry:remote-update',refresh);window.addEventListener('cloudberry:math-ready',refresh);new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready','data-math-data-ready']});
timer=setInterval(()=>{for(const [subject,p] of Object.entries(panels)){const el=p.querySelector('[data-curriculum-cooldown]');if(!el?.textContent)continue;const ms=remaining(attempts(el.dataset.curriculumCooldown)[0]);if(ms)el.textContent='Retake available in '+Math.ceil(ms/1000)+' seconds';else render(subject);}},1000);
refresh();window.dispatchEvent(new Event('cloudberry:remote-update'));
})();
