/* Shared, deterministic daily math assignment rules. No device or account randomness. */
(function(root){
  const pairs=entry=>Array.isArray(entry?.problems)&&entry.problems.length>=3&&entry.problems.slice(0,3).every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))?entry.problems.slice(0,3):null;
  const same=(a,b)=>!!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
  const graded=e=>Boolean(e?.attempts?.length);
  function keyForDay(sets,date){
    const keys=Object.keys(sets||{}).filter(k=>k.startsWith(date+':')&&pairs(sets[k]));
    return keys.find(k=>sets[k].assignmentLocked)||keys.find(k=>graded(sets[k]))||null;
  }
  function problems(date,idx,bank){
    if(date==='2026-12-21'&&idx===25)return [[4200,7],[1440,9],[3600,9]];
    if(idx===17)return bank.slice(0,3);
    let seed=2166136261;
    for(const c of date+':'+idx){seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;}
    const pool=bank.map(p=>p.slice());
    for(let i=pool.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=seed%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
    return pool.slice(0,3);
  }
  function merge(remote,local){
    if(!remote)return local;
    if(!local)return remote;
    const choice=[remote.assignmentLocked&&remote,graded(remote)&&remote,local.assignmentLocked&&local,graded(local)&&local,remote,local].find(e=>pairs(e));
    const attempts=[...new Map([...(remote.attempts||[]),...(local.attempts||[])].map(a=>[JSON.stringify(a),a])).values()];
    const out={...remote,...local,attempts};
    if(choice){out.problems=pairs(choice);if(choice.assignmentLocked)out.assignmentLocked=true;else delete out.assignmentLocked;}
    const previous=[...(remote.previousProblemSets||[]),...(local.previousProblemSets||[]),pairs(remote),pairs(local)].filter(p=>p&&!same(p,out.problems));
    if(previous.length)out.previousProblemSets=[...new Map(previous.map(p=>[JSON.stringify(p),p])).values()];
    return out;
  }
  function lock(sets,date,idx,candidate){
    const key=keyForDay(sets,date)||date+':'+idx;
    const old=sets?.[key]||{};
    const locked=pairs(old)&&(old.assignmentLocked||graded(old));
    const useOld=locked||(date!=='2026-12-21'&&pairs(old));
    const next={...old,problems:useOld?pairs(old):pairs({problems:candidate}),assignmentLocked:true};
    if(!next.problems)throw Error('No valid three-question assignment');
    if(pairs(old)&&!same(pairs(old),next.problems)){
      next.previousProblemSets=[...new Map([...(old.previousProblemSets||[]),pairs(old)].map(p=>[JSON.stringify(p),p])).values()];
    }
    return {key,entry:next};
  }
  root.CloudberryMathAssignment={pairs,same,graded,keyForDay,problems,merge,lock};
})(globalThis);
