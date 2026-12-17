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
 let requestId=0;
 async function recognize(phrase,locale,status,onMatch){
  if(!student())return;
  const id=++requestId;
  activeRecognition?.abort();activeRecognition=null;
  document.getElementById('languageMicSetup')?.remove();
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  const fallback='Use “I practiced aloud” to continue without the microphone.';
  if(!window.isSecureContext||!R||typeof R.available!=='function'){
   status.textContent='This browser does not support private speech recognition. '+fallback;return;
  }
  const current=()=>student()&&id===requestId&&status.isConnected;
  try{
   const r=new R();
   if(!('processLocally' in r)){status.textContent='Private speech recognition is unavailable in this browser. '+fallback;return;}
   status.textContent='Checking private Spanish microphone support…';
   const options={langs:[locale],processLocally:true};
   const availability=await R.available(options);
   if(!current())return;
   if(availability!=='available'){
    status.textContent=availability==='unavailable'?'Private Spanish recognition is unavailable on this device. '+fallback:'The Spanish offline speech pack is needed. '+fallback;
    if(['downloadable','downloading'].includes(availability)&&typeof R.install==='function'){
     const setup=button('Set up private Spanish speech',async()=>{
      if(!current())return;
      setup.disabled=true;status.textContent='Installing the offline Spanish speech pack…';
      try{
       const installed=await R.install(options);
       if(!current())return;
       if(installed){setup.remove();status.textContent='Spanish speech pack ready. Tap My turn again.';}
       else{setup.disabled=false;status.textContent='The speech pack could not be installed. '+fallback;}
      }catch(e){if(current()){setup.disabled=false;status.textContent='The browser could not install the speech pack. '+fallback;}}
     });
     setup.id='languageMicSetup';status.after(setup);
    }
    return;
   }
   r.processLocally=true;r.lang=locale;r.maxAlternatives=3;r.continuous=false;r.interimResults=false;
   activeRecognition=r;
   r.onstart=()=>{if(current())status.textContent='Listening privately. Say “'+phrase+'”.';};
   r.onresult=e=>{
    if(!current())return;
    const match=Array.from(e.results).some(result=>Array.from(result).some(v=>norm(v.transcript)===norm(phrase)));
    status.textContent=match?'Great! Your phrase was recognized.':'Try listening again, or use “I practiced aloud”.';
    if(match)onMatch();
   };
   r.onerror=e=>{
    if(!current())return;
    const messages={'not-allowed':'Microphone permission was denied. Allow microphone access for this site in browser settings.',
     'audio-capture':'No microphone was found. Check your device microphone.',
     'no-speech':'No speech was detected. Tap My turn and try again.',
     'language-not-supported':'The Spanish speech pack is unavailable.',
     'service-not-allowed':'Private recognition is blocked by the browser or device policy.'};
    if(e.error!=='aborted')status.textContent=(messages[e.error]||'Private recognition could not start.')+' '+fallback;
   };
   r.onend=()=>{if(activeRecognition===r)activeRecognition=null;if(current()&&status.textContent.startsWith('Listening privately'))status.textContent='Listening ended. Tap My turn to try again.';};
   status.textContent='Starting private microphone…';
   r.start();
  }catch(e){if(current()){activeRecognition=null;status.textContent='Private microphone could not start. '+fallback;}}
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
 new MutationObserver(()=>{requestId++;activeRecognition?.abort();window.speechSynthesis?.cancel();practiced.clear();render();}).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready']});render();
})();