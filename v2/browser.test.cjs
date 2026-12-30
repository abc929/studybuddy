const {test}=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const scripts=['foundations-week','learning-passport','print-center'];
async function setup(page,date,role){
 await page.clock.install({time:new Date(date+'T17:00:00Z')});
 await page.setContent('<html><body><section id="social-tab"></section><section id="science-tab"></section><section id="mom"></section></body></html>');
 await page.evaluate(role=>{
  let state={};window.saved=[];
  window.cloudberryStateApi={exportState:()=>state,importState:s=>{state=s;window.dispatchEvent(new Event('cloudberry:remote-update'));}};
  window.addEventListener('cloudberry:save',e=>window.saved.push(e.detail));
  document.documentElement.dataset.cloudRole=role;
  document.documentElement.dataset.parentDataReady='yes';
 },role);
 for(const name of scripts)await page.addScriptTag({content:fs.readFileSync('v2/'+name+'.js','utf8')});
}
test('student lessons, parent reflections and print center render in a browser',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/New_York'});
  await setup(page,'2026-12-14','student');
  assert.ok(await page.locator('#v2Science').isVisible());
  assert.ok(await page.locator('#v2Civics').isVisible());
  assert.match(await page.locator('#v2Science h2').textContent(),/soil erosion/);
  const fields=page.locator('#v2Science textarea');
  await page.locator('#v2Science input[name="v2Science-0"][value="0"]').check();
  await page.locator('#v2Science input[name="v2Science-1"][value="1"]').check();
  await fields.fill('Rain carries soil down a hill. Compare bare soil and grass-covered soil with the same water and slope, then measure runoff.');
  await page.locator('#v2Science button[type=submit]').click();
  assert.match(await page.locator('#v2Science').textContent(),/Submitted · 100%/);
  assert.equal(await page.evaluate(()=>window.saved.length),1);
  await page.evaluate(()=>{document.documentElement.dataset.cloudRole='parent';});
  await page.waitForFunction(()=>document.getElementById('v2PrintCenter').textContent.includes('Print for'));
  assert.match(await page.locator('#mom').textContent(),/Rain carries soil down a hill/);
  assert.equal(await page.locator('#v2PrintCenter input[type=checkbox]').count(),3);
  await page.locator('#v2PrintCenter input[type=checkbox]').first().check();
  assert.ok(await page.locator('#v2PrintCenter input[type=checkbox]').first().isChecked());
 }finally{await browser.close();}
});
test('passport locks before trip date and records a completed trip only after reflection',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:820,height:1180},timezoneId:'America/New_York'});
  await setup(page,'2026-12-18','student');
  assert.match(await page.locator('#learningPassport').textContent(),/Flag Explorer/);
  assert.equal(await page.locator('#learningPassport textarea').count(),4);
  for(const field of await page.locator('#learningPassport textarea').all())await field.fill('Synthetic learning reflection for testing.');
  await page.locator('#learningPassport input[type=checkbox]').check();
  await page.locator('#learningPassport button[type=submit]').click();
  assert.match(await page.locator('#learningPassport').textContent(),/Stamp earned/);
  assert.equal(await page.evaluate(()=>Object.keys(window.cloudberryStateApi.exportState().learningPassport).length),1);
  await page.evaluate(()=>{document.documentElement.dataset.cloudRole='parent';});
  await page.waitForFunction(()=>document.getElementById('parentPassport').textContent.includes('Monthly field trip recorded'));
  assert.match(await page.locator('#parentPassport').textContent(),/1 countries explored/);
 }finally{await browser.close();}
});

test('read-only account guard blocks student answer controls and preserves navigation',async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.setContent('<html><body><nav><button class="tab" data-view="today">Today</button><button class="tab" data-view="mom">Mom</button></nav><section class="view" id="today"><form><input type="checkbox"><textarea></textarea><select id="answer"><option>A</option></select><button type="submit">Submit</button></form><button>Watch video</button></section><section class="view" id="mom"><button>Print</button></section></body></html>');
  await page.evaluate(()=>document.documentElement.dataset.cloudRole='parent');
  await page.addScriptTag({content:fs.readFileSync('v2/read-only.js','utf8')});
  for(const selector of ['#today input','#today textarea','#answer','#today button[type=submit]'])assert.ok(await page.locator(selector).isDisabled(),selector);
  assert.ok(await page.locator('#today button').last().isEnabled());
  assert.ok(await page.locator('#mom button').isEnabled());
  await page.evaluate(()=>document.documentElement.dataset.cloudRole='viewer');
  await page.waitForFunction(()=>document.getElementById('mom').hidden);
  assert.ok(await page.locator('#today textarea').isDisabled());
  await page.evaluate(()=>document.documentElement.dataset.cloudRole='student');
  await page.waitForFunction(()=>!document.querySelector('#today textarea').disabled);
  assert.ok(await page.locator('#today input').isEnabled());
 }finally{await browser.close();}
});


