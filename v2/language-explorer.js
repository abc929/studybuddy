/* Daily Language Explorer — no recordings or external recognition fallback. */
(function(){
 const social=document.getElementById('social-tab'),mom=document.getElementById('mom'),root=document.documentElement;if(!social||!mom)return;
 const units=[{id:'us-spanish',country:'United States',language:'Spanish',locale:'es-US',start:'2026-12-14',end:'2026-12-18',note:'Spanish is one of many languages spoken in the United States. This is a multilingual enrichment activity alongside our U.S. Capitol trip.',phrases:[['Hola','Hello'],['Buenos días','Good morning'],['Gracias','Thank you'],['¿Cómo estás?','How are you?'],['Hasta luego','See you later']]}];
 const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const panel=make('section');panel.id='languageExplorer';panel.className='card section';const languageView=document.getElementById('language-tab');if(!languageView)return;languageView.append(panel);
 const parent=make('section');parent.id='parentLanguageExplorer';parent.className='card section';mom.append(parent);
 const date=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
 const student=()=>root.dataset.cloudRole==='student';
 const rows=()=>window.cloudberryStateApi?.exportState()?.v2Lessons||{};
 const practiced=new Set();let day='',activeRecognition=null;
 function button(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b;}
 function speak(text,locale,rate,status){
  const synth=window.speechSynthesis,Utterance=window.SpeechSynthesisUtterance;
  if(!synth||!Utterance){status.textContent='Audio is unavailable on this device.';return;}
  // Only the fixed, public lesson phrases are spoken. Some browsers load voices asynchronously.
  const voices=synth.getVoices(),lang=locale.split('-')[0].toLowerCase();
  const voice=voices.find(v=>v.localService&&v.lang.toLowerCase().startsWith(lang))||voices.find(v=>v.lang.toLowerCase().startsWith(lang));
  const u=new Utterance(text);u.lang=locale;u.rate=rate;if(voice)u.voice=voice;
  u.onstart=()=>{status.textContent='Playing '+text};u.onend=()=>{status.textContent='Ready to practice.'};
  u.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')status.textContent='Audio could not play. Check your device speech settings and try again.';};
  synth.cancel();status.textContent='Starting audio…';synth.speak(u);
 }
 async function recognize(phrase,locale,status,onMatch){
  if(!student())return;
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!R||typeof R.available!=='function'){status.textContent='Private on-device speech recognition is unavailable. Practice aloud with Mom instead.';return;}
  try{const r=new R();if(!('processLocally' in r)||await R.available({langs:[locale],processLocally:true})!=='available'){status.textContent='A local recognition language pack is not available. Practice aloud instead.';return;}if(!student())return;
   activeRecognition?.abort();activeRecognition=r;r.processLocally=true;r.lang=locale;r.maxAlternatives=3;r.continuous=false;
   r.onresult=e=>{if(!student())return;const match=Array.from(e.results[0]).some(a=>norm(a.transcript)===norm(phrase));status.textContent=match?'Great! Your phrase was recognized.':'Not quite recognized. Listen again or practice aloud; accents are welcome.';if(match)onMatch();};
   r.onerror=()=>{status.textContent='Recognition unavailable. You can still practice aloud.';};r.onend=()=>{if(activeRecognition===r)activeRecognition=null;};r.start();status.textContent='Listening on this device…';
  }catch(e){status.textContent='Private recognition unavailable. Practice aloud instead.';}
 }
 function render(){
  const d=date(),unit=units.find(u=>d>=u.start&&d<=u.end);if(day!==d){day=d;practiced.clear();}
  panel.replaceChildren();parent.replaceChildren();panel.append(make('h2','🗣️ Language Explorer'),make('p','Five minutes each school day. Listen, repeat, and build your passport dictionary.'));
  const all=Object.entries(rows()).filter(([k,v])=>k.startsWith('language:')&&v?.submittedAt);
  if(root.dataset.cloudRole==='parent'&&root.dataset.parentDataReady==='yes'){parent.append(make('h2','Language practice'),make('p',all.length+' daily practice sessions recorded'));for(const [k,v] of all)parent.append(make('p',v.date+' · '+v.language+' · '+v.phraseCount+' phrases practiced'));}
  if(!unit){panel.append(make('p','No country language practice is scheduled today.'));return;}
  panel.append(make('h3',unit.country+' · '+unit.language),make('p',unit.note));
  const key='language:'+unit.id+':'+d, done=!!rows()[key]?.submittedAt;
  const status=make('p',student()?'':'Sign in with Gabriella’s student account to practice and submit.');status.setAttribute('aria-live','polite');
  const controls=[];
  for(const [phrase,meaning] of unit.phrases){const box=make('div');box.className='notice';box.append(make('h3',phrase),make('p',meaning),button('Listen',()=>speak(phrase,unit.locale,1,status)),button('Listen slowly',()=>speak(phrase,unit.locale,.7,status)));
   const check=make('input');check.type='checkbox';check.checked=done||practiced.has(phrase);check.disabled=!student()||done;const label=make('label',' I practiced aloud');label.prepend(check);check.onchange=()=>{if(!student())return;check.checked?practiced.add(phrase):practiced.delete(phrase);refresh();};
   if(student()&&!done)box.append(button('My turn — private mic',()=>recognize(phrase,unit.locale,status,()=>{practiced.add(phrase);check.checked=true;refresh();})),label);
   panel.append(box);controls.push(check);
  }
  const finish=button('Complete daily practice',()=>{if(!student()||practiced.size!==unit.phrases.length||done)return;const api=window.cloudberryStateApi;if(!api)return;const state=api.exportState();state.v2Lessons={...(state.v2Lessons||{}),[key]:{id:'language',date:d,language:unit.language,country:unit.country,phraseCount:unit.phrases.length,submittedAt:new Date().toISOString()}};api.importState(state);window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:JSON.parse(JSON.stringify(api.exportState()))}));});
  function refresh(){finish.disabled=!student()||done||practiced.size!==unit.phrases.length;}
  refresh();panel.append(status);if(student())panel.append(done?make('p','Daily practice completed!'):finish);
  const dict=make('details');dict.append(make('summary','My Language Dictionary'));for(const u of units.filter(u=>u.start<=d))for(const [p,m] of u.phrases)dict.append(make('p',u.language+' · '+p+' — '+m));panel.append(dict);
 }
 window.addEventListener('cloudberry:remote-update',render);window.addEventListener('cloudberry:parent-connected',render);
 new MutationObserver(()=>{activeRecognition?.abort();window.speechSynthesis?.cancel();practiced.clear();render();}).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready']});render();
})();