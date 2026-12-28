/* Shared school-calendar rules; not an alarm API. Native schedulers must use
 * these explicit dates and reschedule on edits, never rely on a JS timer. */
(function(root){
  'use strict';
  function validDay(day){
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Expected YYYY-MM-DD');
    const value=new Date(day+'T00:00:00Z');
    if(!Number.isFinite(value.getTime())||value.toISOString().slice(0,10)!==day)throw Error('Invalid school date');
    return value;
  }
  function nextSchoolAlarms(startDay, endDay, excludedDays=[]){
    const start=validDay(startDay),end=validDay(endDay),skip=new Set(excludedDays.map(d=>validDay(d).toISOString().slice(0,10)));
    if(end<start)throw Error('End date precedes start date');
    if((end-start)/86400000>366)throw Error('Use a bounded scheduling window');
    const result=[];
    for(let day=new Date(start);day<=end;day.setUTCDate(day.getUTCDate()+1)){
      const key=day.toISOString().slice(0,10);
      if(day.getUTCDay()>0&&day.getUTCDay()<6&&!skip.has(key))
        result.push({date:key,hour:11,minute:0,timeZone:'America/New_York',message:'Good morning, Gabriella! It’s time to start Cloudberry Academy.'});
    }
    return result;
  }
  const api={nextSchoolAlarms};
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.CloudberrySchoolAlarms=api;
})(typeof window==='object'?window:null);
