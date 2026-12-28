const test=require('node:test');
const assert=require('node:assert/strict');
const {nextSchoolAlarms}=require('../school-alarm-calendar.js');
test('weekdays only, and explicit school holidays are skipped',()=>{
  const dates=nextSchoolAlarms('2026-12-28','2027-01-04',['2027-01-01']);
  assert.deepEqual(dates.map(x=>x.date),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-04']);
  assert.ok(dates.every(x=>x.hour===11&&x.minute===0&&x.timeZone==='America/New_York'));
});
test('no implicit federal holiday assumptions',()=>{
  assert.deepEqual(nextSchoolAlarms('2027-01-01','2027-01-01').map(x=>x.date),['2027-01-01']);
});
test('reject invalid or unbounded dates',()=>{
  for(const args of [['2027-02-31','2027-03-10'],['2027-03-10','2027-03-01'],['2026-01-01','2028-01-01']])assert.throws(()=>nextSchoolAlarms(...args));
});
