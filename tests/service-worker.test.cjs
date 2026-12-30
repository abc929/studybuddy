const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const base='https://example.test/studybuddy/';
function harness(fetchImpl=async()=>{throw Error('offline')}){
 const events={},cacheReads=[],added=[];
 const self={registration:{scope:base},clients:{claim:async()=>{}},addEventListener:(name,fn)=>events[name]=fn};
 const caches={open:async()=>({addAll:async(urls)=>added.push(...urls)}),keys:async()=>[],delete:async()=>{},match:async(url)=>{cacheReads.push(url);return {cached:url}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../service-worker.js'),'utf8'),{self,caches,fetch:fetchImpl,URL,Response,Set});
 const req=(url,mode='cors',method='GET')=>{let result;events.fetch({request:{url,mode,method},respondWith:p=>result=p});return result};
 return {events,cacheReads,added,req};
}
test('shell assets cached, no external cloud origins',async()=>{
 const h=harness();let done;h.events.install({waitUntil:p=>done=p});await done;
 assert.ok(h.added.includes(base+'index.html'));
 assert.ok(h.added.includes(base+'icons/cloudberry-192.png'));
 assert.ok(h.added.includes(base+'wellness.js?v=20261230'));
 assert.ok(h.added.every(url=>url.startsWith(base)));
});
test('offline shell and exact public asset fallback',async()=>{
 const h=harness();
 assert.equal((await h.req(base,'navigate')).cached,base+'index.html');
 assert.equal((await h.req(base+'device-connection.js?v=20261228')).cached,base+'device-connection.js?v=20261228');
});
test('private endpoints, auth query and arbitrary file requests bypass cache',()=>{
 const h=harness();
 for(const url of [base+'?code=private',base+'?snapshot=private',base+'secret.json','https://firestore.googleapis.com/private','https://identitytoolkit.googleapis.com/v1/private'])assert.equal(h.req(url,url.includes('?')?'navigate':'cors'),undefined);
 assert.equal(h.req(base+'index.html','cors','POST'),undefined);
 assert.equal(h.cacheReads.length,0);
});
test('network response takes priority over cached shell',async()=>{
 const h=harness(async()=>({live:true}));
 assert.deepEqual(await h.req(base,'navigate'),{live:true});
 assert.equal(h.cacheReads.length,0);
});
