/* Parent review queue: reads existing synced BJU submissions, does not modify grades. */
(function(){
 const root=document.documentElement, mom=document.getElementById('mom');
 if(!mom)return;
 const panel=document.createElement('section');panel.className='card section';panel.id='v2ReviewQueue';mom.append(panel);
 const el=(tag,value)=>{const node=document.createElement(tag);node.textContent=value;return node;};
 function render(){
  panel.replaceChildren();
  if(root.dataset.cloudRole!=='parent'||root.dataset.parentDataReady!=='yes')return;
  panel.append(el('h2','Parent review inbox'));
  const state=window.cloudberryStateApi?.exportState()||{};
  const rows=Object.entries(state.bjuAnswers||{}).filter(([,v])=>v?.submittedAt).sort((a,b)=>String(b[1].submittedAt).localeCompare(String(a[1].submittedAt)));
  panel.append(el('p','Reading submissions available for review: '+rows.length+'. Review status and manual grading are not yet supported.'));
  for(const [title,r] of rows){
   const detail=el('details','');detail.append(el('summary',title+' · '+new Date(r.submittedAt).toLocaleString()));
   const questions=Array.isArray(r.questions)?r.questions:[];
   questions.forEach((q,i)=>{detail.append(el('h4',String(q)),el('p',String(r.answers?.[i]??'No response recorded')));});
   panel.append(detail);
  }
 }
 window.addEventListener('cloudberry:parent-connected',render);
 window.addEventListener('cloudberry:remote-update',render);
 new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready']});render();
})();