test('curriculum and chapter progress end-to-end, isolated from Firebase', {timeout: 125000}, async()=>{
  const {execFile}=require('node:child_process');
  const {promisify}=require('node:util');
  const r=await promisify(execFile)(process.execPath,['tests/curriculum-browser.cjs'],{timeout:115000});
  assert.match(r.stdout,/PASS: subject switch/);
});

test('optional wellness routine stays out of school records and resets on role change',async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'America/New_York'});
  await page.clock.install({time:new Date('2026-12-30T16:00:00Z')});
  await page.setContent('<html><head></head><body><section id="today"><div id="dailyLessonPlan">Assignments</div></section><section id="mom"></section></body></html>');
  await page.evaluate(()=>{document.documentElement.dataset.cloudRole='student';window.saved=0;window.cloudberryStateApi={importState(){throw Error('Wellness must not write student state')},exportState(){throw Error('Wellness must not read student state')}};window.addEventListener('cloudberry:save',()=>window.saved++);});
  await page.addScriptTag({content:fs.readFileSync('wellness.js','utf8')});
  const corner=page.locator('#cloudberryWellness');
  assert.ok(await corner.isVisible());assert.equal(await page.locator('#cloudberryWellnessParent').isVisible(),false);
  assert.equal(await corner.evaluate(e=>e.nextElementSibling.id),'dailyLessonPlan');
  await corner.getByRole('button',{name:'😟 Worried'}).click();
  assert.match(await page.locator('#wellnessCheckInResponse').textContent(),/trusted grown-up/);
  await corner.getByRole('button',{name:'Skip / clear'}).click();
  assert.equal(await page.locator('#wellnessCheckInResponse').textContent(),'');
  await corner.getByRole('button',{name:'Start 20-min focus'}).click();
  assert.match(await page.locator('#wellnessTimerDisplay').textContent(),/Focus · 20:00/);
  await corner.getByRole('button',{name:'Start 3-min movement break'}).click();
  assert.match(await page.locator('#wellnessTimerDisplay').textContent(),/Movement · 3:00/);
  await page.clock.fastForward(180001);
  assert.match(await page.locator('#wellnessTimerStatus').textContent(),/Break finished/);
  await corner.getByRole('button',{name:'I took a moment to reflect'}).click();
  assert.match(await page.locator('#wellnessReflectionStatus').textContent(),/Rest well/);
  await corner.getByRole('button',{name:'😤 Frustrated'}).click();
  await page.evaluate(()=>document.documentElement.dataset.cloudRole='parent');
  await page.waitForFunction(()=>document.getElementById('cloudberryWellness').hidden);
  assert.ok(await page.locator('#cloudberryWellnessParent').isVisible());
  assert.equal(await page.locator('#wellnessCheckInResponse').textContent(),'');
  assert.equal(await page.locator('#wellnessReflectionStatus').textContent(),'');
  assert.equal(await page.evaluate(()=>window.saved),0);
  assert.equal(await page.evaluate(()=>document.querySelector('#dailyLessonPlan').textContent),'Assignments');
  await page.evaluate(()=>document.documentElement.dataset.cloudRole='student');
  await page.waitForFunction(()=>!document.getElementById('cloudberryWellness').hidden);
  assert.equal(await corner.locator('[aria-pressed="true"]').count(),0);
  await corner.getByRole('button',{name:'Start 20-min focus'}).click();
  await corner.getByRole('button',{name:'Stop timer'}).click();
  assert.match(await page.locator('#wellnessTimerStatus').textContent(),/Timer stopped/);
 }finally{await browser.close();}
});
