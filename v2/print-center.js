/* Parent-only print center. Original supplemental worksheets; no student data leaves the app. */
(function(){
'use strict';
const mom=document.getElementById('mom'),root=document.documentElement;if(!mom)return;
const panel=document.createElement('section');panel.className='card section';panel.id='v2PrintCenter';mom.append(panel);
const words=['ELECTION','VOTER','BALLOT','SENATOR','CONGRESS','CAPITOL','CANDIDATE','STATE','LAWS','REPRESENT'];
function puzzle(){
 const n=16,g=Array.from({length:n},()=>Array(n).fill('')),placed=[];
 const dirs=[[0,1],[1,0],[1,1],[-1,1],[0,-1],[1,-1]];
 let seed=14122026;const rand=m=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%m;};
 for(const w of words.slice().sort((a,b)=>b.length-a.length)){
  const choices=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++)for(const [dr,dc] of dirs){const cells=[...w].map((_,i)=>[r+i*dr,c+i*dc]);if(cells.every(([y,x],i)=>y>=0&&x>=0&&y<n&&x<n&&(!g[y][x]||g[y][x]===w[i])))choices.push(cells);}
  if(!choices.length)throw Error('Could not place '+w);const cells=choices[rand(choices.length)];cells.forEach(([r,c],i)=>g[r][c]=w[i]);placed.push({word:w,cells});
 }
 for(const row of g)for(let j=0;j<n;j++)if(!row[j])row[j]='ABCDEFGHIJKLMNOPQRSTUVWXYZ'[rand(26)];
 for(const p of placed)if(p.cells.map(([r,c])=>g[r][c]).join('')!==p.word)throw Error('Puzzle validation failed');
 return {g,placed};
}
const p=puzzle(), keys=new Set(p.placed.flatMap(x=>x.cells.map(([r,c])=>r+':'+c)));
const grid=answer=>'<table class="puzzle">'+p.g.map((row,r)=>'<tr>'+row.map((c,i)=>'<td'+(answer&&keys.has(r+':'+i)?' class="hit"':'')+'>'+c+'</td>').join('')+'</tr>').join('')+'</table>';
const star='M0 -5 L1.5 -1.6 L5 -1.6 L2 .7 L3.1 4.5 L0 2.2 L-3.1 4.5 L-2 .7 L-5 -1.6 L-1.5 -1.6 Z';
let flag='<svg viewBox="0 0 380 200" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:550px" fill="white" stroke="black" stroke-width=".65">';
for(let i=0;i<13;i++)flag+='<rect x="0" y="'+(i*200/13)+'" width="380" height="'+(200/13)+'"/>';
flag+='<rect width="152" height="'+(200*7/13)+'"/>';
for(let r=0;r<9;r++)for(let c=0;c<(r%2?5:6);c++)flag+='<path transform="translate('+(12+c*25+(r%2)*12.5)+' '+(7+r*11.7)+')" d="'+star+'"/>';
flag+='</svg>';
const sheets=[
{id:'wordsearch',title:'Government vocabulary word search',date:'Dec 14–15',body:'<p>Review the meaning of each word, then find it in the grid. Words may go across, down or diagonally, forwards or backwards.</p>'+grid(false)+'<p class="words">'+words.join(' · ')+'</p><p>Choose two words and explain their meaning:</p><div class="lines"></div>',key:'<h2>Word search answer key</h2>'+grid(true)},
{id:'flag',title:'American flag and the original colonies',date:'Dec 18',body:flag+'<p>Color the stripes red and white, starting with red at the top. Color the upper-left background blue and leave the stars white.</p><p>What do the 50 stars represent? ________________________</p><p>What do the 13 stripes represent? ______________________</p><h2>The original 13 colonies</h2><p>New Hampshire · Massachusetts · Rhode Island · Connecticut · New York · New Jersey · Pennsylvania · Delaware · Maryland · Virginia · North Carolina · South Carolina · Georgia</p><p>Circle the colony that became your home state. What was a colony?</p><div class="lines"></div>',key:'<p>50 states; 13 original colonies; Maryland; a territory governed by another country. Indigenous peoples lived in North America before European colonization.</p>'},
{id:'science',title:'Roots and soil: draw and explain',date:'Dec 14–16',body:'<p>Soil erosion happens when wind or water carries soil away. Roots can help hold soil in place.</p><div class="draw"><b>Draw bare soil here.</b></div><div class="draw"><b>Draw soil with plants and roots here.</b></div><p>Predict which surface would lose more soil in the rain. Explain why.</p><div class="lines"></div><p>Optional with adult supervision: compare equal amounts of soil, water and slope in two trays, one with grass and one bare. Observe and record what happens. Do not invent results.</p>',key:'<p>Prediction: bare soil generally loses more soil because roots and plant cover help reduce erosion. Actual observations depend on the test.</p>'}
];
const style='@page{size:letter;margin:.55in}body{font:16px Arial,sans-serif;color:#111;margin:0}h1{font-size:24px}h2{font-size:19px}p{line-height:1.4}table.puzzle{border-collapse:collapse;margin:15px auto}td{border:1px solid #aaa;text-align:center;width:25px;height:25px;font: bold 16px monospace}.hit{background:#ccc!important;print-color-adjust:exact}.words{line-height:1.8}.lines{height:78px;background:repeating-linear-gradient(white 0 24px,#999 25px,white 26px)}.draw{height:155px;border:1px solid #555;margin:10px 0;padding:8px}.sheet{break-after:page}.sheet:last-child{break-after:auto}';
function print(items,answer=false){const win=window.open('','_blank');if(!win){alert('Allow pop-ups to open the printable pages.');return;}win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Cloudberry printable activities</title><style>'+style+'</style></head><body>'+items.map(s=>'<section class="sheet"><h1>'+s.title+(answer?' — Parent key':'')+'</h1>'+(answer?'':'<p>Name: _____________________ Date: __________</p>')+(answer?s.key:s.body)+'</section>').join('')+'</body></html>');win.document.close();win.focus();win.print();}
const make=(t,s)=>{const e=document.createElement(t);e.textContent=s;return e};
function render(){panel.replaceChildren();if(root.dataset.cloudRole!=='parent')return;panel.append(make('h2','🖨️ Print for Gabriella'),make('p','December 14–18 · Supplemental, ink-friendly US Letter worksheets. Answer keys print separately.'));let done={};try{done=JSON.parse(localStorage.getItem('v2PrintStatus')||'{}')}catch(e){}for(const s of sheets){const row=make('div','');row.className='task';const check=make('input','');check.type='checkbox';check.checked=!!done[s.id];check.setAttribute('aria-label','Mark '+s.title+' printed');check.onchange=()=>{done[s.id]=check.checked;localStorage.setItem('v2PrintStatus',JSON.stringify(done));};const b=make('button','Print');b.type='button';b.onclick=()=>print([s]);row.append(check,make('span',s.date+' · '+s.title),b);panel.append(row);}for(const [label,fn] of [['Print all student pages',()=>print(sheets)],['Print parent answer keys',()=>print(sheets,true)]]){const b=make('button',label);b.type='button';b.onclick=fn;panel.append(b);}}
new MutationObserver(render).observe(root,{attributes:true,attributeFilter:['data-cloud-role']});render();
})();