import { firebaseConfig } from './firebase-config.js';
import './math-assignment.js?v=20261221-lock1';

const statusEl = document.getElementById('cloudStatus');
const canSync = () => globalThis.CloudberryConnection?.canSync() ?? (navigator.onLine !== false);
function requireConnection(){if(!canSync())throw Error('Offline: cloud sync is paused.');}
const accountEl = document.getElementById('cloudAccount');
const signInButton = document.getElementById('cloudSignIn');
const signOutButton = document.getElementById('cloudSignOut');

function status(message) {
  if (statusEl) statusEl.textContent = message;
}
function setSignedIn(user) {
  if (signInButton) signInButton.hidden = Boolean(user);
  if (signOutButton) signOutButton.hidden = !user;
  if (accountEl) accountEl.textContent = user ? (user.email || 'Google account') : '';
}
const parentView = document.getElementById('mom');
const parentTab = document.querySelector('[data-view="mom"]');
function setParentAccess(enabled) {
  if (parentTab) parentTab.hidden = !enabled;
  if (parentView) {
    parentView.hidden = !enabled;
    if (!enabled && parentView.classList.contains('active')) {
      parentView.classList.remove('active');
      document.getElementById('today')?.classList.add('active');
      document.querySelector('[data-view="today"]')?.classList.add('active');
    }
  }
  document.querySelectorAll('#momGradeDashboard').forEach(el => { el.hidden = !enabled; });
  // Parent accounts land on Mom's View but retain access to the other tabs.
  // Cloud write permissions remain controlled separately by Firebase rules.
  document.querySelectorAll('.tab').forEach(tab => { tab.hidden = false; });
  document.querySelectorAll('.view').forEach(view => { view.hidden = false; });
  if (parentTab) parentTab.hidden = !enabled;
  if (parentView) parentView.hidden = !enabled;
  // Music is completed: retain its content for the parent's portfolio,
  // but remove it from the student's navigation without deleting records.
  const musicTab = document.querySelector('.tab[data-view="music"]');
  if (musicTab) musicTab.hidden = !enabled;
  for(const id of ['progress','learn']){const t=document.querySelector('.tab[data-view="'+id+'"]');if(t)t.hidden=!enabled;const v=document.getElementById(id);if(v)v.hidden=!enabled;}
  if (enabled) {
    document.querySelectorAll('.view').forEach(view => view.classList.toggle('active', view.id === 'mom'));
    document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab === parentTab));
    window.scrollTo(0, 0);
  }
}
setParentAccess(false);

// Keep the parent dashboard and progress panel visible when navigating.
// Older navigation handlers can leave a view's hidden flag set even while
// its tab is selected. This changes presentation only, never student records.
function showParentOrProgress(id) {
  if (!['mom','progress'].includes(id)) return;
  if (document.documentElement.dataset.cloudRole !== 'parent') return;
  const view = document.getElementById(id);
  if (!view) return;
  // Navigation is controlled by the active class. Do not set hidden on
  // inactive panels: the app's other tab handlers only toggle that class,
  // so hidden=true would leave every later-selected tab visually blank.
  document.querySelectorAll('main > .view').forEach(panel => {
    panel.classList.toggle('active', panel === view);
    if (panel !== parentView) panel.hidden = false;
  });
  document.querySelectorAll('.tabs .tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === id);
  });
  view.hidden = false;
  view.classList.add('active');
  if (id === 'mom' && document.documentElement.dataset.parentDataReady === 'yes')
    window.dispatchEvent(new Event('cloudberry:parent-connected'));
}
document.querySelector('.tabs')?.addEventListener('click', event => {
  const tab = event.target.closest('.tab');
  if (!tab) return;
  const id = tab.dataset.view;
  if (id === 'mom' || id === 'progress') {
    // Run after the existing study-tabs handler, which replaces the active view.
    queueMicrotask(() => showParentOrProgress(id));
  }
});
const configured = ['apiKey', 'authDomain', 'projectId', 'appId']
  .every((key) => typeof firebaseConfig[key] === 'string' && firebaseConfig[key].trim());

