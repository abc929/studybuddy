const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8');
const sync=fs.readFileSync('cloud-sync.js','utf8');
test('V2 modules exist, parse and mount exactly once',()=>{
 for(const name of ['parent-overview','review-queue','learning-passport','foundations-week','print-center','read-only']){
  const file='v2/'+name+'.js';
  new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
  assert.equal(html.split('./'+file).length,2,file);
 }
});
test('planner links to V2 sections and records completion evidence',()=>{
 for(const id of ['v2Civics','v2Science','learningPassport'])assert.ok(html.includes(id),id);
 for(const id of ['v2Civics','v2Science'])assert.ok(html.includes("v2Lessons?.['"+id+":'+date]?.submittedAt"),id+' submission evidence');
 assert.ok(html.includes("learningPassport?.['2026-12-capitol']?.completedAt"));
});
test('submission merge retains independent records and latest versions',()=>{
 const start=sync.indexOf('function mergeSubmissions(');
 const end=sync.indexOf('function mergeStudentData(',start);
 assert.ok(start>=0&&end>start);
 const merge=vm.runInNewContext('('+sync.slice(start,end).trim()+')');
 const result=merge({a:{submittedAt:'2026-12-18',answer:'new'},b:{completedAt:'2026-12-18'}},{a:{submittedAt:'2026-12-14',answer:'old'},c:{completedAt:'2026-12-17'}});
 assert.equal(result.a.answer,'new');
 assert.equal(Object.keys(result).length,3);
 assert.equal(merge({}, {a:{submittedAt:'2026-12-14'}}).a.submittedAt,'2026-12-14');
 assert.equal(merge({a:{submittedAt:'2026-12-14'}},{a:{submittedAt:'2026-12-18'}}).a.submittedAt,'2026-12-18');
});
test('print puzzle generates all words correctly',()=>{
 const src=fs.readFileSync('v2/print-center.js','utf8');
 const start=src.indexOf('const words='),end=src.indexOf('const p=puzzle()',start);
 assert.ok(start>=0&&end>start);
 const p=vm.runInNewContext(src.slice(start,end)+';puzzle()');
 assert.equal(p.placed.length,10);
 assert.equal(p.g.length,16);
 for(const entry of p.placed)assert.equal(entry.cells.map(([r,c])=>p.g[r][c]).join(''),entry.word);
});

test('recovery wire codec preserves nested math arrays and existing records',()=>{
 const start=sync.indexOf("const arrayTag="),end=sync.indexOf("const hasActivity",start);
 assert.ok(start>=0&&end>start);
 const codec=vm.runInNewContext(sync.slice(start,end)+';({encodeState,decodeState})');
 const input={subjectFlow:{dailyMathSets:{'2026-12-17:23':{problems:[[123,45],[456,78]],attempts:[{answers:[{question:'123 x 45',correct:true}]}]}}}};
 const wire=codec.encodeState(input);
 function check(v,inArray=false){if(Array.isArray(v)){assert.equal(inArray,false);v.forEach(x=>check(x,true));}else if(v&&typeof v==='object')Object.values(v).forEach(x=>check(x,false));}
 check(wire);assert.equal(JSON.stringify(codec.decodeState(wire)),JSON.stringify(input));
});
test('recovery scanner parses and is loaded before cloud sync',()=>{
 new vm.Script(fs.readFileSync('v2/schoolwork-recovery.js','utf8'));
 assert.ok(html.indexOf('v2/schoolwork-recovery.js')>=0);
 assert.ok(html.indexOf('v2/schoolwork-recovery.js')<html.indexOf('cloud-sync.js'));
});

require("../tests/curriculum-unit.cjs");
