/* Read-only parent overview. No student writes or credentials. */
(function(){
const root=document.documentElement;
const dayKey=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
function schoolDay(offset){const p=dayKey(new Date()).split('-').map(Number);const d=new Date(Date.UTC(p[0],p[1]-1,p[2],12));while(offset){d.setUTCDate(d.getUTCDate()+Math.sign(offset));if(d.getUTCDay()!==0&&d.getUTCDay()!==6)offset-=Math.sign(offset);}return d.toISOString().slice(0,10);}
let selected=null;
function el(tag,t){const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;}
const panel=el('section');panel.id='v2ParentOverview';panel.className='card section';
document.getElementById('mom').prepend(panel);
function render(){
panel.replaceChildren();
if(root.dataset.cloudRole!=='parent')return;
panel.append(el('h2','Cloudberry Mom · Daily overview'));
const status=el('p',root.dataset.parentDataReady==='yes'?'Read-only cloud progress · '+(root.dataset.parentUpdatedAt?'Last saved '+new Date(root.dataset.parentUpdatedAt).toLocaleString():'Save time unavailable'):'Waiting for verified cloud progress');status.setAttribute('role','status');panel.append(status);
if(root.dataset.parentDataReady!=='yes')return;
const date=selected||schoolDay(0),bar=el('div');bar.className='row';
for(const [label,offset] of [['Previous school day',-1],['Today',0],['Next school day',1]]){const b=el('button',label);b.className='soft';b.type='button';b.onclick=()=>{selected=schoolDay(offset);render();};bar.append(b);}
const picker=el('input');picker.type='date';picker.value=date;picker.setAttribute('aria-label','Assessment date');picker.onchange=()=>{if(picker.value){selected=picker.value;render();}};panel.append(bar,picker);
const data=window.cloudberryStateApi?.exportState()||{};
const records=(data.grades||[]).filter(g=>{const d=new Date(g.at);return !isNaN(d)&&dayKey(d)===date;});
panel.append(el('h3','Submitted assessments · '+date));
if(!records.length)panel.append(el('p','No synced graded submissions recorded for this date. This does not prove no schoolwork was completed.'));
for(const g of records){const detail=el('details');detail.append(el('summary',g.name+' · '+g.pct+'% ('+g.correct+'/'+g.total+')'));for(const a of g.answers||[]){const p=el('p',a.question+' — Response: '+a.selected+' · Expected: '+a.correct);detail.append(p);}panel.append(detail);}
const checks=data.dailyPlanRoutine?.[date]||{};panel.append(el('h3','Daily activity checklist'));for(const [id,done] of Object.entries(checks))panel.append(el('p',(done?'✓ ':'○ ')+id+' · self-reported'));for(const [subject,marks] of Object.entries(data.subjectFlow?.done||{}))for(const [idx,d] of Object.entries(marks||{}))if(d===date)panel.append(el('p','✓ '+subject+' · lesson '+idx+' · completion recorded'));for(const [key,entry] of Object.entries(data.subjectFlow?.dailyMathSets||{})){if(!key.startsWith(date+':'))continue;for(const a of entry.attempts||[]){const detail=el('details');detail.append(el('summary','Math · '+a.correct+'/'+a.total+(a.bonusCredit?' · +'+a.bonusCredit+' bonus point':'')+' · '+new Date(a.at).toLocaleTimeString()));for(const r of a.answers||[])detail.append(el('p',r.question+' · Answer: '+r.studentAnswer+' · Expected: '+r.correctAnswer));if(a.bonus)detail.append(el('p','Challenge: '+a.bonus.question+' · Answer: '+a.bonus.studentAnswer+' · '+(a.bonus.correct?'Bonus earned':'Not correct')));if(a.scratch)detail.append(el('p','Scratch work: '+a.scratch));panel.append(detail);}}for(const [key,r] of Object.entries(data.v2Lessons||{})){if(!key.endsWith(date)||!r.submittedAt)continue;const detail=el('details');detail.append(el('summary','✓ '+(r.title||r.language||key)+' · submitted'));for(const [i,q] of (r.questions||[]).entries())detail.append(el('p',q+' — '+(r.answers||[])[i]));panel.append(detail);}panel.append(el('p','The dated lesson planner and full math and reading history remain below.'));
}
for(const event of ['cloudberry:parent-connected','cloudberry:remote-update'])window.addEventListener(event,render);
new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready','data-parent-updated-at']});
render();
})();