if (!configured) {
  status('Cloud sync is not configured yet. Your progress still saves on this device.');
  if (signInButton) signInButton.disabled = true;
} else {
  const version = '12.4.0';
  status('Cloud connection code loaded · diagnostic v2');
  const base = `https://www.gstatic.com/firebasejs/${version}`;
  try {
    const [appSdk, authSdk, dbSdk] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);
    const app = appSdk.initializeApp(firebaseConfig);
    // Probe Firebase Auth directly to distinguish a rejected key from browser sign-in failures.
    async function checkAuthConfiguration() {
      try {
        const endpoint = 'https://identitytoolkit.googleapis.com/v1/projects?key=' + encodeURIComponent(firebaseConfig.apiKey);
        const response = await fetch(endpoint, {cache:'no-store'});
        const result = await response.json();
        if (!response.ok) {
          const detail = result?.error?.message || ('HTTP ' + response.status);
          status('Firebase Auth configuration check failed: ' + detail + '.');
          return false;
        }
        return true;
      } catch (error) {
        status('Could not contact Firebase Authentication. Check network access and retry.');
        return false;
      }
    }
    status('Firebase app loaded · checking Auth initialization');
    const auth = authSdk.getAuth(app);
    const db = dbSdk.getFirestore(app);
    let networkOperation=Promise.resolve();
    function applyNetwork(){
      networkOperation=networkOperation.catch(()=>{}).then(()=>canSync()?dbSdk.enableNetwork(db):dbSdk.disableNetwork(db));
      return networkOperation;
    }
    if(!canSync())await applyNetwork();
    status('Firebase initialized · ready for Google sign-in');
    // Do not force persistence before the user initiates sign-in: a failed Auth init can block diagnostics.
    // Firebase Auth uses browser-local persistence by default on supported browsers.
    const provider = new authSdk.GoogleAuthProvider();
    let stopListening = null;
    let writeChain = Promise.resolve();
    let pendingWrites = 0;
    let currentUid = null;
    // Firestore disallows arrays directly inside arrays (math problem pairs).
    // Preserve the original application shape with a reversible wire encoding.
    const arrayTag='cloudberryNestedArrayV1';
    function encodeState(value,inArray=false){
      if(Array.isArray(value)){
        const items=value.map(v=>encodeState(v,true));
        return inArray?{[arrayTag]:items}:items;
      }
      if(value&&typeof value==='object'){
        const out={};for(const [k,v] of Object.entries(value))if(v!==undefined)out[k]=encodeState(v,false);return out;
      }
      return value===undefined?null:value;
    }
    function decodeState(value){
      if(Array.isArray(value))return value.map(decodeState);
      if(value&&typeof value==='object'){
        if(Object.keys(value).length===1&&Array.isArray(value[arrayTag]))return value[arrayTag].map(decodeState);
        const out={};for(const [k,v] of Object.entries(value))out[k]=decodeState(v);return out;
      }
      return value;
    }
    // Compact lossless wire format, still a map under the existing security rules.
    async function packState(value){
      const json=JSON.stringify(value),bytes=new TextEncoder().encode(json);
      if(bytes.length<350000)return encodeState(value);
      if(typeof CompressionStream==='undefined')throw Error('Large progress record needs a browser with compression support; original data retained.');
      const zipped=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
      let binary='';for(let i=0;i<zipped.length;i+=8192)binary+=String.fromCharCode(...zipped.subarray(i,i+8192));
      const payload=btoa(binary);
      if(payload.length>850000)throw Error('Compressed record still exceeds safe storage size; original data retained.');
      return {cloudberryPackedV1:payload};
    }
    async function unpackState(value){
      if(!value||typeof value.cloudberryPackedV1!=='string')return decodeState(value);
      const bytes=Uint8Array.from(atob(value.cloudberryPackedV1),c=>c.charCodeAt(0));
      const json=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      return JSON.parse(json);
    }
    const hasActivity = (state) => Boolean(state && (
      (state.sessions || []).length ||
      Object.values(state.tasks || {}).some(Boolean) ||
      Number(state.stars) > 0 ||
      Object.keys(state.mathDaily || {}).length ||
      Object.keys(state.subjectFlow?.dailyMathSets || {}).length ||
      Object.keys(state.mathPracticeAttempts || {}).length ||
      Object.keys(state.gratitude || {}).length ||
      Object.keys(state.gratitudeHistory || {}).length ||
      Object.keys(state.subjectFlow?.done?.math || {}).length ||
      Object.keys(state.subjectFlow?.done?.tg || {}).length ||
      Object.keys(state.subjectFlow?.done?.bju || {}).length ||
      Object.keys(state.bjuAnswers || {}).length ||
      Object.keys(state.learningPassport || {}).length ||
      Object.keys(state.v2Lessons || {}).length ||
      (state.chapterAssessments || []).length ||
      (state.readingLog || []).length ||
      (state.libraryBooks || []).length ||
      Object.keys(state.scienceFair?.answers || {}).length ||
      (state.scienceFair?.trials || []).some(value => value !== '') ||
      state.scienceFair?.dueDate
    ));


    // Migrate gratitude and reading records that were previously only on a student device.
    // Parent view must never merge the parent's local browser data into student work.
    function mergeSubmissions(remote={},local={}) {
      const out={...(remote||{}),...(local||{})};
      for(const [key,value] of Object.entries(remote||{})){
        const mine=local?.[key];
        if(!mine||String(value?.submittedAt||value?.completedAt||'')>String(mine?.submittedAt||mine?.completedAt||''))out[key]=value;
      }
      return out;
    }
    function mergeStudentData(remote, local) {
      const combined = {...local, ...remote};
      combined.curriculumAttempts={...(remote?.curriculumAttempts||{}),...(local?.curriculumAttempts||{})};
      combined.clockmakerChapters={...(remote?.clockmakerChapters||{})};
      for(const [chapter,mine] of Object.entries(local?.clockmakerChapters||{})){
        const theirs=combined.clockmakerChapters[chapter]||{};
        const latest=String(mine.updatedAt||'')>=String(theirs.updatedAt||'')?mine:theirs;
        const finished=[mine.completedAt,theirs.completedAt].filter(Boolean).sort()[0];
        const submitted=String(mine.questionsSubmittedAt||'')>=String(theirs.questionsSubmittedAt||'')?mine:theirs;
        const readAt=[mine.readAt,theirs.readAt].filter(Boolean).sort()[0];
        const reports=[mine,theirs].filter(x=>x.readReportedAt).sort((a,b)=>String(a.readReportedAt).localeCompare(String(b.readReportedAt)));const report=reports[0];
        combined.clockmakerChapters[chapter]={...theirs,...mine,...latest,...(finished?{completedAt:finished}:{}),...(readAt?{readAt}:{}),...(report?{readReportedAt:report.readReportedAt,readOn:reports.find(x=>x.readOn)?.readOn||null}:{}),...(submitted.questionsSubmittedAt?{questionsSubmittedAt:submitted.questionsSubmittedAt,answers:submitted.answers||[]}:{}),audioReachedEnd:!!(mine.audioReachedEnd||theirs.audioReachedEnd)};
      }
      const old = {...(local?.gratitude || {})};
      try {
        for (let i=0; i<localStorage.length; i++) {
          const key=localStorage.key(i);
          if (!/^cloudberry-gratitude-\d{4}-\d{2}-\d{2}$/.test(key||'')) continue;
          const date=key.slice('cloudberry-gratitude-'.length),value=(localStorage.getItem(key)||'').trim();
          if (value && !old[date]) old[date]=value;
        }
      } catch (e) { console.warn('Local gratitude migration unavailable',e); }
      combined.gratitude={...old,...(remote?.gratitude||{})};
      combined.gratitudeHistory={...(local?.gratitudeHistory||{}),...(remote?.gratitudeHistory||{})};
      for (const [day,entry] of Object.entries(local?.gratitudeHistory||{})) {
        const cloud=remote?.gratitudeHistory?.[day];
        if (!cloud || (entry?.savedAt && String(entry.savedAt)>String(cloud.savedAt||''))) {
          combined.gratitudeHistory[day]=entry;
          if (entry?.text) combined.gratitude[day]=entry.text;
        }
      }
      for (const key of ['bjuAnswers','bjuDrafts','mathPracticeAttempts','mathVideosWatched','taskDates','dailyPlanChecks','dailyPlanRoutine','loginDays','learningPassport','v2Lessons']) {
        combined[key]={...(local?.[key]||{}),...(remote?.[key]||{})};
      }
      for(const field of ['dailyPlanRoutine','dailyPlanChecks','taskDates']){combined[field]={};for(const day of new Set([...Object.keys(remote?.[field]||{}),...Object.keys(local?.[field]||{})]))combined[field][day]={...(remote?.[field]?.[day]||{}),...(local?.[field]?.[day]||{})};}
      for(const field of ['mathReasoningCredits','subjectReasoning','recoveredLocalEvidence','bjuMultipleChoice','watchedMovies','writingSubmissions','stories','writingDrafts','storyDrafts'])combined[field]={...(remote?.[field]||{}),...(local?.[field]||{})};
      for(const [idx,entry] of Object.entries(remote?.mathPracticeAttempts||{})){const mine=local?.mathPracticeAttempts?.[idx];if(!mine)continue;combined.mathPracticeAttempts[idx]={...entry,...mine,latest:{...(entry.latest||{}),...(mine.latest||{})},history:[...new Map([...(entry.history||[]),...(mine.history||[])].map(a=>[JSON.stringify(a),a])).values()]};}
      combined.subjectFlow={...(local?.subjectFlow||{}),...(remote?.subjectFlow||{})};
      combined.subjectFlow.done={};
      for (const sub of ['math','tg','bju']) {
        combined.subjectFlow.done[sub]={...(local?.subjectFlow?.done?.[sub]||{}),...(remote?.subjectFlow?.done?.[sub]||{})};
      }
      combined.subjectFlow.dailyMathSets={...(remote?.subjectFlow?.dailyMathSets||{}),...(local?.subjectFlow?.dailyMathSets||{})};
      for (const [key,entry] of Object.entries(remote?.subjectFlow?.dailyMathSets||{})) {
        const mine=local?.subjectFlow?.dailyMathSets?.[key]; if(!mine)continue;
        // The first locked cloud assignment is authoritative; never substitute a local random draft.
        combined.subjectFlow.dailyMathSets[key]=globalThis.CloudberryMathAssignment.merge(entry,mine);
      }
      combined.subjectFlow.mastered={...(remote?.subjectFlow?.mastered||{}),...(local?.subjectFlow?.mastered||{})};
      combined.subjectFlow.practiceGrades={...(local?.subjectFlow?.practiceGrades||{}),...(remote?.subjectFlow?.practiceGrades||{})};
      for (const field of ['readingGrades','readingLog','libraryBooks','chapterAssessments','grades','sessions']) {
        const merged=new Map();
        for (const item of [...(local?.[field]||[]),...(remote?.[field]||[])]) {
          if (!item||typeof item!=='object')continue;
          const key=item.id || (['grades','sessions'].includes(field)?JSON.stringify(item):[item.title||item.chapter,item.date||item.at||'',item.author||''].join('|'));
          merged.set(key,item);
        }
        combined[field]=[...merged.values()];
      }
      for(const field of ['learningPassport','v2Lessons']) combined[field]=mergeSubmissions(remote?.[field],local?.[field]);
      return combined;
    }

    // Explicit additive recovery, serialized with normal saves.
    window.cloudberryRecoveryCloud={
      async merge(candidate){
        requireConnection();
        if(!currentUid||signedInRole!=='student')throw Error('Student account required');
        const uid=currentUid,ref=dbSdk.doc(db,'classrooms','cloudberry','students','gabriella');
        const safe=JSON.parse(JSON.stringify(candidate));
        const allowed=new Set(['subjectFlow','mathPracticeAttempts','bjuAnswers','bjuDrafts','bjuMultipleChoice','dailyPlanRoutine','dailyPlanChecks','taskDates','v2Lessons','learningPassport','grades','chapterAssessments','readingLog','readingGrades','libraryBooks','mathDaily','gratitude','gratitudeHistory','mathReasoningCredits','subjectReasoning','watchedMovies','scienceFair','loginDays','sessions','mathVideosWatched','dailyMathSubmissions','writingSubmissions','stories','writing','writingDrafts','storyDrafts','recoveredLocalEvidence']);
        for(const k of Object.keys(safe))if(!allowed.has(k))delete safe[k];
        const plain=v=>v&&typeof v==='object'&&!Array.isArray(v),clone=v=>JSON.parse(JSON.stringify(v));
        const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':plain(v)?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
        let added=0,conflicts=0,expected=[];
        function fill(remote,local,path=[]){
          if(local===undefined)return remote;
          if(remote===undefined){added++;expected.push([path,local]);return clone(local);}
          if(Array.isArray(remote)&&Array.isArray(local)){
            if(!['history','attempts','grades','chapterAssessments','readingLog','readingGrades','libraryBooks','sessions'].includes(path.at(-1))){if(canonical(remote)!==canonical(local))conflicts++;return remote;}
            const seen=new Set(remote.map(canonical)),out=remote.slice();
            for(const v of local){const k=canonical(v);if(!seen.has(k)){seen.add(k);out.push(v);added++;}}
            if(out.length!==remote.length)expected.push([path,out]);return out;
          }
          if(plain(remote)&&plain(local)){const out={...remote};for(const [k,v] of Object.entries(local)){if(['__proto__','constructor','prototype'].includes(k))continue;out[k]=fill(out[k],v,path.concat(k));}return out;}
          if(canonical(remote)!==canonical(local))conflicts++;return remote;
        }
        pendingWrites++;
        const operation=writeChain.then(async()=>{
          if(uid!==currentUid||signedInRole!=='student')throw Error('Student session changed');
          await dbSdk.runTransaction(db,async tx=>{
            requireConnection();
            added=0;conflicts=0;expected=[];
            const snap=await tx.get(ref),remote=await unpackState(snap.data()?.state||{});
            const next=fill(remote,safe);
            if(uid!==currentUid||signedInRole!=='student')throw Error('Student session changed');
            if(added)tx.set(ref,{state:await packState(next),updatedAt:dbSdk.serverTimestamp()});
          });
          const verified=await unpackState((await dbSdk.getDocFromServer(ref)).data()?.state||{});
          // Verify all intended additions, including records already present on a retry.
          // Map supersets and history reordering are harmless; ordered answer arrays must match.
          function contains(actual,wanted,path=[]){
            if(Array.isArray(wanted)){
              if(!Array.isArray(actual))return false;
              if(['history','attempts','grades','chapterAssessments','readingLog','readingGrades','libraryBooks','sessions'].includes(path.at(-1))){
                const have=new Set(actual.map(canonical));return wanted.every(v=>have.has(canonical(v)));
              }
              return actual.length===wanted.length&&wanted.every((v,i)=>contains(actual[i],v,path.concat(String(i))));
            }
            if(plain(wanted))return plain(actual)&&Object.keys(wanted).every(k=>Object.prototype.hasOwnProperty.call(actual,k)&&contains(actual[k],wanted[k],path.concat(k)));
            return canonical(actual)===canonical(wanted);
          }
          const missing=expected.filter(([path,value])=>!contains(path.reduce((v,k)=>v?.[k],verified),value,path));
          if(missing.length)throw Error('Server verification mismatch in '+missing.map(([path])=>path[0]||'state').filter((x,i,a)=>a.indexOf(x)===i).join(', ')+': '+missing.length+' intended additions not verified. Backup retained.');
          // A repeat merge with no additions is verified only after comparing against current server state.
          let pending=0;
          function verifyCoverage(actual,wanted,path=[]){
            if(actual===undefined){pending++;return;}
            if(plain(wanted)&&plain(actual)){for(const [k,v] of Object.entries(wanted))if(!['__proto__','constructor','prototype'].includes(k))verifyCoverage(actual[k],v,path.concat(k));}
            else if(Array.isArray(wanted)&&Array.isArray(actual)&&['history','attempts','grades','chapterAssessments','readingLog','readingGrades','libraryBooks','sessions'].includes(path.at(-1))&&!contains(actual,wanted,path))pending++;
          }
          verifyCoverage(verified,safe);
          if(pending)throw Error('Server still missing '+pending+' recovery values; backup retained.');
          let localWarning='';
          if(uid===currentUid&&signedInRole==='student')try{window.cloudberryStateApi?.importState(mergeStudentData(verified,window.cloudberryStateApi?.exportState()||{}));}catch(e){localWarning='Cloud records verified, but this browser could not refresh its local copy: '+String(e.message||e);}
          return {added,conflicts,localWarning};
        });
        writeChain=operation.catch(()=>{});
        try{return await operation;}finally{pendingWrites--;}
      }
    };
    signInButton?.addEventListener('click', async () => {
      try {
        requireConnection();
        // Start the popup immediately from the trusted tap/click. Safari may block
        // it if we await a network check before calling signInWithPopup.
        // Do not change Firebase data, auth persistence, or role permissions here.
        status('Opening Google sign-in… If a new window appears, complete sign-in there.');
        try {
          await authSdk.signInWithPopup(auth, provider);
        } catch (popupError) {
          if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(popupError.code)) {
            status('Popup unavailable. Redirecting to Google sign-in…');
            await authSdk.signInWithRedirect(auth, provider);
          } else {
            throw popupError;
          }
        }
      } catch (error) {
        console.error(error);
        const messages = {
          'auth/unauthorized-domain': 'This website is not authorized in Firebase. Add abc929.github.io under Authentication → Settings → Authorized domains.',
          'auth/operation-not-allowed': 'Google sign-in is not enabled in Firebase Authentication → Sign-in method.',
          'auth/popup-closed-by-user': 'Google sign-in was closed before finishing. Tap Connect with Google to try again.',
          'auth/network-request-failed': 'Google sign-in could not reach the network. Check your connection and retry.',
          'auth/invalid-api-key': 'Firebase rejected the app configuration. Please report this error.',
          'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Firebase rejected the app configuration. Please report this error.',
          'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow pop-ups for StudyBuddy, then try again.',
          'auth/web-storage-unsupported': 'This browser is blocking sign-in storage. Enable cookies/site data for StudyBuddy.',
          'auth/unauthorized-continue-uri': 'The Google return URL is not authorized in Firebase.'
        };
        status((messages[error.code] || 'Google sign-in failed.') + ' [Step: Google popup; code: ' + (error.code || 'unknown') + '; details: ' + String(error.message || '').slice(0,180) + ']');
      }
    });
    signOutButton?.addEventListener('click', async () => {
      try {
        await authSdk.signOut(auth);
        status('Signed out. Progress remains saved on this device and in your private cloud profile.');
      } catch (error) {
        console.error(error);
        status('Could not sign out. Please try again.');
      }
    });

    // Test signals live in a separate Firestore document and never touch student state.
    const artCollection=dbSdk.collection(db,'classrooms','cloudberry','students','gabriella','artwork');
    window.cloudberryArtCloud={
      async list(){requireConnection();if(!currentUid||!['student','parent'].includes(signedInRole))throw Error('Sign in first');const snap=await dbSdk.getDocsFromServer(artCollection);return snap.docs.map(d=>d.data());},
      async save(record){requireConnection();if(!currentUid||signedInRole!=='student')throw Error('Student sign-in required');const ref=dbSdk.doc(artCollection,record.id);const existing=await dbSdk.getDocFromServer(ref);if(!existing.exists())await dbSdk.setDoc(ref,record);}
    };
    const testRef = dbSdk.doc(db, 'syncTests', 'cloudberry-parent');
    let signedInRole = null;
    const testStatus = document.getElementById('syncTestStatus');
    const testMessage = message => { if (testStatus) testStatus.textContent = message; };
    document.getElementById('syncTestWrite')?.addEventListener('click', async () => {
      if (!canSync()) { testMessage('Offline: cloud test paused.'); return; }
      if (signedInRole !== 'parent') { testMessage('Parent account required.'); return; }
      try {
        const signal = 'TEST-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        await dbSdk.setDoc(testRef, { signal, sentAt: dbSdk.serverTimestamp(), sentBy: auth.currentUser.uid });
        testMessage('Test signal sent: ' + signal + '. Open Mom’s View on your other device and tap Check test signal.');
      } catch (e) { console.error(e); testMessage('Test failed: permission or connection problem. No schoolwork was changed.'); }
    });
    document.getElementById('syncTestRead')?.addEventListener('click', async () => {
      if (!canSync()) { testMessage('Offline: cloud test paused.'); return; }
      if (signedInRole !== 'parent') { testMessage('Parent account required.'); return; }
      try {
        const snap = await dbSdk.getDocFromServer(testRef);
        testMessage(snap.exists() ? 'Cloud test signal received: ' + snap.data().signal : 'No test signal found yet.');
      } catch (e) { console.error(e); testMessage('Could not read test signal. Check Firestore permissions and connection.'); }
    });
    authSdk.getRedirectResult(auth).catch(error => {
      console.error(error);
      status('Google redirect sign-in failed: ' + (error.code || 'unknown error') + '.');
    });
    let reconnectNeeded=false,connecting=false,retryNeeded=false;
    function mathReady(ready){document.documentElement.dataset.mathDataReady=ready?'yes':'no';window.dispatchEvent(new Event('cloudberry:math-ready'));}
    // Atomic create-or-read on the existing student document, before exposing questions.
    window.cloudberryLockMathAssignment=function(date,idx,candidate){
      if(!canSync())return Promise.reject(Error('Offline: use an existing locked assignment; reconnect to load new work.'));
      if(!currentUid||signedInRole!=='student'||document.documentElement.dataset.mathDataReady!=='yes')return Promise.reject(Error('Student cloud connection is not ready'));
      const uid=currentUid,ref=dbSdk.doc(db,'classrooms','cloudberry','students','gabriella');
      pendingWrites++;
      const task=writeChain.then(()=>dbSdk.runTransaction(db,async tx=>{
          requireConnection();
        if(currentUid!==uid||signedInRole!=='student')throw Error('Student session changed');
        const snap=await tx.get(ref),remote=await unpackState(snap.data()?.state||{}),sets=remote.subjectFlow?.dailyMathSets||{};
        const result=globalThis.CloudberryMathAssignment.lock(sets,date,idx,candidate);
        if(JSON.stringify(sets[result.key])!==JSON.stringify(result.entry)){
          remote.subjectFlow=remote.subjectFlow||{};remote.subjectFlow.dailyMathSets={...sets,[result.key]:result.entry};
          if(currentUid!==uid||signedInRole!=='student')throw Error('Student session changed');
          tx.set(ref,{state:await packState(remote),updatedAt:dbSdk.serverTimestamp()});
        }
        return result;
      }));
      writeChain=task.catch(e=>{console.warn('Math assignment transaction failed',e);});
      return task.finally(()=>{pendingWrites--;});
    };
    async function connect(user){
      if(connecting)return;connecting=true;reconnectNeeded=false;
      if (stopListening) stopListening();
      stopListening = null;
      currentUid = user?.uid || null;
      signedInRole = null;
      document.documentElement.dataset.cloudRole = 'signed-out';
      mathReady(false);
      document.documentElement.dataset.parentDataReady = 'no';
      delete document.documentElement.dataset.parentUpdatedAt;
      setSignedIn(user);
      setParentAccess(false);
      if (!user) {
        connecting=false;
        status('Gabriella signs in with her student Google account; Angela uses her separate parent account.');
        return;
      }
      if(!canSync()){connecting=false;reconnectNeeded=true;status('Offline · connection pending. Keep local schoolwork on this device.');return;}
      status('Checking account permissions…');
      try {
        const accessSnap = await dbSdk.getDoc(dbSdk.doc(db, 'access', user.uid));
        if(currentUid!==user.uid)return;
        const role = accessSnap.exists() ? accessSnap.data()?.role : null;
        if (!['student', 'parent', 'viewer'].includes(role)) {
          status('This Google account has not been assigned a StudyBuddy role. Ask Angela to finish account setup.');
          return;
        }
        signedInRole = role;
        document.documentElement.dataset.cloudRole = role;
        setParentAccess(role === 'parent');
        if(role==='viewer'){status('Viewer connected · lessons only, no student records or submissions.');return;}
        // Await authenticated cloud read before showing dated student work.
        const ref = dbSdk.doc(db, 'classrooms', 'cloudberry', 'students', 'gabriella');
        if (role === 'parent') {
          const parentSnap = await dbSdk.getDocFromServer(ref);
          if(currentUid!==user.uid||signedInRole!=='parent')return;
          document.documentElement.dataset.parentUpdatedAt = parentSnap.data()?.updatedAt?.toDate?.()?.toISOString() || '';
          if (window.cloudberryStateApi?.importState) {
            window.cloudberryStateApi.importState(parentSnap.exists() ? await unpackState(parentSnap.data()?.state || {}) : {});
          }
          document.documentElement.dataset.parentDataReady = 'yes';
          mathReady(true);
          window.dispatchEvent(new Event('cloudberry:parent-connected'));
          showParentOrProgress('mom');
          stopListening = dbSdk.onSnapshot(ref, {includeMetadataChanges:true}, async snap => {
            if(snap.metadata.fromCache){document.documentElement.dataset.parentDataReady='no';mathReady(false);return;}
            document.documentElement.dataset.parentUpdatedAt = snap.data()?.updatedAt?.toDate?.()?.toISOString() || '';
            if (window.cloudberryStateApi?.importState) {
              window.cloudberryStateApi.importState(snap.exists() ? await unpackState(snap.data()?.state || {}) : {});
            }
            document.documentElement.dataset.parentDataReady = 'yes';
            mathReady(true);
            window.dispatchEvent(new Event('cloudberry:parent-connected'));
            status('Parent view connected · read-only progress');
          }, error => { console.error(error); document.documentElement.dataset.parentDataReady='no'; status('Could not load parent view. Check account permissions and Firestore rules.'); });
          return;
        }
        const firstRead = await dbSdk.getDocFromServer(ref);
        if(currentUid!==user.uid||signedInRole!=='student')return;
        requireConnection();
        if (!firstRead.exists()) {
          const local = window.cloudberryStateApi?.exportState?.();
          if (!local) throw new Error('Study progress is not ready.');
          await dbSdk.setDoc(ref, { state: await packState(mergeStudentData({}, local)), updatedAt: dbSdk.serverTimestamp() });
        } else {
          const remote = await unpackState(firstRead.data()?.state);
          const local = window.cloudberryStateApi?.exportState?.();
          if (!hasActivity(remote) && hasActivity(local)) {
            // A blank caregiver-device setup must not erase existing study-device progress.
            await dbSdk.setDoc(ref, { state: await packState(mergeStudentData(remote, local)), updatedAt: dbSdk.serverTimestamp() });
          } else if (remote && window.cloudberryStateApi?.importState) {
            const merged = mergeStudentData(remote, local);
            try{window.cloudberryStateApi.importState(merged);}catch(e){console.warn('Local cache unavailable',e);}
            if (JSON.stringify(merged) !== JSON.stringify(remote)) {
              writeChain=writeChain.then(()=>dbSdk.runTransaction(db,async tx=>{
          requireConnection();
                if(currentUid!==user.uid||signedInRole!=='student')throw Error('Student session changed');
                const latest=await tx.get(ref);
                const next=mergeStudentData(await unpackState(latest.data()?.state||{}),merged);
                tx.set(ref,{state:await packState(next),updatedAt:dbSdk.serverTimestamp()});
              })).catch(error=>{console.error(error);retryNeeded=true;status('Older schoolwork is still on this device; automatic retry pending ('+(error.code||error.message)+').');});
            }
          }
        }
        if (currentUid !== user.uid) return;
        mathReady(true);
        const recordAttendance=()=>{
          if(signedInRole!=='student'||currentUid!==user.uid)return;
          const api=window.cloudberryStateApi,st=api?.exportState?.();if(!st)return;
          const now=new Date(),day=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
          if(st.loginDays?.[day])return;
          st.loginDays={...(st.loginDays||{}),[day]:now.toISOString()};
          try{api.importState(st);}catch(e){console.warn('Local attendance cache unavailable',e);}
          window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:JSON.parse(JSON.stringify(api.exportState()))}));
        };
        recordAttendance();
        document.addEventListener('visibilitychange',()=>{if(!document.hidden)recordAttendance()});
        stopListening = dbSdk.onSnapshot(ref, async (snap) => {
          if (currentUid!==user.uid||signedInRole!=='student'||!snap.exists() || pendingWrites || snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
          const remote = await unpackState(snap.data()?.state);
          const local = window.cloudberryStateApi?.exportState?.();
          if (remote && local && JSON.stringify(remote) !== JSON.stringify(local)) {
            const next=mergeStudentData(remote,local);
            for(const field of ['learningPassport','v2Lessons'])next[field]=mergeSubmissions(remote[field],local[field]);
            try{window.cloudberryStateApi.importState(next);}catch(e){console.warn('Local cache unavailable',e);}
          }
          if(!retryNeeded)status('Synced securely · updates appear on your other signed-in device.');
        }, (error) => {
          console.error(error);
          reconnectNeeded=true;status('Cloud sync interrupted. Reconnecting automatically…');
        });
      } catch (error) {
        console.error(error);
        reconnectNeeded=true;status('Cloud connection interrupted ('+(error.code||error.name||'unknown')+'). Retrying automatically; keep this browser data.');
      }finally{connecting=false;}
    }
    authSdk.onAuthStateChanged(auth,connect);
    function reconnect(){if(reconnectNeeded&&!connecting&&auth.currentUser&&canSync())connect(auth.currentUser);}
    window.addEventListener('online',reconnect);
    window.addEventListener('pageshow',reconnect);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconnect()});
    setInterval(reconnect,30000);
    // Read-only audit from the actual server document, never from local browser state.
    function schoolDay(value){
      if(!value)return '';
      if(/^\d{4}-\d{2}-\d{2}$/.test(String(value)))return String(value);
      const d=new Date(value);if(!Number.isFinite(d.getTime()))return '';
      return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
    }
    function auditState(st,day){
      const rows=[],add=(subject,verified,drafts=0,note='')=>rows.push({subject,verified,drafts,status:verified?'Server evidence present':drafts?'Draft / incomplete evidence':'No dated evidence found',note});
      const math=Object.entries(st.subjectFlow?.dailyMathSets||{}).filter(([k])=>k.startsWith(day+':'));
      const attempts=math.flatMap(([,v])=>(v.attempts||[]).filter(a=>Array.isArray(a.answers)&&a.answers.length>0&&a.answers.every(x=>x.studentAnswer!=null&&String(x.studentAnswer).trim())&&Number.isFinite(a.correct)&&Number.isFinite(a.total)&&a.total>0));
      const legacy=Object.values(st.mathPracticeAttempts||{}).flatMap(v=>(v.history||[]).filter(a=>schoolDay(a.date||a.at)===day&&a.question&&a.studentAnswer!=null&&String(a.studentAnswer).trim()&&typeof a.correct==='boolean'));
      add('Math',attempts.length||legacy.length,math.filter(([,v])=>!(v.attempts||[]).length).length,attempts.length?'Graded attempts: '+attempts.map(a=>a.correct+'/'+a.total).join(', '):legacy.length?'Individual graded answers: '+legacy.length:'');
      const bju=Object.values(st.bjuAnswers||{}).filter(v=>schoolDay(v.submittedAt)===day&&Array.isArray(v.answers)&&v.answers.some(a=>String(a??'').trim()));
      const mc=Object.values(st.bjuMultipleChoice||{}).filter(v=>schoolDay(v.updatedAt)===day&&v.questions?.length&&v.questions.every((q,i)=>v.answers?.[i]?.checked));
      add('BJU Reading',bju.length+mc.length,Object.values(st.bjuDrafts||{}).filter(v=>schoolDay(v.updatedAt||v.savedAt)===day).length,'No-question stories require separate completion review.');
      for(const [subject,prefix] of [['Science','v2Science:'],['Social Studies','v2Civics:'],['Language Explorer','language:']]){
        const entries=Object.entries(st.v2Lessons||{}).filter(([k])=>k.startsWith(prefix)&&k.endsWith(':'+day));
        const submitted=entries.filter(([,v])=>v.submittedAt&&(v.answers?.some(a=>String(a??'').trim())||String(v.reflection||'').trim()));
        add(subject,submitted.length,entries.length-submitted.length);
      }
      add('TGATB',Object.values(st.subjectFlow?.done?.tg||{}).filter(d=>d===day).length,0,'Completion marker only; workbook answers not independently verified.');
      add('Gratitude',st.gratitudeHistory?.[day]?.savedAt&&String(st.gratitudeHistory[day].text||'').trim()?1:0);
      return rows;
    }
    window.cloudberryServerAudit=async(day)=>{
      requireConnection();
      if(!currentUid||!['parent','student'].includes(signedInRole))throw Error('Authorized sign-in required');
      const uid=currentUid,ref=dbSdk.doc(db,'classrooms','cloudberry','students','gabriella');
      const snap=await dbSdk.getDocFromServer(ref);
      if(currentUid!==uid||!['parent','student'].includes(signedInRole))throw Error('Account changed during audit');
      if(!snap.exists()||snap.metadata.fromCache||snap.metadata.hasPendingWrites)throw Error('Server record not verified');
      const state=await unpackState(snap.data()?.state||{});
      return {date:day,checkedAt:new Date().toISOString(),cloudUpdatedAt:snap.data()?.updatedAt?.toDate?.()?.toISOString()||null,rows:auditState(state,day),note:'Evidence counts only; compare with actual assigned work. No evidence does not prove work was not done.'};
    };
    function mountAudit(){
      if(signedInRole!=='parent'||document.getElementById('serverAuditPanel'))return;
      const host=document.getElementById('mom');if(!host)return;
      const el=document.createElement('section');el.id='serverAuditPanel';el.className='card';el.style.margin='12px 0';
      const title=document.createElement('h3');title.textContent='Cloud save verification';el.append(title);
      const date=document.createElement('input');date.type='date';date.value=schoolDay(new Date());el.append(date);
      const button=document.createElement('button');button.type='button';button.textContent='Verify server records';button.className='soft';el.append(button);
      const output=document.createElement('pre');output.style.whiteSpace='pre-wrap';output.style.font='inherit';output.setAttribute('aria-live','polite');el.append(output);
      button.onclick=async()=>{button.disabled=true;output.textContent='Reading Firebase server…';try{const a=await window.cloudberryServerAudit(date.value);output.textContent='Verified server read: '+a.checkedAt+'\nCloud last updated: '+(a.cloudUpdatedAt||'Unknown')+'\n'+a.rows.map(r=>r.subject+': '+r.status+' ('+r.verified+' evidence records) '+r.note).join('\n')+'\n'+a.note;}catch(e){output.textContent='Verification unavailable: '+String(e.message||e);}finally{button.disabled=false;}};
      host.prepend(el);
    }
    window.addEventListener('cloudberry:parent-connected',mountAudit);
    function retryLocalProgress(){
      if (!canSync() || !currentUid || signedInRole !== 'student' || pendingWrites || !retryNeeded) return;
      const snapshot=window.cloudberryStateApi?.exportState?.();
      if(snapshot)window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:snapshot}));
    }
    window.addEventListener('online',retryLocalProgress);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryLocalProgress()});
    setInterval(retryLocalProgress,60000);
    let saveVersion=0;
    window.addEventListener('cloudberry:connection', async ()=>{
      if(!canSync())status('Offline · cloud syncing paused; device data retained.');
      try{await applyNetwork();if(canSync()){reconnect();retryLocalProgress();}}catch(e){console.warn('Connection transition failed',e);}
    });
    // Reconcile a connection change that may have happened while the SDK was loading.
    applyNetwork().catch(e=>console.warn('Initial connection reconciliation failed',e));
    window.addEventListener('cloudberry:save', (event) => {
      // Only the signed-in STUDENT can write the Gabriella document. Tab visibility is not an authorization signal.
      if (!currentUid || signedInRole !== 'student' || !event.detail) return;
      retryNeeded = true;
      const version=++saveVersion;
      if(!canSync()){status('Offline · cloud save pending. Keep this device data.');return;}
      const uid = currentUid;
      const ref = dbSdk.doc(db, 'classrooms', 'cloudberry', 'students', 'gabriella');
      const snapshot = JSON.parse(JSON.stringify(event.detail));
      pendingWrites++;
      writeChain = writeChain.then(() => {
        if (currentUid !== uid||signedInRole!=='student') throw Error('Student session changed');
        requireConnection();
        status('Saving progress securely…');
        return dbSdk.runTransaction(db, async tx => {
          requireConnection();
          const latest=await tx.get(ref);
          const remote=await unpackState(latest.data()?.state||{});
          const next=mergeStudentData(remote,snapshot);
          // Preserve independently submitted V2 records; newer submission wins on the same key.
          for(const field of ['learningPassport','v2Lessons']){
            next[field]={...(remote[field]||{}),...(snapshot[field]||{})};
            for(const [key,value] of Object.entries(remote[field]||{})){
              const mine=snapshot[field]?.[key];
              if(!mine||String(value?.submittedAt||value?.completedAt||'')>String(mine?.submittedAt||mine?.completedAt||''))next[field][key]=value;
            }
          }
          if(currentUid!==uid||signedInRole!=='student')throw Error('Student session changed during save');
          requireConnection();
          tx.set(ref,{state:await packState(next),updatedAt:dbSdk.serverTimestamp()});
        });
      }).then(() => {
        if (currentUid === uid && signedInRole==='student' && version===saveVersion) { retryNeeded=false; status(canSync()?'Saved securely · updates appear on your other signed-in device.':'Cloud acknowledged previous save · offline now.'); }
      }).catch((error) => {
        console.error(error);
        if (currentUid === uid) { retryNeeded=true; status('Cloud save failed ('+(error.code||'unknown')+'): '+String(error.message||'').slice(0,180)+'. Local progress retained.'); }
      }).finally(() => { pendingWrites--; });
    });
  } catch (error) {
    console.error(error);
    status('Firebase initialization failed: ' + (error.code || 'unknown') + ' · ' + String(error.message || '').slice(0,200) + '. Local saving still works.');
    if (signInButton) signInButton.disabled = true;
  }
}
