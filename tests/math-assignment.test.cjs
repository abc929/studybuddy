const test=require('node:test');
const assert=require('node:assert/strict');
require('../math-assignment.js');
const a=globalThis.CloudberryMathAssignment;
const date='2026-12-21',key=date+':25';
const student=[[4200,7],[1440,9],[3600,9]],other=[[2400,8],[840,7],[1260,6]];
test('today preserves the intended paper assignment',()=>{
 assert.deepEqual(a.problems(date,25,[...student,...other]),student);
 assert.deepEqual(a.lock({[key]:{problems:other}},date,25,student).entry.problems,student);
});
test('assignment is deterministic across sessions',()=>{
 const bank=[...student,...other];
 const one=a.problems('2026-12-22',25,bank);
 assert.deepEqual(one,a.problems('2026-12-22',25,bank));
 assert.equal(new Set(one.map(JSON.stringify)).size,3);
});
test('a second device cannot replace the cloud lock',()=>{
 const cloud=a.lock({},date,25,student).entry;
 assert.deepEqual(a.lock({[key]:cloud},date,25,other).entry.problems,student);
 assert.deepEqual(a.merge(cloud,{problems:other,assignmentLocked:true}).problems,student);
});
test('existing graded work and competing draft history are not erased',()=>{
 const attempt={at:'2026-12-21T17:00:00Z',total:3,correct:2,answers:[]};
 const locked=a.lock({[key]:{problems:other,attempts:[attempt]}},date,25,student).entry;
 assert.deepEqual(locked.problems,other);
 assert.deepEqual(locked.attempts,[attempt]);
 const merged=a.merge(locked,{problems:student,attempts:[]});
 assert.deepEqual(merged.problems,other);
 assert.deepEqual(merged.attempts,[attempt]);
 assert.deepEqual(merged.previousProblemSets,[student]);
});
test('changing progress does not change the lesson for a locked date',()=>{
 const first=a.lock({},date,25,student);
 const again=a.lock({[first.key]:first.entry},date,24,other);
 assert.equal(again.key,key);
 assert.deepEqual(again.entry.problems,student);
});
