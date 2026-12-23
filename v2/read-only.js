/* Interface guard, not a substitute for Firestore authorization. */
(function(){
 const root=document.documentElement;
 const student=()=>root.dataset.cloudRole==='student';
 const privateView=id=>['mom','progress','gallery','gratitude'].includes(id);
 const parent=()=>root.dataset.cloudRole==='parent';
 const safeButton=b=>b.matches('.tab,[data-goto]')||/^(play|pause|listen|stop audio|previous|next|back|refresh|watch|read aloud|open|close|show|hide)\b/i.test(b.textContent.trim());
 const locked=el=>{
  const view=el.closest('.view');if(!view||view.id==='mom')return false;
  if(student())return false;
  if(el.matches('input,textarea,[contenteditable="true"]'))return !el.matches('input[type="search"],.curriculumPdfChoice');
  if(el.matches('button'))return !safeButton(el);
  if(el.matches('select'))return !['clockmakerChapter','branchesDay','localLesson','storySelect','curriculumScience','curriculumSocial','curriculumWriting'].includes(el.id);
  return false;
 };
 const apply=()=>{
  for(const tab of document.querySelectorAll('.tab')){
   const id=tab.dataset.view;
   const allowed=id==='learn'?false:['mom','progress','music'].includes(id)?parent():!privateView(id)||student()||parent();
   tab.hidden=!allowed;tab.style.display=allowed?'':'none';
  }
  for(const view of document.querySelectorAll('.view')){
   if(view.id==='learn')view.hidden=true;else if(['mom','progress','music'].includes(view.id))view.hidden=!parent();
   else if(privateView(view.id))view.hidden=!student()&&!parent();
   else view.hidden=false;
  }
  for(const el of document.querySelectorAll('.view input,.view textarea,.view select,.view button,.view [contenteditable="true"]')){
   if(locked(el)){if(!el.disabled){el.dataset.v2ReadOnly='yes';el.disabled=true;}if(el.isContentEditable){el.dataset.v2Editable='yes';el.contentEditable='false';}}
   else if(el.dataset.v2ReadOnly==='yes'){delete el.dataset.v2ReadOnly;el.disabled=false;}
   if(student()&&el.dataset.v2Editable==='yes'){delete el.dataset.v2Editable;el.contentEditable='true';}
  }
 };
 for(const type of ['click','beforeinput','change','submit','keydown'])document.addEventListener(type,e=>{
  if(student())return;const t=e.target.closest?.('button,input,textarea,select,[contenteditable],form');
  if(t&&(locked(t)||type==='submit'&&t.closest('.view')?.id!=='mom')){e.preventDefault();e.stopImmediatePropagation();}
 },true);
 let scheduled=false;const schedule=()=>{if(scheduled)return;scheduled=true;queueMicrotask(()=>{scheduled=false;apply();});};
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['data-cloud-role']});
 apply();
})();