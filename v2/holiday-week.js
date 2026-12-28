/* Holiday week practice; original supplemental math, not textbook questions. */
(function(root){
'use strict';
const DAYS={
 '2026-12-28':{title:'Long division · 3- and 4-digit dividends',example:[1536,4],bank:[[936,3],[1344,4],[1512,6],[2856,7],[4824,8],[3690,5]],challenge:[7854,6]},
 '2026-12-29':{title:'Long division · regrouping',example:[2736,6],bank:[[2136,3],[3048,4],[3675,5],[4308,6],[5026,7],[6496,8]],challenge:[8048,8]},
 '2026-12-30':{title:'Long division · remainders',example:[1537,4],bank:[[973,4],[1358,5],[2465,6],[3518,7],[4707,8],[5837,9]],challenge:[9457,7]},
 '2026-12-31':{title:'Long division · mixed review and word problems',example:[2305,8],bank:[[1248,4],[2375,6],[4256,7],[3514,8],[5049,9],[7211,5]],challenge:[9643,8],word:true}
};
const fallback={title:'Long division · one-digit divisor',example:[1536,4],bank:[[936,3],[1344,4],[1512,6],[2856,7],[4824,8],[3690,5]],challenge:[7854,6]};
const day=d=>DAYS[d]||null, lesson=d=>day(d)||fallback;
function model(a,b){
 const digits=String(a).split('').map(Number),steps=[];let rest=0,quotient='';
 for(let i=0;i<digits.length;i++){const partial=rest*10+digits[i],q=Math.floor(partial/b),product=q*b;rest=partial-product;
  if(!quotient&&!q&&i<digits.length-1)continue;
  quotient+=q;steps.push({end:i,partial,q,product,rest});
 }
 return {a,b,digits,steps,quotient:Number(quotient),remainder:rest};
}
const answer=(a,b)=>{const m=model(a,b);return String(m.quotient)+(m.remainder?' R '+m.remainder:'');};
const el=(tag,t,attrs={})=>{const e=document.createElement(tag);if(t!==null&&t!==undefined)e.textContent=t;for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
const btn=(t)=>el('button',t,{type:'button',class:'soft'});
function workspace(a,b,options={}){
 const m=model(a,b),box=el('div'),grid=el('div'),fields=[],labels=[];
 box.style.cssText='width:100%;overflow-x:auto;padding:8px 0';
 grid.style.cssText='display:grid;grid-template-columns:2.3rem repeat('+m.digits.length+',2.2rem);grid-auto-rows:minmax(2rem,auto);align-items:center;justify-content:start;gap:3px 0;font:700 1.17rem ui-monospace,monospace;width:max-content;margin:auto;min-width:0';
 box.append(grid);
 function cell(node,row,start,end=start){node.style.gridRow=String(row);node.style.gridColumn=(start+2)+' / '+(end+3);grid.append(node);return node;}
 function mark(t,row){const n=el('span',t);n.style.cssText='font:500 .7rem system-ui;text-align:right;padding-right:3px;grid-column:1;grid-row:'+row;grid.append(n);return n;}
 function input(key,expected,desc,row,start,end,questionStep){
   const n=el('input',null,{type:'text',inputmode:'numeric',maxlength:String(end-start+1),'aria-label':desc,autocomplete:'off'});
   n.style.cssText='width:100%;min-width:0;text-align:right;font:inherit;border:1px solid #b9c4d4;border-radius:5px;padding:2px 4px;background:#fff;color:#392c4b;box-sizing:border-box';
   n.value=options.values?.[key]??'';n.oninput=()=>options.onChange?.();fields.push({n,key,expected,desc});cell(n,row,start,end);return n;
 }
 function value(key,v,desc,row,start,end,step){
   if(options.interactive)return input(key,v,desc,row,start,end,step);
   if(step>=options.reveal)return;
   const n=el('span',String(v));n.style.cssText='text-align:right;padding-right:5px;color:#284d38';cell(n,row,start,end);
 }
 const divisor=mark(String(b)+' )',2);divisor.style.font='700 1.17rem ui-monospace,monospace';
 m.digits.forEach((d,i)=>{const n=el('span',String(d));n.style.cssText='text-align:right;padding-right:5px;border-top:2px solid currentColor';cell(n,2,i);});
 m.steps.forEach((s,k)=>{
  value('q'+k,s.q,'Step '+(k+1)+' quotient digit',1,s.end,s.end,k);
  let row=3+k*3, start=Math.max(0,s.end-1);
  if(k>0){if(options.interactive||k<options.reveal){mark('↓',row);value('b'+k,s.partial,'Step '+(k+1)+' bring down: new number',row,start,s.end,k);}}
  if(options.interactive||k<options.reveal){mark('−',row+1);value('p'+k,s.product,'Step '+(k+1)+' multiply: product',row+1,start,s.end,k);
   const line=el('div');line.style.cssText='height:2px;background:#7d8592;align-self:start';cell(line,row+2,start,s.end);
   value('r'+k,s.rest,'Step '+(k+1)+' subtract: remainder',row+2,s.end,s.end,k);
  }
 });
 return {box,fields,m,values:()=>Object.fromEntries(fields.map(f=>[f.key,f.n.value])),filled:()=>fields.every(f=>f.n.value.trim()),attempted:()=>fields.some(f=>f.n.value.trim()),score:()=>{let ok=true;const wrong=[];for(const f of fields){const valid=f.n.value.trim()!==''&&/^\d+$/.test(f.n.value.trim())&&Number(f.n.value)===f.expected;f.n.setAttribute('aria-invalid',String(!valid));f.n.style.borderColor=valid?'#56856e':'#bc3d5e';if(!valid){ok=false;wrong.push(f.desc);}}return {ok,wrong};},response:()=>{const q=m.steps.map((_,i)=>fields.find(f=>f.key==='q'+i)?.n.value||'').join(''),r=fields.find(f=>f.key==='r'+(m.steps.length-1))?.n.value||'';return q+(r&&r!=='0'?' R '+r:'');}};
}
// Original division picture: equal-size groups in the current place-value column.
function divisionPicture(m,step){
 const s=m.steps[step],box=el('div',null,{role:'img','aria-label':s.partial+' split into '+m.b+' groups of '+s.q+', with '+s.rest+' left'});
 const place=['ones','tens','hundreds','thousands','ten-thousands'][m.digits.length-1-s.end]||'place-value units';
 box.style.cssText='padding:14px;background:#fffaf0;border:1px solid #dfcaaa;border-radius:14px;margin:10px 0';
 box.append(el('strong','Picture it: '+s.partial+' '+place+' shared among '+m.b+' groups'));
 const rows=el('div');rows.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(85px,1fr));gap:8px;margin:12px 0';
 for(let j=0;j<m.b;j++){
   const group=el('div');group.style.cssText='background:#eaf4e8;border:1px solid #88ad89;border-radius:12px;padding:8px;min-height:58px;text-align:center';
   group.append(el('small','Group '+(j+1)));
   const dots=el('div');dots.style.cssText='display:flex;gap:3px;flex-wrap:wrap;justify-content:center;margin-top:4px;';
   if(!s.q)dots.append(el('small','0'));
   for(let k=0;k<s.q;k++){const token=el('span','●');token.style.color='#42764e';token.setAttribute('aria-hidden','true');dots.append(token);}
   group.append(dots);rows.append(group);
 }
 box.append(rows);
 const leftover=el('div');leftover.style.cssText='display:flex;gap:5px;align-items:center;flex-wrap:wrap';
 leftover.append(el('strong',s.rest+' left over:'));
 if(!s.rest)leftover.append(el('span','None'));
 for(let k=0;k<s.rest;k++){const token=el('span','●');token.style.color='#be762b';token.setAttribute('aria-hidden','true');leftover.append(token);}
 box.append(leftover);return box;
}

function guide(a,b){
 const m=model(a,b),section=el('section',null,{class:'quizbox'});let reveal=0;const h=el('h3','Let’s learn together · '+a.toLocaleString()+' ÷ '+b),view=el('div'),explanation=el('p'),next=btn('Show next step'),restart=btn('Start example again');
 function render(){view.replaceChildren(workspace(a,b,{reveal}).box);if(reveal===0){explanation.textContent='Start on the left. Divide, multiply, subtract, then bring down.';next.disabled=false;next.textContent='Show next step';return;}
 const s=m.steps[reveal-1],n=m.steps[reveal];view.append(divisionPicture(m,reveal-1));explanation.textContent=(reveal===1&&m.digits[0]<b?'The first digit is smaller than '+b+', so start with '+s.partial+'. ':'')+'Divide: '+s.partial+' ÷ '+b+' gives '+s.q+'. Multiply: '+s.q+' × '+b+' = '+s.product+'. Subtract: '+s.partial+' − '+s.product+' = '+s.rest+'. '+(n?'Bring down '+m.digits[n.end]+' to make '+n.partial+'.':'Answer: '+answer(a,b)+'. Check: '+m.quotient+' × '+b+(m.remainder?' + '+m.remainder:'')+' = '+a+'.');next.disabled=reveal===m.steps.length;next.textContent=next.disabled?'Example complete ✓':'Show next step';}
 next.onclick=()=>{if(reveal<m.steps.length){reveal++;render();}};restart.onclick=()=>{reveal=0;render();};section.append(h,el('p','D — Divide   •   M — Multiply   •   S — Subtract   •   B — Bring down'),view,explanation,next,restart);render();return section;
}
function renderDivision(panel,{date,round,draft,attempts,saveDraft,submitAttempt}){
 const config=lesson(date);panel.append(guide(...config.example));
 const section=el('section',null,{class:'section card'}),status=el('p',draft.result||'Complete the vertical work for all three problems. Use the quotient row, then multiply, subtract and bring down.',{role:'status','aria-live':'polite'});section.append(el('h3','Your turn'),status);
 const problems=[], prior=Array.isArray(draft.divisionWork)?draft.divisionWork:[];
 function persist(){draft.divisionWork=problems.map(p=>p.values());draft.answers=problems.slice(0,3).map(p=>p.response());saveDraft();}
 const list=[...round,config.challenge];list.forEach(([a,b],i)=>{const block=el('section',null,{class:'quizbox'});const title=i===3?'Challenge problem':('Problem '+(i+1));block.append(el('h4',title+' · '+a.toLocaleString()+' ÷ '+b));
  if(config.word&&i<3)block.append(el('p','A group has '+a.toLocaleString()+' supplies to share equally among '+b+' teams. How many does each team receive, and how many are left?'));
  const p=workspace(a,b,{interactive:true,values:prior[i],onChange:persist});problems.push(p);block.append(p.box);section.append(block);
 });
 const submit=el('button','Grade my work',{type:'button',class:'primary'});section.append(submit);panel.append(section);
 if(attempts>=5){submit.disabled=true;status.textContent='You have used five attempts today. Ask Mom for help before trying again.';}
 submit.onclick=()=>{if(problems.slice(0,3).some(p=>!p.filled())){status.textContent='Fill in every quotient, product, remainder and bring-down box in the first three problems.';return;}
   const scored=problems.slice(0,3).map(p=>p.score()),core=scored.map((s,i)=>({question:round[i][0]+' ÷ '+round[i][1],studentAnswer:problems[i].response(),correctAnswer:answer(...round[i]),correct:s.ok,work:problems[i].values()}));
   const bonusP=problems[3],bonus=bonusP.attempted()?{question:config.challenge.join(' ÷ '),studentAnswer:bonusP.response(),correctAnswer:answer(...config.challenge),correct:bonusP.filled()&&bonusP.score().ok,work:bonusP.values()}:null;
   const good=core.filter(x=>x.correct).length;draft.result=good+'/3 correct'+(bonus?.correct?' · +1 bonus point':'')+'.';persist();
   if(!submitAttempt(core,bonus)){status.textContent='The assignment changed before grading. Reopen Math; your draft is retained.';return;}
   attempts++;const first=scored.find(s=>!s.ok);status.textContent=draft.result+(first?' Recheck '+first.wrong[0].toLowerCase()+'.':' Great work!');
   if(attempts>=5||good===3)submit.disabled=true;
 };
}
root.CloudberryHolidayWeek={day,lesson,model,answer,renderDivision};
})(globalThis);
/* Simple original Bible crossword and prior BJU vocabulary word search. */
(function(root){
'use strict';
const el=(tag,t)=>{const n=document.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
function crossword(){
 const box=el('section'),h=el('h4','Bible crossword · Proverbs 3:5–6');box.append(h,el('p','Read Proverbs 3:5–6 in your Bible first. Fill the boxes using the clues below.'));
 const words=[{word:'HEART',r:0,c:5,dir:'down',num:1,clue:'Trust the Lord with all your ____.'},{word:'HIM',r:0,c:5,dir:'across',num:1,clue:'Acknowledge ____ in all your ways.'},{word:'LORD',r:2,c:2,dir:'down',num:2,clue:'Who are we told to trust?'},{word:'PATH',r:2,c:4,dir:'across',num:3,clue:'A way or route that God can make straight.'},{word:'TRUST',r:4,c:1,dir:'across',num:4,clue:'Rely on someone with confidence.'}];
 const cells=new Map();for(const w of words)[...w.word].forEach((v,i)=>{const r=w.r+(w.dir==='down'?i:0),c=w.c+(w.dir==='across'?i:0),key=r+':'+c,x=cells.get(key);if(x&&x.letter!==v)throw Error('Crossword mismatch');cells.set(key,{letter:v,num:i===0?w.num:x?.num});});
 const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(8,30px);grid-template-rows:repeat(6,30px);width:max-content;max-width:100%;gap:1px;margin:12px 0';const fields=[];
 for(let r=0;r<6;r++)for(let c=0;c<8;c++){const v=cells.get(r+':'+c),cell=el('div');cell.style.cssText='position:relative;background:'+(v?'white':'#4a3651')+';border:1px solid #4a3651';if(v){const n=el('input');n.type='text';n.maxLength=1;n.setAttribute('aria-label','Crossword row '+(r+1)+' column '+(c+1));n.style.cssText='height:100%;width:100%;border:0;text-align:center;font:700 15px system-ui;text-transform:uppercase;padding:8px 0 0;color:#382942';if(v.num){const label=el('small',String(v.num));label.style.cssText='position:absolute;top:0;left:1px;font-size:9px;pointer-events:none';cell.append(label);}cell.append(n);fields.push({n,letter:v.letter});}grid.append(cell);}
 box.append(grid);for(const dir of ['across','down']){box.append(el('strong',dir==='across'?'Across':'Down'));for(const w of words.filter(w=>w.dir===dir))box.append(el('p',w.num+'. '+w.clue));}
 const status=el('p',''),check=el('button','Check puzzle');check.type='button';check.className='soft';status.setAttribute('aria-live','polite');check.onclick=()=>{const count=fields.filter(x=>x.n.value.toUpperCase()===x.letter).length;status.textContent=count===fields.length?'All crossword letters correct!':count+' of '+fields.length+' letters correct. Read the verses and try again.';};box.append(check,status);box.cloudberryResult=()=>({complete:fields.every(x=>x.n.value.trim()),answers:fields.map(x=>x.n.value.toUpperCase()).join(''),correct:fields.filter(x=>x.n.value.toUpperCase()===x.letter).length,total:fields.length});return box;
}
function wordSearch(){
 const box=el('section');box.append(el('h4','Vocabulary word search'),el('p','Find these words from earlier BJU vocabulary: CHAOS, FRANTIC, GUSHED, PURSUIT, TYPICAL. Words run left to right or top to bottom.'));
 const words=['CHAOS','FRANTIC','GUSHED','PURSUIT','TYPICAL'],g=Array.from({length:10},(_,r)=>Array.from({length:10},(_,c)=>'ZAREMNLTIBUXQOVPWKSDFHCGY'[(r*17+c*7+r*c)%25]||'K'));
 const positions=[[0,2,0,1],[2,1,0,1],[4,3,0,1],[7,0,0,1],[2,9,1,0]];words.forEach((w,i)=>{const [r,c,dr,dc]=positions[i];[...w].forEach((v,j)=>g[r+j*dr][c+j*dc]=v);});
 const targets=new Set();words.forEach((w,i)=>{const [r,c,dr,dc]=positions[i];[...w].forEach((_,j)=>targets.add((r+j*dr)*10+c+j*dc));});const chosen=new Set();let cellIndex=0;const grid=el('div');grid.style.cssText='display:grid;grid-template-columns:repeat(10,minmax(23px,30px));width:max-content;max-width:100%;gap:2px;';for(const row of g)for(const v of row){const index=cellIndex++;const b=el('button',v);b.type='button';b.style.cssText='border:1px solid #d4c3d1;padding:3px;font:700 15px monospace;background:#fff;color:#3a2943;border-radius:3px';b.setAttribute('aria-pressed','false');b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));b.style.background=on?'#f7dd82':'#fff';if(on)chosen.add(index);else chosen.delete(index);};grid.append(b);}
 const status=el('p',''),check=el('button','Check word search');check.type='button';check.className='soft';box.cloudberryResult=()=>({complete:chosen.size===targets.size&&[...targets].every(i=>chosen.has(i)),selected:[...chosen].sort((a,b)=>a-b),correct:[...chosen].filter(i=>targets.has(i)).length,total:targets.size});check.onclick=()=>{const r=box.cloudberryResult();status.textContent=r.complete?'All five words found!':'Keep searching. Highlight only the letters in the five words.';};box.append(grid,check,status,el('p','Use two of the words in your own complete sentences.'));return box;
}
root.CloudberryHolidayWeek.puzzle=kind=>kind==='crossword'?crossword():kind==='wordsearch'?wordSearch():null;
})(globalThis);
