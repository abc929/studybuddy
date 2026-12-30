/* Optional wellness tools. Intentionally separate from schoolwork, grades,
 * notifications, audits, Firebase, local storage and snapshots. */
(function () {
  'use strict';
  const doc = document, root = doc.documentElement;
  const student = () => root.dataset.cloudRole === 'student';
  const dateKey = () => new Intl.DateTimeFormat('en-CA', {
    timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit'
  }).format(new Date());
  const today = doc.getElementById('today'), mom = doc.getElementById('mom');
  if (!today || doc.getElementById('cloudberryWellness')) return;

  const style = doc.createElement('style');
  style.textContent = '#cloudberryWellness[hidden],#cloudberryWellnessParent[hidden]{display:none!important}'+
    '#cloudberryWellness{background:#f3f9f4;border-color:#b9d5c0}'+
    '#cloudberryWellness .wellness-part{border-top:1px solid #cdded1;padding:14px 0;margin:4px 0}'+
    '#cloudberryWellness .wellness-part:last-child{padding-bottom:0}'+
    '#cloudberryWellness .wellness-actions{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}'+
    '#cloudberryWellness button{min-height:44px}'+
    '#cloudberryWellness button[aria-pressed="true"]{background:#d8eadb;border:2px solid #416b4d}'+
    '#cloudberryWellness .wellness-timer{font-size:1.5rem;font-weight:750;font-variant-numeric:tabular-nums}'+
    '#cloudberryWellness p{margin:8px 0}';
  doc.head.append(style);
  function el(tag, text, className) {
    const node = doc.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(text, fn, primary = false) {
    const b = el('button', text, primary ? 'primary' : 'soft');
    b.type = 'button';
    b.addEventListener('click', () => { if (student()) fn(); });
    return b;
  }
  function status(id) {
    const p = el('p', '', 'muted');
    p.id = id; p.setAttribute('role','status');
    return p;
  }
  const card = el('section', '', 'section card');
  card.id = 'cloudberryWellness'; card.hidden = true;
  card.append(el('h2','💚 My wellness corner'),
    el('p','Take a moment for yourself. These are optional; nothing here affects your schoolwork or grades.'),
    el('p','Your answers stay on this screen while it is open. They are not saved or sent to Mom; you can choose to talk with her.','muted'));

  const morning = el('section','','wellness-part');
  morning.append(el('h3','Before school · how am I feeling?'),
    el('p','Choose what feels closest, or skip. All feelings are okay.'));
  const choices = el('div','','wellness-actions'), response = status('wellnessCheckInResponse');
  const options = [
    ['😊 Good','I’m glad you’re feeling good. What is one thing you’re looking forward to today?'],
    ['😟 Worried','Try naming one worry to yourself. Take a slow breath and ask a trusted grown-up for help if you need it.'],
    ['😤 Frustrated','Pause for a moment. You can ask for space or help, then try one small step.'],
    ['😴 Tired','Get comfortable, have some water if you want, and start with a small step. Let a grown-up know if you feel unwell.'],
    ['😕 Not sure','You don’t have to find the right word. Notice how you feel and give yourself time.']
  ];
  const moodButtons = options.map(([label,message]) => {
    const b = button(label, () => {
      moodButtons.forEach(n => n.setAttribute('aria-pressed',String(n === b)));
      response.textContent = message;
    });
    b.setAttribute('aria-pressed','false'); choices.append(b); return b;
  });
  function clearMood(){ moodButtons.forEach(b=>b.setAttribute('aria-pressed','false'));response.textContent=''; }
  choices.append(button('Skip / clear',clearMood));
  morning.append(choices,response,el('p','If something is bothering you or you do not feel safe, tell Mom or another trusted grown-up.','muted'));

  const breaks = el('section','','wellness-part');
  breaks.append(el('h3','Between subjects · focus and reset'),
    el('p','Try one small learning task, then take a short break. Choose a timer or take a break without one.'));
  const timerDisplay = el('p','Ready when you are.','wellness-timer');
  timerDisplay.id='wellnessTimerDisplay'; timerDisplay.setAttribute('role','timer');
  const timerStatus=status('wellnessTimerStatus'), actions=el('div','','wellness-actions');
  let interval=null, deadline=0, mode='', stop, lastDay=dateKey(), lastRole=root.dataset.cloudRole;
  function resetTimer(message=''){
    if(interval!==null) clearInterval(interval);
    interval=null; deadline=0; mode=''; timerDisplay.textContent='Ready when you are.';
    timerStatus.textContent=message; if(stop)stop.disabled=true;
  }
  function tick(){
    if (!student() || dateKey()!==lastDay) { refresh(); return; }
    if(!deadline)return;
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    timerDisplay.textContent=mode+' · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    if(left===0){
      const message=mode==='Focus'?'Nice effort! Take a movement break or choose what feels right.':'Break finished. Take a sip of water or return to your next task when ready.';
      resetTimer(message);
    }
  }
  function start(label,mins){
    refresh(); resetTimer();
    mode=label; deadline=Date.now()+mins*60*1000; stop.disabled=false;
    timerStatus.textContent=label==='Focus'?'Pick one manageable task. You can stop anytime.':'Stretch, dance to a song, walk around, or rest if you need to.';
    tick(); interval=setInterval(tick,250);
  }
  actions.append(button('Start 20-min focus',()=>start('Focus',20),true),
    button('Start 3-min movement break',()=>start('Movement',3)));
  stop=button('Stop timer',()=>resetTimer('Timer stopped. You can switch activities whenever you need.')); stop.disabled=true;
  actions.append(stop);
  breaks.append(timerDisplay,actions,timerStatus,el('p','After school: choose something you enjoy — singing, dancing, walking, drawing or quiet time.','muted'));

  const evening=el('section','','wellness-part');
  evening.append(el('h3','Evening · five-minute reflection'),
    el('p','At bedtime or after your day ends, think about these questions, talk with Mom, or use a private notebook. There is no right answer.'));
  const questions=el('ul');
  for(const q of ['What is one thing I’m proud of today?','When did I feel upset, worried or frustrated? What helped, or what might help next time?','What would I like help with tomorrow?'])questions.append(el('li',q));
  const reflectionStatus=status('wellnessReflectionStatus');
  evening.append(questions,button('I took a moment to reflect',()=>{reflectionStatus.textContent='Thank you for taking time for yourself. Rest well.';}),reflectionStatus);
  card.append(morning,breaks,evening);
  const plan=doc.getElementById('dailyLessonPlan');
  if(plan&&today.contains(plan))plan.before(card); else today.prepend(card);

  let guide=null;
  if(mom){
    guide=el('section','','section card');guide.id='cloudberryWellnessParent';guide.hidden=true;
    guide.append(el('h2','💚 Supporting emotional wellness'),
      el('p','A suggested routine for school days: a brief check-in before 11:00, a short break between subjects, enjoyable movement or art after school, and a calm evening reflection.'),
      el('p','Ask: “How are you feeling?” “What would help?” and “What are you proud of?” Listen first; validate the feeling while keeping clear boundaries around behavior.'),
      el('p','The student wellness tools are optional and private during the open session. No mood selections, timer activity or reflection responses are recorded, scored, synced or included in the assignment audit. Ask her what she wants to share.'));
    mom.append(guide);
  }
  function refresh(){
    const day=dateKey(),role=root.dataset.cloudRole;
    if(day!==lastDay||role!==lastRole){
      lastDay=day;lastRole=role;clearMood();resetTimer();reflectionStatus.textContent='';
    }
    card.hidden=!student();
    if(guide)guide.hidden=role!=='parent';
  }
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['data-cloud-role']});
  doc.addEventListener('visibilitychange',()=>{refresh();if(!doc.hidden)tick();});
  window.addEventListener('pageshow',()=>{refresh();tick();});
  setInterval(refresh,15000);
  refresh();
})();
