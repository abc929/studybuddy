/* V2 Learning Passport: completion records use the existing authenticated student state. */
(function(){
'use strict';
const root=document.documentElement, social=document.getElementById('social-tab'), mom=document.getElementById('mom');
if(!social||!mom)return;
const trip={id:'2026-12-capitol',date:'2026-12-18',country:'United States',place:'Washington, D.C.',title:'Explore the U.S. Capitol',category:'Civic Explorer',url:'https://www.visitthecapitol.gov/education-resource/video-tour-capitol',questions:['What do the 50 stars and 13 stripes on the U.S. flag represent?','What is the Capitol, and who works there?','Name one thing you saw during the video tour.','If your community needed help, what would you want your elected representative to know?']};
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const student=make('section');student.id='learningPassport';student.className='card section';social.append(student);
const parent=make('section');parent.className='card section';parent.id='parentPassport';mom.append(parent);
const dateKey=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
function records(){return window.cloudberryStateApi?.exportState()?.learningPassport||{};}
function summary(panel,rows){
 const heading=make('h2','🌍 Cloudberry Learning Passport');panel.append(heading);
 panel.append(make('p',new Set(rows.map(r=>r.country)).size+' countries explored · '+rows.length+' field trips · '+rows.length+' stamps'));
 for(const r of rows){const box=make('details');box.append(make('summary','🏛️ '+r.category+' — '+r.place+' · '+String(r.completedAt).slice(0,10)));(r.questions||[]).forEach((q,i)=>box.append(make('p',q),make('p',r.responses?.[i]||'')));panel.append(box);}
}
function render(){
 const role=root.dataset.cloudRole, ready=root.dataset.parentDataReady==='yes';
 const rows=Object.values(records()).filter(r=>r&&r.completedAt&&r.country);
 student.replaceChildren();parent.replaceChildren();student.hidden=role!=='student'||dateKey()<trip.date;
 if(role==='parent'){
  if(!ready){parent.append(make('p','Sign in and wait for verified passport records.'));return;}
  summary(parent,rows);parent.append(make('p',rows.some(r=>r.completedAt.startsWith(dateKey().slice(0,7)))?'Monthly field trip recorded.':'No completed field trip recorded for this month.'));
  parent.append(make('p','December planned excursion: '+trip.title+' — December 18. Civics connection; TGATB country sequence still needs verification.'));
  return;
 }
 if(role!=='student'){student.append(make('p','Sign in with your student account to open your passport.'));return;}
 summary(student,rows);
 student.append(make('h3','🇺🇸 '+trip.title),make('p','Friday, December 18 · Civic Explorer')); const flag=make('section');flag.className='notice';flag.append(make('h3','🇺🇸 Flag Explorer'),make('p','A flag is a symbol that represents a country or community. The United States flag has 50 stars for the 50 states and 13 stripes for the original 13 colonies. A colony was a settlement controlled by another country. These colonies became the first states. Can you draw the flag and explain why the numbers matter?'));const source=make('a','Learn more about the flag');source.href='https://www.usa.gov/flag';source.target='_blank';source.rel='noopener noreferrer';flag.append(source);student.append(flag);
 if(records()[trip.id]?.completedAt){student.append(make('p','Stamp earned! Your reflections are saved.'));return;}
 if(dateKey()<trip.date){student.append(make('p','The Capitol virtual field trip opens December 18. Your regular Social Studies lesson is above.'));return;}
 student.append(make('p','The Capitol is a building in Washington, D.C., where Congress meets to discuss and vote on proposed laws. A proposed law is called a bill. Congress includes the Senate and House of Representatives. As you watch, imagine visiting the building yourself.'));
 const link=make('a','Watch the official Capitol video tour');link.href=trip.url;link.target='_blank';link.rel='noopener noreferrer';student.append(link);
 const form=make('form');const inputs=trip.questions.map(q=>{const l=make('label',q);l.style.display='block';const t=make('textarea');t.required=true;t.minLength=5;t.maxLength=1000;t.style.width='100%';l.append(t);form.append(l);return t;});
 const confirm=make('input');confirm.type='checkbox';confirm.required=true;const l=make('label',' I watched the tour and answered the questions myself.');l.prepend(confirm);form.append(l);
 const button=make('button','Submit reflection and earn stamp');button.className='primary';button.type='submit';form.append(button);
 form.onsubmit=e=>{e.preventDefault();if(root.dataset.cloudRole!=='student'||!confirm.checked||inputs.some(t=>t.value.trim().length<5))return;const api=window.cloudberryStateApi;if(!api)return;const state=api.exportState();state.learningPassport={...(state.learningPassport||{}),[trip.id]:{id:trip.id,country:trip.country,place:trip.place,category:trip.category,title:trip.title,questions:trip.questions,responses:inputs.map(t=>t.value.trim()),completedAt:new Date().toISOString()}};api.importState(state);window.dispatchEvent(new CustomEvent('cloudberry:save',{detail:JSON.parse(JSON.stringify(api.exportState()))}));};student.append(form);
}
for(const event of ['cloudberry:parent-connected','cloudberry:remote-update'])window.addEventListener(event,render);
new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-cloud-role','data-parent-data-ready']});render();
})();