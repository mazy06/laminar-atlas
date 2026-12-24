'use strict';
const $=i=>document.getElementById(i),q=new URLSearchParams(location.search),html=document.documentElement,en=q.get('lang')==='en',L=(f,e)=>en?e:f;
html.lang=L('fr','en');html.dataset.theme='light'/* Le nouveau site est clair uniquement et n'expose plus la bascule : l'écran ne suit donc ni le thème du système ni une préférence enregistrée. */;
const N=(n,d=0)=>Number(n).toLocaleString(L('fr-FR','en-GB'),{maximumFractionDigits:d}),sum=(a,k)=>a.reduce((s,t)=>s+t[k],0),clamp=(x,l,h)=>Math.max(l,Math.min(x,h)),options=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}" ${String(v)===k?'selected':''}>${t}</option>`).join('');
// Un champ ne s'ouvre que si ses transcrits sont embarqués : sans eux le
// visualiseur renvoie 404. ouvrables.json dit lesquels le sont ; les autres
// restent listés mais éteints, plutôt que de mener à un écran vide.
let ouvrables=null;
const champOuvrable=k=>!ouvrables||ouvrables.has(k);
// Le selecteur du visualiseur offre ce que la galerie offre : les fenetres
// Xenium et les amas CosMx. Un amas sans transcrits y figure, eteint.
function optionsAmas(g,sel){
 return `<optgroup label="CosMx">`+g.map((a,i)=>{
  const ouvrable=!amasArn||amasArn.has(i),un=a.fovs.length===1;
  const t=slide+' '+a.slide+' \u00b7 '+(un?field:L('Champs','Fields'))+' '+a.fovs.join('/');
  return `<option value="c:${i}" ${sel==='c:'+i?'selected':''} ${ouvrable?'':'disabled'}>${t}${ouvrable?'':L(' \u00b7 \u00e0 venir',' \u00b7 pending')}</option>`
 }).join('')+`</optgroup>`
}
// Une valeur de selecteur mene soit a une fenetre Xenium, soit a un amas.
const allerVers=v=>location.assign(windows2D[v]?sectionUrl(v,forecasts.params(false)):'./'+url('',{coupe:v}));
const optionsChamp=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}" ${String(v)===k?'selected':''} ${champOuvrable(k)?'':'disabled'}>${t}${champOuvrable(k)?'':L(' · à venir',' · pending')}</option>`).join('');
const palette=['#8994a8','#d36a52','#508ed7','#e7b345'],names=[L('Autres','Other'),'PanCK '+L('élevé','high'),L('Immunitaire','Immune'),L('Fibroblastique','Fibroblast-like')],statusNames={encoded:L('Encodé','Encoded'),pending:L('Retenu en attente','Selected, pending'),other:L('Non retenu','Not selected')},marks={encoded:'✓',pending:'◷',other:'○'};
const dot=c=>`<i class="dot" style="background:${c}"></i>`,slide=L('Lame','Slide'),field=L('Champ','Field'),title=L('Jeu de données · coupes','Dataset · sections'),gallery=$('gallery'),stage=$('stage'),nav=$('nav');
const typeLegend=names.map((n,i)=>`<span>${dot(palette[i])}${n}</span>`).join(''),relative=L('Profils cellulaires · estimation à partir des intensités PanCK, CD45, CD3 et des ARN selon la règle choisie. Ces catégories ne constituent pas un diagnostic histologique.','Cell profiles · estimate based on PanCK, CD45, CD3 intensities and RNA according to the selected rule. These categories are not a histological diagnosis.');
let densityOn=true;let rows=[],all=[],map={},flag,timeout,viewer=null;
function toast(t){$('toast').textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',4500)}
function url(key,conf={}){const u=new URLSearchParams({lang:html.lang,theme:html.dataset.theme});if(key)u.set('field',key);for(const [k,v]of Object.entries(conf))if(v!=null)u.set(k,v);return '?'+u}
function topNav(extra=''){
 nav.innerHTML=`<a class="brand" title="Succinylation Atlas" href="../etude-v1.html${url('')}#dvEntry"><svg viewBox="0 0 240 90" width="240" aria-hidden="true"><g fill="var(--paper)" stroke-width="2"><path d="M36 58 157 39 205 63 84 83Z" stroke="var(--warm)"/><path d="M36 42 157 23 205 47 84 67Z" stroke="var(--accent)"/><path d="M36 26 157 7 205 31 84 51Z" stroke="var(--stroke)"/></g></svg><span>Succinylation Atlas</span></a>${extra}<span class="end"></span><select id="viewerlang" aria-label="${L('Langue','Language')}">${options({fr:'FR',en:'EN'},html.lang)}</select><button id="theme" type="button"></button>`;
 function caption(){$('theme').textContent=html.dataset.theme==='dark'?L('☼ Clair','☼ Light'):L('◐ Sombre','◐ Dark')}
 caption();$('viewerlang').onchange=e=>{const u=new URL(location);u.searchParams.set('lang',e.target.value);location.replace(u)};
 $('theme').onclick=()=>{html.dataset.theme=html.dataset.theme==='dark'?'light':'dark';localStorage.cosmxTheme=html.dataset.theme;caption();const u=new URL(location);u.searchParams.set('theme',html.dataset.theme);history.replaceState(null,'',u);if($('back'))$('back').href='./'+url('')+(q.has('section')?'#xenium':'#cosmx');if($('openGuide'))$('openGuide').href=guideUrl(q.get('section'));if(viewer)viewer.redraw();else{drawMaps();for(const [i,t] of Object.keys(windows2D).entries())document.querySelectorAll('.windowLink')[i].href=sectionUrl(t)}};
}
const metrics={fov:field,cells:L('Cellules','Cells'),rna:L('Transcrits','Transcripts'),act:L('ACTA2 assignés','Assigned ACTA2'),zones:L('Zones retenues','Selected regions'),...Object.fromEntries(names.map((s,i)=>['t'+i,s+' (%)']))};
function metric(r,k){return k.startsWith('t')?100*r.types[+k[1]]/r.cells:r[k]}
let windows2D={};
const xeniumTitle=k=>k==='10x'?L('10x · Référence','10x · Reference'):k+' · '+L('Vérone','Verona');
const sectionUrl=(k,opts={})=>'./'+url('',{section:k,...opts});
const guideUrl=k=>'../etude-v1.html'+url('',{coupe:k})+'#atlas';
function datasetHead(){
 const sets=Object.values(windows2D);
 return `<div class="catalogHead"><div class="kicker">${L('Pancréas tumoral','Pancreatic cancer')} &nbsp; / &nbsp; ${L('Données spatiales','Spatial data')}</div>
 <h1>${L('Atlas des coupes','Tissue atlas')}</h1>
 <div class="collectionNav"><a class="explore" href="${labURL('xenium')}">${labTitle} ↗</a><a href="#xenium">Xenium <span>05</span></a><a href="#cosmx">CosMx <span>${rows.length}</span></a></div></div>
 <section id="xenium" class="collection"><div class="groupHeading"><h2>Xenium</h2><p>${L('5 fenêtres de 4,47 mm² chacune','5 windows of 4.47 mm² each')} · ${N(sum(sets,'cells'))} ${L('cellules','cells')} · ${N(sum(sets,'encoded'))} ${L('transcrits encodés','encoded transcripts')}</p></div>
 <div class="windows">${sets.map(o=>`<a class="windowLink" href="${sectionUrl(o.id)}"><img src="./xenium/${o.id}.png" width="384" height="410" alt=""><b>${xeniumTitle(o.id)} <span aria-hidden="true">↗</span></b><small>${N(o.cells)} ${L('cellules','cells')}<br>${N(o.encoded)} ${L('transcrits encodés','encoded transcripts')}</small></a>`).join('')}</div>
 <p class="hint">${L('Couleurs Laminar par cellule. Ouvrez une coupe pour comparer le champ aux annotations de référence (10x) ou aux profils estimés à partir des ARN (Vérone).','Laminar colors per cell. Open a section to compare the field with reference labels (10x) or RNA-based profile estimates (Verona).')}</p></section>`
}
function sectionOptions(k){
 return `<optgroup label="Xenium">${options(Object.fromEntries(Object.keys(windows2D).map(t=>[t,xeniumTitle(t)])),k)}</optgroup>`
}
function allChoices(labelField,k){
 return `<optgroup label="CosMx">${optionsChamp(labelField(),k)}</optgroup>${sectionOptions(k)}`
}
// Shared viewing controls. Data engines only supply the camera and available layers.
const magnifications=()=>[L('Vue entière','Overview'),L('Compartiment','Compartment'),L('Niche','Niche'),L('Cellules','Cells'),L('Transcrits','Transcripts')];
const stages=['bins32','bins16','bins8','cells','tx'];
const tabTitles={view:L('Vue','View'),layers:L('Couches','Layers'),section:L('Coupe','Section'),cell:L('Cellule','Cell')};
function viewerNav(key,choices,other=''){
 const previous=L('Précédent','Previous'),next=L('Suivant','Next');
 topNav(`<a href="./${url('')}#${windows2D[key]?'xenium':'cosmx'}" id="back">${L('Coupes','Sections')}</a>
 <div class="picker"><button id="prev" aria-label="${previous}" title="${previous}">‹</button><select id="choose" aria-label="${L('Sélection de la coupe','Section picker')}">${choices}</select>
 <button id="next" aria-label="${next}" title="${next}">›</button></div>${other}`);
 $('choose').value=key;
 nav.querySelector('.brand span').textContent=L('Atlas des coupes','Tissue atlas')
}
function workspaceTools(){
 const button=(id,t,label=t)=>`<button type="button" id="${id}" aria-label="${label}" title="${label}">${t}</button>`;
 return `<div id="bar" class="tools">${button('returnCell',L('← Revenir à la coupe','← Back to section'))}<div class="duo">${button('d2','2D')}${button('d3','3D')}</div>${button('minus','−',L('Dézoomer','Zoom out'))}${button('plus','+',L('Zoomer','Zoom in'))}${button('fit',L('Recentrer','Fit'))}<i class="sep"></i>${button('measure',L('Règle','Ruler'))}${button('lasso','Lasso') }${button('explode',L('Éclater','Explode'))}${button('slice',L('Couper','Slice'))}<span id="fieldInfo" class="end hint"></span>${button('png','PNG',L('Exporter la vue PNG','Export PNG'))}</div>`
}
function viewerTabs(){
 return `<div class="tabs">${Object.entries(tabTitles).map(([v,n])=>`<button type="button" id="tab_${v}">${n}</button>`).join('')}</div>`
}
function viewSurface(){
 return `<div id="canvasArea"><div id="panes"></div><div class="scaleRail" role="group" aria-label="${L('Échelle d’observation','Viewing scale')}">${magnifications().map((n,i)=>`<button type="button" data-level="${i}">${n}</button>`).join('')}</div><div class="foot"><span id="hint"></span><span id="zoomRead"></span></div></div>`
}
function markLevel(level){
 const rail=stage.querySelector('.scaleRail');if(+rail.dataset.index===level)return;
 rail.dataset.index=level;
 for(const el of rail.children)el.setAttribute('aria-pressed',+el.dataset.level===level)
}
function splitButton(){
 return `<button type="button" id="splitField" aria-pressed="false"><svg viewBox="0 0 20 18" width="17" height="16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M7 3H1v12h6M13 3h6v12h-6M10 0v18" stroke-width="1.5"/></svg>${L('Comparer au champ Laminar','Compare with Laminar')}</button><p class="hint" id="splitNote" hidden></p>`
}
function barIcons(){
 const paths={
  fit:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M9 12h6m-3 3V9',
  measure:'M3 16 16 3l5 5L8 21zM7 12l2 2m1-5 3 3m0-6 2 2',
  lasso:'M7 17C-1 13 3 4 12 4c11 0 13 13 0 14L7 16Q3 14 4 18q3 6 9 2',
  explode:'M2 7 12 2l10 5-10 5L2 7zm0 5 10 5 10-5M2 17l10 5 10-5',
  slice:'M6 3h12v18H6zM2 14l20-4M2 11v3m20-4v3',
  png:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'
 };
 for(const [id,path]of Object.entries(paths)){
  const b=$(id);b.innerHTML=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg><span>${b.textContent}</span>`
 }
}
function capText(k,n,tx,tag){
 return `<b><em>${windows2D[k]?'Xenium':'CosMx'}</em> ${k} <small>${tag}</small></b><span>${N(n)} ${L('cellules','cells')} · ${N(tx)} ${L('transcrits','transcripts')}${windows2D[k]?L(' encodés',' encoded'):''}</span>`
}
function splitGrip(film,onSplit){
 const el=document.createElement('button');el.className='splitGrip';el.type='button';
 el.innerHTML='<span aria-hidden="true">‹ ›</span>';el.setAttribute('role','slider');el.setAttribute('aria-label',L('Séparation des couleurs','Color split'));el.setAttribute('aria-valuemin','3');el.setAttribute('aria-valuemax','97');
 const move=e=>{const box=film.getBoundingClientRect();onSplit(clamp((e.clientX-box.left)/box.width,.03,.97))};
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);move(e)};
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))move(e)};
 el.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();onSplit(clamp(Number(el.getAttribute('aria-valuenow'))/100+(e.key==='ArrowLeft'?-.02:.02),.03,.97))}
 };
 film.append(el);return (on,pos)=>{el.hidden=!on;el.style.left=pos*100+'%';el.setAttribute('aria-valuenow',Math.round(pos*100))}
}


// Outcomes from existing held-out tests. A ranking does not define a binary cell label.
const predPalette={ok:['#54dfce','✓'],miss:['#ff796b','×'],mixed:['#ffd271','±'],unpaired:['#adb9d6','–']};
const predSource=(k,topic)=>topic==='fibro'?window.sectionScores?.[k]:window.neighborStudy?.[k]?.scores;
// Scores are ordered within a pair. The positive member is the one expected to rank first.
const effectPalette={corrected:['#54dfce','+'],introduced:['#ff796b','−'],unchanged:['#a4bcff','=']};
function pairEffect(a,b){
 if(a.pos===b.pos||a.zone!==b.zone||a.field!==b.field||a.topic!==b.topic)return null;
 const [p,n]=a.pos?[a,b]:[b,a];
 if(![p.base,n.base,p.score,n.score].every(Number.isFinite)||p.base===n.base||p.score===n.score)return null;
 const before=p.base>n.base,after=p.score>n.score;
 return before===after?'unchanged':after?'corrected':'introduced'
}
function effectMatches(row,effect,same){
 return row.effect===effect&&(effect!=='unchanged'||same==='all'||row.outcome===same)
}
function effectCatalog(records,effect,same='all',regions=null){
 const counts={corrected:0,introduced:0,unchanged:0,ok:0,miss:0},edges=[],degree=new Map();
 const byId=new Map(records.map(row=>[row.id,row])),neg=new Map(),partners=new Map();
 for(const r of records)if(!r.pos&&r.total){
  if(!neg.has(r.zone))neg.set(r.zone,[]);
  neg.get(r.zone).push(r)
 }
 let total=0;
 // Iterate only from positives. Xenium uses all within-zone pairs, CosMx uses saved partners.
 for(const p of records)if(p.pos&&p.total){
  const pool=p.topic==='ACTA2'?(p.partnerIds||predSource(p.field,p.topic)[p.id].peers).map(id=>byId.get(id)):neg.get(p.zone);
  for(const n of pool){
   const kind=pairEffect(p,n);
   if(!kind)throw Error('Missing or tied study comparison');
   total++;counts[kind]++;
   const result=p.score>n.score?'ok':'miss';
   if(kind==='unchanged')counts[result]++;
   if(regions){
    const z=regions.get(p.zone);
    z.total++;z[kind]++;
    if(kind==='unchanged')z[result]++;
    if(!z.examples[kind])z.examples[kind]=[p.id,n.id]
   }
   if(kind!==effect||effect==='unchanged'&&same!=='all'&&result!==same)continue;
   edges.push([p,n]);
   if(!partners.has(p.id))partners.set(p.id,[]);
   if(!partners.has(n.id))partners.set(n.id,[]);
   partners.get(p.id).push(n.id);partners.get(n.id).push(p.id);
   degree.set(p.id,(degree.get(p.id)||0)+1);degree.set(n.id,(degree.get(n.id)||0)+1)
  }
 }
 if(2*total!==records.reduce((n,r)=>n+r.total,0))throw Error('Pair inventory mismatch');
 return {total,edges,counts,degree,partners}
}

// Replays use the exact saved pairs and held-out scores. No model is fitted in the browser.
function rankConfig(query){
 const allow=(name,values,defaultValue)=>values.includes(query.get(name))?query.get(name):defaultValue;
 const model=allow('model',['CV','CR','RV'],'CV'),pool=allow('pool',['all','present','matched','dense'],'matched');
 const fit=allow('fitSet',['restricted','original'],'restricted'),arm=allow('inputs',['historical','controls_only'],'historical');
 return {model,pool,fit,arm,pre:model==='RV'?1:0,post:model==='CR'?1:2,slot:Number(fit==='original')+2*Number(arm==='controls_only'),level:['all','present','matched','dense'].indexOf(pool)}
}
function rankParams(c){
 return {...(c.model!=='CV'?{model:c.model}:{}),...(c.pool!=='matched'?{pool:c.pool}:{}),...(c.fit!=='restricted'?{fitSet:c.fit}:{}),...(c.arm!=='historical'?{inputs:c.arm}:{})}
}
function recordsForTest(k,topic,config){
 const data=predictionRecords(k,topic);
 if(topic!=='ACTA2'||!data.length||!config||!Object.keys(rankParams(config)).length)return data;
 const f=window.atlasRank[k],index=new Map();
 for(const r of data){
  const values=f.scores[r.id][config.slot];
  Object.assign(r,{base:values[config.pre],score:values[config.post],values,config,partnerIds:[],wins:0,total:0});
  index.set(r.id,r)
 }
 for(const [i,j,level]of f.pairs){
  if(level<config.level)continue;
  const p=index.get(i),n=index.get(j);
  if(!p?.pos||n?.pos!==0||p.zone!==n.zone||!pairEffect(p,n))throw Error('Study pair mismatch');
  p.partnerIds.push(j);n.partnerIds.push(i);
  p.total++;n.total++;
  if(p.score>n.score){p.wins++;n.wins++}
 }
 for(const r of data)r.outcome=!r.total?'unpaired':!r.wins?'miss':r.wins===r.total?'ok':'mixed';
 return data
}

function predictionRecords(k,topic){
 const rows=predSource(k,topic)||{}, records=[];
 for(const [id,obj] of Object.entries(rows)){
  const item={id:+id,field:k,topic};
  if(topic==='ACTA2'||topic==='fibro'){
   const [zone,pos,score,wins,total]=topic==='ACTA2'?[obj.zone,+(obj.pos>0),obj.scores[2],obj.correct,obj.pairs]:obj;
   if(!Number.isFinite(score)||!Number.isInteger(wins)||!Number.isInteger(total)||wins<0||wins>total||obj.ties>0)continue;
   Object.assign(item,{zone,pos,score,base:topic==='ACTA2'?obj.scores[0]:obj[5],wins,total,outcome:!total?'unpaired':!wins?'miss':wins===total?'ok':'mixed'})
  }else{
   const source=window.neighborStudy?.[k]?.sources[id]?.[topic];
   if(!source)continue;
   const [counts,observed,center,predicted,center10]=source;
   Object.assign(item,{zone:obj.zone,observed,predicted,center,center10,counts,outcome:observed===predicted?'ok':'miss'})
  }
  records.push(item)
 }
 return records
}
// The test grid is defined in tissue coordinates, not in screen pixels.
// CosMx centers are at least 60 µm from a field edge. Clip partial edge tiles.
function regionStudy(k,topic,records=predictionRecords(k,topic),config=null){
 const cos=topic==='ACTA2',offset=cos?60:0;
 const archived=cos?window.neighborStudy?.[k]?.zones:null;
 const labels=cos?Object.keys(archived||{}):Array.from(new Set(records.map(r=>r.zone)));
 const regions=new Map();
 for(const zone of labels.sort()){
  const x=offset+128*(zone.charCodeAt(0)-65),y=offset+128*(Number(zone.slice(1))-1);
  const x1=Math.min(x+128,cos?5472*.18-60:2048),y1=Math.min(y+128,cos?3648*.18-60:2184);
  if(!(x1>x&&y1>y))throw Error('Invalid test region');
  regions.set(zone,{k,zone,x,y,x1,y1,total:0,corrected:0,introduced:0,unchanged:0,ok:0,miss:0,examples:{}})
 }
 const {counts,total}=effectCatalog(records,null,'all',regions);
 const signs={up:0,down:0,even:0,na:0};
 for(const r of regions.values()){
  if(cos&&(config?window.atlasRank[k].grid[r.zone][config.level]:archived[r.zone].pairs)!==r.total)throw Error('Inconsistent region denominator');
  r.base=r.ok+r.introduced;r.aug=r.ok+r.corrected;
  r.net=r.total?r.corrected-r.introduced:null;
  r.points=r.total?100*r.net/r.total:null;
  r.sign=!r.total?'na':r.net>0?'up':r.net<0?'down':'even';
  signs[r.sign]++
 }
 return {regions,signs,counts,total}
}
// A partner's color is the outcome of this pair, independent of its own summary.
function comparisonSet(center,records){
 const {id,field,topic,zone,pos,score,wins,total}=center;
 if(!total||!['fibro','ACTA2'].includes(topic))return null;
 const archived=topic==='ACTA2'?predSource(field,topic)[id]:null;
 const ids=archived?new Set(center.partnerIds||archived.peers):null;
 const peers=[];
 for(const other of records){
  if(other.field!==field||other.topic!==topic||other.zone!==zone||other.pos===pos||other.id===id)continue;
  if(ids&&!ids.has(other.id))continue;
  if(score===other.score)return null;
  const correct=pos?score>other.score:score<other.score;
  peers.push({...other,effect:pairEffect(center,other),outcome:correct?'ok':'miss'})
 }
 if(peers.length!==total||peers.filter(a=>a.outcome==='ok').length!==wins)return null;
 peers.sort((a,b)=>b.score-a.score);
 return {center,peers,byId:new Map([center,...peers].map(row=>[row.id,row])),
  filter:'all',pinned:null,hover:null,frame:null}
}
// Fit the segmented footprints, including the margin needed for the caption and scale.
function pairExtent(ids,vertices,width,height){
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const id of ids)vertices(id,(x,y)=>{
  x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
 });
 if(!Number.isFinite(x0)||width<=0||height<=0)return null;
 return {x:(x0+x1)/2,y:(y0+y1)/2,scale:Math.min(11,Math.max(28,width-62)/(x1-x0+14),Math.max(28,height-104)/(y1-y0+14))}
}

// Compare the two observed XY neighborhoods using the test's 20 µm center rule.
// Keep original cell positions and polygons. Nothing here fits a model or estimates a new score.
function neighborhoodForPair(source,item){
 const {x,y,idAt,index,profile,isFib,activity,transcripts,vertices,colors,sign,width,height,xenium}=source;
 const center=index(item.id),cx=x[center],cy=y[center],cells=[],neighbors=[],fib=[];
 const edge=Math.min(cx,cy,width-cx,height-cy)<20;
 let nearest=Infinity;
 for(let j=0;j<x.length;j++){
  const dx=x[j]-cx,dy=y[j]-cy;
  const isCenter=j===center,f=isFib(j);
  const dist=Math.hypot(dx,dy);
  if(!isCenter&&f)nearest=Math.min(nearest,dist);
  if(dist>160)continue;
  const inside=!isCenter&&dist<=20+1e-8;
  const cell={j,id:idAt(j),dx,dy:dy*sign,dist,center:isCenter,inside,fib:f,
   type:profile(j),activity:activity(j),rna:transcripts(j),colors:colors(j),
   shape:vertices(j).map(([a,b])=>[a-cx,(b-cy)*sign])};
  cells.push(cell);
  if(inside){neighbors.push(cell);if(f)fib.push(cell)}
 }
 const positive=fib.filter(v=>v.activity>=1);
 const result=xenium?window.sectionScores[item.field][item.id]:window.neighborStudy[item.field].scores[item.id];
 const matches=xenium?+(fib.length>0)===item.pos:
  fib.length===result.nf&&positive.length===result.pos&&+(positive.length>0)===item.pos;
 const scores=xenium?[result[5],result[2]]:item.values||result.scores;
 const valid=matches&&scores.every(Number.isFinite)&&scores[item.config?.post??scores.length-1]===item.score&&scores[item.config?.pre??0]===item.base;
 cells.sort((a,b)=>(a.center?3:a.inside?1+Number(a.fib):0)-(b.center?3:b.inside?1+Number(b.fib):0));
 return {item,cells,center:cells.find(v=>v.center),neighbors,fib,positive,nearest,edge,scores,valid,
  sum:neighbors.reduce((n,c)=>n+c.rna,0),fibRNA:fib.reduce((n,c)=>n+c.activity,0),
  bounds:[-cx,Math.min(-cy*sign,(height-cy)*sign),width,height]}
}
function compareNeighborhoods({source,center,peers,peer,onPeer,onClose}){
 const x=source.xenium,field=center.field,verona=x&&field!=='10x';
 const tag=i=>(x?L('Indice ','Index '):'#')+i;
 const letters=['A','B'],focusColor=['#ffda78','#a7c7ff'];
 const evidence='#ff935f',negative='#af9afa',plain='#57758e',noRGB='#667285';
 const title=L('Voisinages comparés','Neighborhood comparison');
 const modes={test:L('Cible du test','Test target'),profile:x&&!verona?L('Annotations','Annotations'):L('Profils estimés','Estimated profiles'),rgb:'Laminar · '+L('RVB','RGB')};
 const dialog=document.createElement('dialog');dialog.id='hoodDuo';dialog.setAttribute('aria-labelledby','duoTitle');
 let index=peers.indexOf(peer),zoom=1,mode='test',samples=[],current=[],hover=[null,null],pinned=[false,false],frame=0;
 const a=neighborhoodForPair(source,center);
 if(index<0||!a.valid){toast(L('Comparaison non vérifiable pour cette cellule.','Unable to verify this comparison.'));return}
 const lbl=verona?L('Vérone · profils estimés à partir des ARN','Verona · profiles estimated from RNA'):x?L('10x · annotations cellulaires','10x · cell annotations'):L('CosMx · profils estimés, règle principale','CosMx · estimated profiles, main rule');
 const side=n=>`<div class="duoView" data-view="${n}">
  <div class="duoHead"><b>${letters[n]}</b><span id="duoID${n}"></span><strong id="duoScore${n}"></strong></div>
  <div class="duoScene"><canvas id="duoCanvas${n}" aria-label="${L('Voisinage de la cellule ','Cell neighborhood ')+letters[n]}"></canvas></div>
  <div class="duoInfo" id="duoInfo${n}"></div></div>`;
 dialog.innerHTML=`<div class="duoTop"><button id="duoClose">← ${L('Coupe','Section')}</button>
 <div><h2 id="duoTitle">${title}</h2><small>${field} · ${L('zone ','region ')}${center.zone} · ${x?L('Proximité fibroblastique','Fibroblast proximity'):'ACTA2'}</small></div>
 <div class="duoPager"><button id="duoPrev" aria-label="${L('Paire précédente','Previous pair')}">‹</button><span id="duoIndex"></span><button id="duoNext" aria-label="${L('Paire suivante','Next pair')}">›</button></div></div>
 <div class="duoBody"><div class="duoMain">
 <div class="duoTools"><div id="duoModes" role="group" aria-label="${L('Coloration','Color by')}">${Object.entries(modes).map(([k,t])=>`<button data-duomode="${k}">${t}</button>`).join('')}</div>
 <div class="duoZoom"><button id="duoMinus" aria-label="${L('Dézoomer ensemble','Zoom out together')}">−</button><button id="duoReset" title="${L('Échelle initiale','Reset scale')}"></button><button id="duoPlus" aria-label="${L('Zoomer ensemble','Zoom in together')}">+</button></div></div>
 <div class="duoViews">${side(0)}${side(1)}</div>
 <div id="duoKey"></div>
 <div class="duoNote">${L('Rayon de 20 µm entre centres. Les deux vues partagent la même échelle et la même orientation. Survolez ou touchez une cellule pour l’identifier.','20 µm center-to-center radius. Both panels use the same scale and orientation. Hover over or tap a cell to identify it.')}</div>
 </div><aside class="duoReport" aria-live="polite" id="duoReport"></aside></div>`;
 document.body.append(dialog);
 const cv=letters.map((_,n)=>$('duoCanvas'+n));
 const row=(name,values,cls='')=>`<tr class="${cls}"><th scope="row">${name}</th>${values.map(v=>`<td>${v}</td>`).join('')}</tr>`;
 const table=(title,body)=>`<table><thead><tr><th>${title}</th><th>A</th><th>B</th></tr></thead><tbody>${body}</tbody></table>`;
 const describe=sample=>x?(sample.fib.length?N(sample.fib.length)+(sample.fib.length===1?L(' fibroblaste à 20 µm ou moins',' fibroblast within 20 µm'):L(' fibroblastes à 20 µm ou moins',' fibroblasts within 20 µm')):L('Aucun fibroblaste à 20 µm ou moins','No fibroblast within 20 µm')):
   sample.positive.length+' / '+sample.fib.length+(sample.fib.length===1?L(' voisin fibroblastique ACTA2+',' ACTA2+ fibroblast-like neighbor'):L(' voisins fibroblastiques ACTA2+',' ACTA2+ fibroblast-like neighbors'));
 function scores(values){
  let precision=3;
  while(precision<12&&values[0]!==values[1]&&N(values[0],precision)===N(values[1],precision))precision++;
  return values.map(v=>N(v,precision))
 }
 function report(){
  const b=samples[1],test=b.item.outcome==='ok',expected=center.pos?'A > B':'B > A';
  const order=i=>a.scores[i]===b.scores[i]?'A = B':a.scores[i]>b.scores[i]?'A > B':'B > A';
  const correct=i=>order(i)===expected;
  const rows=x?[L('Référence','Reference'),L('+ RVB Laminar','+ Laminar RGB')]:[L('Contrôles','Controls'),L('+ RVB Laminar','+ Laminar RGB'),L('+ 1 024 dimensions','+ 1,024 dimensions')];
  const last=center.config?.post??rows.length-1,first=center.config?.pre??0;
  const differences=(i,j)=>a.scores[j]===b.scores[j]?L('Les scores sont à égalité.','Scores are tied.'):a.scores[i]===b.scores[i]?L('La référence est à égalité.','The reference is tied.'):
   correct(i)===correct(j)?(test?L('Les deux modèles classent correctement cette paire.','Both models rank this pair correctly.'):L('Les deux modèles inversent l’ordre attendu.','Both models reverse the expected order.')):
    test?L('L’ajout de Laminar corrige le classement de référence.','Adding Laminar corrects the reference ranking.'):L('La référence classe bien cette paire. Avec Laminar, l’ordre s’inverse.','The reference ranks this pair correctly. Adding Laminar reverses that order.');
  const positive=center.pos?'A':'B',other=center.pos?'B':'A';
  const observed=x?
   L('Seule la cellule '+positive+' a au moins un fibroblaste à 20 µm ou moins. Le test attend donc un score supérieur pour '+positive+'.','Only '+positive+' has a fibroblast within 20 µm. Its score should therefore exceed the score of '+other+'.'):
   (a.fib.length!==b.fib.length?L('Seule la cellule '+positive+' possède un voisin de profil fibroblastique exprimant ACTA2. Son score devrait être supérieur.','Only cell '+positive+' has an ACTA2-positive fibroblast-like neighbor. It should score higher.'):L('A et B ont autant de voisins de profil fibroblastique. Seule la cellule '+positive+' en a au moins un avec un transcrit ACTA2. Son score devrait donc être plus élevé.','A and B have equal numbers of fibroblast-like neighbors. Only '+positive+' has such a neighbor with at least one ACTA2 transcript. Its score should be higher.'));
  const distance=d=>d>20&&d<20.05?'> 20 µm':N(d,1)+' µm';
  const read=fn=>samples.map(fn);
  const hasEdge=samples.some(d=>d.edge);
  const modelRows=rows.map((name,i)=>row(name+` <span class="rankMark" data-win="${correct(i)}">${order(i)==='A = B'?'=':correct(i)?'✓':'×'}</span>`,scores(read(d=>d.scores[i])),i===last?'chosenModel':'')).join('');
  const keyCounts=x?row(L('Fibroblastes','Fibroblasts'),read(d=>N(d.fib.length)),'targetCount')+
   row(L('Plus proche fibroblaste dans la fenêtre','Nearest fibroblast in window'),read(d=>Number.isFinite(d.nearest)?distance(d.nearest):'—')):
   row(L('Profil fibroblastique','Fibroblast-like'),read(d=>N(d.fib.length)))+
   row(L('Dont ACTA2+','Of which ACTA2+'),read(d=>N(d.positive.length)),'targetCount')+
   row(L('ARN ACTA2 de ces profils','ACTA2 RNA in these profiles'),read(d=>N(d.fibRNA)));
  $('duoReport').innerHTML=`<div class="duoVerdict" data-rank="${b.item.outcome}"><b>${test?'✓':'×'}</b><h3>${test?L('Paire bien classée','Correctly ranked pair'):L('Paire mal classée','Incorrectly ranked pair')}</h3></div>
  <div class="duoOrders"><span>${L('Ordre attendu','Expected order')}<b>${expected}</b></span><span>${L('Avec Laminar','With Laminar')}<b>${order(last)}</b></span></div>
  <p>${observed}</p>
  ${table(L('Voisins à 20 µm','Neighbors within 20 µm'),row(L('Total hors centre','Total excluding center'),read(d=>N(d.neighbors.length)))+keyCounts+
  row(L('ARN des voisins','Neighbor RNA'),read(d=>N(d.sum)))+row(L('ARN du centre','Center RNA'),read(d=>N(d.center.rna))))}
  ${hasEdge?`<p class="edgeAlert">${L('Bord de coupe. Le décompte se limite aux cellules observées.','Section edge. Only observed cells are counted.')}</p>`:''}
  ${table(L('Scores bruts','Raw scores'),modelRows)}
  <p class="duoMeaning">${differences(first,last)}</p>
  <p>${lbl}. ${L('Comparez A et B sur une même ligne. Ces scores de classement ne sont pas des probabilités. Ces observations ne suffisent pas à établir la cause du classement.','Compare A and B within each row. Ranking scores are not probabilities. These observations cannot establish what caused the ranking.')}</p>
  ${x?'':`<p>${L('ACTA2 était présent dans les entrées de Laminar. ','Laminar inputs included ACTA2. ')+runTitle(center.config||rankConfig(new URLSearchParams()))}</p>`}`
 }

 function key(){
  const targetColor=x?L('Fibroblaste','Fibroblast'):L('Profil fibroblastique · ACTA2+','Fibroblast-like · ACTA2+');
  const keys=mode==='profile'?[...new Map(samples.flatMap(s=>s.cells.filter(c=>c.center||c.inside).map(c=>[c.type,c.colors.profile]))).entries()]:
    [[targetColor,evidence],...(x?[]:[[L('Profil fibroblastique · ACTA2−','Fibroblast-like · ACTA2−'),negative]]),[L('Autre voisin','Other neighbor'),plain]];
  $('duoKey').innerHTML=mode==='rgb'?`<span>${L('Couleurs RVB de Laminar. La couleur décrit la représentation de chaque cellule, la note du modèle figure au-dessus.','Laminar RGB colors show each cell’s representation. The model score appears above.')}</span>`+(samples.some(d=>d.cells.some(c=>(c.inside||c.center)&&!c.colors.rgb))?`<span>${dot(noRGB)}${L('Sans encodage','No encoding')}</span>`:''):keys.map(([n,v])=>`<span>${dot(v)}${n}</span>`).join('');
  for(const btn of $('duoModes').children)btn.setAttribute('aria-pressed',String(btn.dataset.duomode===mode))
 }
 function draw(){
  frame=0;if(!dialog.open)return;
  const dpi=Math.min(2,devicePixelRatio),w=Math.min(...cv.map(el=>el.clientWidth)),h=Math.min(...cv.map(el=>el.clientHeight));
  if(!w||!h)return;
  const sc=Math.min(w,h)/61*zoom;
  for(const [n,el] of cv.entries()){
   const sample=samples[n],ctx=el.getContext('2d'),marked=hover[n],info=$('duoInfo'+n);
   const ew=el.clientWidth,eh=el.clientHeight,ox=ew/2,oy=eh/2;
   el.dataset.pxPerUm=sc;el.dataset.center=sample.item.id;el.dataset.neighbors=sample.neighbors.length;el.dataset.fib=sample.fib.length;
   if(el.width!==Math.round(ew*dpi)||el.height!==Math.round(eh*dpi)){el.width=Math.round(ew*dpi);el.height=Math.round(eh*dpi)}
   ctx.setTransform(dpi,0,0,dpi,0,0);ctx.fillStyle='#060b12';ctx.fillRect(0,0,ew,eh);
   ctx.translate(ox,oy);ctx.lineJoin='round';
   const [u,v,width,height]=sample.bounds;
   ctx.fillStyle='#101926';ctx.fillRect(sc*u,sc*v,sc*width,sc*height);
   const shapes=current[n]=[];
   for(const c of sample.cells){
    const dx=sc*c.dx,dy=sc*c.dy;
    if(Math.abs(dx)>ox+sc*45||Math.abs(dy)>oy+sc*45||c.shape.length<3)continue;
    const poly=new Path2D();for(const [x,y] of c.shape)poly.lineTo(x*sc,y*sc);poly.closePath();
    shapes.push({c,poly});
    const tone=c.center?'#344864':!c.fib?plain:x||c.activity>0?evidence:negative;
    const fill=mode==='test'?tone:c.colors[mode]||noRGB;
    ctx.fillStyle=fill;ctx.globalAlpha=(c.inside||c.center)?1:.21;ctx.fill(poly);
    ctx.strokeStyle=c.center?focusColor[n]:'#101824';ctx.lineWidth=c.center?2.8:.95;ctx.stroke(poly);
    ctx.globalAlpha=1;
    if(c.inside){
     ctx.fillStyle='#09131f';ctx.strokeStyle='#e3edff';ctx.lineWidth=.9;
     ctx.beginPath();ctx.arc(dx,dy,clamp(sc*.36,1.6,2.7),0,2*Math.PI);ctx.fill();ctx.stroke()
    }
   }
   ctx.beginPath();ctx.arc(0,0,20*sc,0,Math.PI*2);ctx.strokeStyle='#0a152897';ctx.lineWidth=3.5;ctx.stroke();
   ctx.strokeStyle='#e9f1ff';ctx.lineWidth=1.4;ctx.setLineDash([5,4]);ctx.stroke();ctx.setLineDash([]);
   if(marked){
    const hit=shapes.find(t=>t.c===marked);
    if(hit){ctx.strokeStyle='#061426';ctx.lineWidth=4;ctx.stroke(hit.poly);ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke(hit.poly)}
    if(!marked.center){
     ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(sc*marked.dx,sc*marked.dy);
     ctx.strokeStyle='#0c1525';ctx.lineWidth=3.5;ctx.stroke();ctx.lineWidth=1.5;ctx.strokeStyle='white';ctx.stroke()
    }
   }
   const radius=ew<240?8:11;
   ctx.fillStyle=focusColor[n];ctx.strokeStyle='#0b1626';ctx.lineWidth=1.75;
   ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
   ctx.fillStyle='#0a1729';ctx.font='700 '+(radius+2)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(letters[n],0,.5);
   const len=[.5,1,2,5,10,20,50].filter(t=>t*sc<=Math.min(96,ew*.28)).at(-1)||.5;
   ctx.translate(-ox,-oy);ctx.fillStyle='#07111fe8';ctx.fillRect(5,eh-36,Math.max(54,len*sc+16),31);
   ctx.font='500 11px system-ui';ctx.textAlign='left';ctx.fillStyle='#f0f5ff';ctx.fillText(N(len,1)+' µm',12,eh-24);ctx.fillRect(12,eh-14,len*sc,2);
   info.textContent=marked?[tag(marked.id),marked.type,N(marked.dist,2)+' µm',N(marked.rna)+L(' ARN',' RNA'),...(x?[]:['ACTA2 × '+N(marked.activity)]),marked.center?L('Centre','Center'):marked.inside?L('Inclus','Included'):L('Hors rayon','Outside radius')].join(' · '):describe(sample)
  }
  $('duoReset').textContent='×'+N(zoom,2)+' · '+N(sc,1)+' px/µm';
  $('duoMinus').disabled=zoom<=.6;$('duoPlus').disabled=zoom>=3
 }
 const refresh=()=>{if(!frame)frame=requestAnimationFrame(draw)};
 const setZoom=z=>{zoom=clamp(z,.6,3);refresh()};
 for(const [n,el] of cv.entries()){
  const under=e=>{
   const rect=el.getBoundingClientRect(),ctx=el.getContext('2d'),x=e.clientX-rect.left-rect.width*.5,y=e.clientY-rect.top-rect.height*.5;
   ctx.save();ctx.resetTransform();let found=null;
   for(let j=(current[n]?.length||0)-1;j>=0;j--){
    const cell=current[n][j];
    if(ctx.isPointInPath(cell.poly,x,y)){found=cell.c;break}
   }
   ctx.restore();return found
  };
  el.onpointermove=e=>{if(!pinned[n]&&e.pointerType!=='touch'){const c=under(e);if(c!==hover[n]){hover[n]=c;refresh()}}};
  el.onpointerleave=()=>{if(!pinned[n]){hover[n]=null;refresh()}};
  el.onclick=e=>{const c=under(e);pinned[n]=!!c&&(!pinned[n]||hover[n]!==c);hover[n]=pinned[n]?c:null;refresh()};
  el.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom*Math.exp(-clamp(e.deltaY*.002,-.38,.38)))},{passive:false})
 }
 function display(i){
  const next=(i+peers.length)%peers.length,b=neighborhoodForPair(source,peers[next]);
  if(!b.valid||a.item.pos===b.item.pos||(!x&&(center.config?.level??2)>=2&&a.fib.length!==b.fib.length)){
   dialog.close();toast(L('Données différentes de celles du test. Comparaison indisponible.','Data differ from the study test. Comparison unavailable.'));return
  }
  index=next;samples=[a,b];hover=[null,null];pinned=[false,false];
  const values=scores(samples.map(d=>d.item.score));
  samples.forEach((s,n)=>{
   $('duoID'+n).textContent=tag(s.item.id);
   $('duoScore'+n).textContent=L('Score ','Score ')+values[n]
  });
  $('duoIndex').textContent=N(index+1)+' / '+N(peers.length);
  $('duoNext').disabled=$('duoPrev').disabled=peers.length===1;
  report();key();refresh();onPeer(b.item)
 }
 $('duoReset').onclick=()=>setZoom(1);$('duoMinus').onclick=()=>setZoom(zoom/1.3);$('duoPlus').onclick=()=>setZoom(zoom*1.3);
 for(const btn of $('duoModes').children)btn.onclick=()=>{mode=btn.dataset.duomode;key();refresh()};
 $('duoPrev').onclick=()=>display(index-1);$('duoNext').onclick=()=>display(index+1);
 $('duoClose').onclick=()=>dialog.close();
 dialog.onkeydown=e=>{
  e.stopPropagation();
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();display(index+(e.key==='ArrowRight'?1:-1))}
  if(e.key==='+'||e.key==='=')setZoom(zoom*1.3);if(e.key==='-')setZoom(zoom/1.3)
 };
 const ro=new ResizeObserver(refresh);
 dialog.onclose=()=>{cancelAnimationFrame(frame);ro.disconnect();dialog.remove();onClose()};
 dialog.showModal();display(index);cv.forEach(c=>ro.observe(c.parentElement))
}

const rankLabels={
 model:{CV:L('Contrôles → + 1 024 D','Controls → + 1,024 D'),CR:L('Contrôles → + RVB','Controls → + RGB'),RV:L('RVB → 1 024 D','RGB → 1,024 D')},
 pool:{matched:L('Même effectif','Equal counts'),dense:L('Égal · ≥ 2 par statut','Equal · ≥ 2 per status'),present:L('≥ 1 de chaque côté','≥ 1 on each side'),all:L('Toutes les paires','All pairs')},
 fit:{restricted:L('≥ 1 voisin fibro.','≥ 1 fibroblast-like'),original:L('Tous les centres','All centers')},
 arm:{historical:L('Contrôles initiaux','Original controls'),controls_only:L('Contrôles sans ACTA2','Controls without ACTA2')}
};
const rankFields={model:L('Comparaison','Comparison'),pool:L('Paires','Pairs'),fit:L('Apprentissage','Training'),arm:L('Quantités d’ARN','RNA counts')};
const rankInfo=c=>rankLabels.model[c.model]+' · '+rankLabels.pool[c.pool];
const rankPickers=(c,prefix)=>Object.keys(rankLabels).map(k=>`<label>${rankFields[k]}<select id="${prefix+k}" data-rank-option="${k}">${options(rankLabels[k],c[k])}</select></label>`).join('');
function changeConfig(c,name,value){
 const o={model:c.model,pool:c.pool,fitSet:c.fit,inputs:c.arm};o[({fit:'fitSet',arm:'inputs'})[name]||name]=value;
 return rankConfig(new URLSearchParams(o))
}
function runTitle(c){
 return rankInfo(c)+' · '+L('Apprentissage','Training')+' · '+rankLabels.fit[c.fit]+' · '+rankLabels.arm[c.arm]
}


function predictionPanel({xenium=false,key,update,repaint,locate,inspect,activate,frameRegion,framePairs,saveCamera,restoreCamera,neighborhoodSource}){
 const topics=xenium?{fibro:L('Proximité fibroblastique','Fibroblast proximity')}:
 {ACTA2:L('ACTA2 · voisinage','ACTA2 · neighborhood'),IGFBP7:L('IGFBP7 · origine','IGFBP7 · source'),CALD1:L('CALD1 · origine','CALD1 · source')};
 let topic=Object.hasOwn(topics,q.get('pred'))?q.get('pred'):Object.keys(topics)[0];
 let enabled=q.has('pred')&&q.get('pred')!=='0',choice=Object.hasOwn(predPalette,q.get('result'))?q.get('result'):'all',solo=q.get('isolate')==='1';
 let picked=null,shownKey='',memory=new Map();
 const on=()=>enabled,ranking=()=>topic==='ACTA2'||xenium;
 const pairTotal=n=>N(n)+(n===1?L(' paire',' pair'):L(' paires',' pairs'));
 const cellTotal=n=>N(n)+(n===1?L(' cellule',' cell'):L(' cellules',' cells'));
 const effectLabels={corrected:L('Erreurs corrigées','Errors corrected'),introduced:L('Erreurs introduites','Errors introduced'),unchanged:L('Ordre inchangé','Unchanged order')};
 const sameLabels={all:L('Toutes','All'),ok:L('Deux réussites','Both correct'),miss:L('Deux erreurs','Both wrong')};
 let config=rankConfig(q);
 const modelNote=()=>xenium?L('Référence → référence + RVB Laminar','Reference → reference + Laminar RGB'):runTitle(config);
 let effect=ranking()&&Object.hasOwn(effectPalette,q.get('effect'))?q.get('effect'):null;
 let same=effect==='unchanged'&&Object.hasOwn(sameLabels,q.get('same'))?q.get('same'):'all';
 let preview=null;
 const regionTitle=L('Gain net','Net gain'),regionName=L('Zone','Region');
 const signText={up:L('Gain','Gain'),down:L('Perte','Loss'),even:L('Égalité','Tied'),na:L('Sans paire','Unpaired')};
 const signInk={up:'#54dfce',down:'#ff8475',even:'#bac6d8',na:'#969fae'};
 const signSymbol={up:'+',down:'−',even:'0',na:'∕'};
 const formatNet=(v,d=0)=>v==null?'—':(v>0?'+':v<0?'−':'')+N(Math.abs(v),d);
 const gainLabel=r=>gain==='points'?formatNet(r.points,2)+(r.total?' pt':''):formatNet(r.net);
 const regionCache=new Map();
 function study(k){
  if(!regionCache.has(k))regionCache.set(k,regionStudy(k,xenium?'fibro':'ACTA2',recordsForTest(k,xenium?'fibro':'ACTA2',config),config));
  return regionCache.get(k)
 }
 let gain=ranking()&&['count','points'].includes(q.get('gain'))?q.get('gain'):null;
 if(gain){effect=null;same='all'}
 let pinnedRegion=gain?q.get('region'):null,hotRegion=null,signFilter=gain&&Object.hasOwn(signText,q.get('sign'))?q.get('sign'):null;
 const zonal=()=>enabled&&!!gain&&!pair;
 const regionMatch=z=>!signFilter||z.sign===signFilter;
 const activeRegion=k=>k===key()&&pinnedRegion?study(k).regions.get(pinnedRegion):hotRegion?.k===k?hotRegion:null;
 const netHint=L('Survoler une zone · cliquer pour la sélectionner','Hover over a region · click to select');
 function regionAt(k,x,y){
  if(!zonal())return null;
  for(const z of study(k).regions.values())if(x>=z.x&&y>=z.y&&x<z.x1&&y<z.y1&&regionMatch(z))return z;
  return null
 }
 function zoneHover(k,x,y){
  if(!zonal()||pinnedRegion)return;
  const next=regionAt(k,x,y);
  if(next===hotRegion)return;
  hotRegion=next;
  if(!pinnedRegion)regionDetail(next);
  repaint()
 }
 function pinRegion(z){
  hotRegion=null;pinnedRegion=z?.zone||null;
  if($('view').hidden)activate(false);
  $('gainRegion').value=pinnedRegion||'';
  regionDetail(z);persistFilter();update()
 }
 function zoneClick(k,x,y){
  if(k!==key())return;
  const z=regionAt(k,x,y);
  pinRegion(pinnedRegion===z?.zone?null:z)
 }
 function showGain(){
  const k=key(),{regions,signs}=study(k),root=$('gainArea');
  if(!regions.has(pinnedRegion)||!regionMatch(regions.get(pinnedRegion)))pinnedRegion=null;
  hotRegion=null;
  if(!regions.size){
   signFilter=null;
   root.innerHTML=`<div class="gainEmpty">${L('Aucune zone testée dans ce champ pour cette analyse.','This analysis has no tested regions in this field.')} <a href="./${url('6_18',{pred:'ACTA2',gain})}">${L('Ouvrir le champ 6_18','Open field 6_18')} ↗</a></div>`;
   return
  }
  if(!signs[signFilter])signFilter=null;
  const regionOptions=[...regions.values()].filter(regionMatch);
  root.innerHTML=`<div class="gainTitle"><strong>${regionTitle}</strong><span>${k} · ${N(regions.size)} ${L('zones','regions')}</span></div>
   <div class="gainMetric effectUnit" role="group" aria-label="${L('Unité du gain','Gain units')}"><button data-gain="count" aria-pressed="${gain==='count'}">${L('Paires','Pairs')}</button><button data-gain="points" aria-pressed="${gain==='points'}">${L('Points de %','Percentage points')}</button></div>
   <div class="gainSigns" role="group" aria-label="${L('Filtrer par bilan','Filter by balance')}">${Object.keys(signs).filter(v=>v!=='na'||!xenium).map(v=>`<button data-sign="${v}" aria-pressed="${signFilter===v}" style="--state:${signInk[v]}" ${signs[v]?'':'disabled'}><span><i>${signSymbol[v]}</i>${N(signs[v])}</span>${signText[v]}</button>`).join('')}</div>
   <div class="gainNote">${gain==='points'?L('Solde ÷ paires de la zone × 100.','Net pairs ÷ all pairs in the region × 100.'):L('Erreurs corrigées moins erreurs introduites.','Errors corrected minus errors introduced.')} ${L('Cliquer sur un bilan pour le filtrer.','Click a category to filter.')}</div>
   <div class="gainFind"><select id="gainRegion" aria-label="${regionName}"><option value="">${L('Choisir une zone','Select a region')}</option>${regionOptions.map(z=>`<option value="${z.zone}">${z.zone} · ${z.total?gainLabel(z):signText.na}</option>`).join('')}</select><button id="gainZoom">${L('Agrandir','Zoom in')}</button><button id="gainReset">${L('Vue entière','Full view')}</button></div>
   <div id="gainReadout" role="status"></div><button id="gainCSV"></button>
   <p class="gainNote">${xenium?L('Proximité à 20 µm. La variation en points vaut 100 × ΔAUC dans la zone.','Proximity within 20 µm. The change in points is 100 × the regional ΔAUC.'):L('ACTA2 chez les voisins de profil fibroblastique à 20 µm. Laminar reçoit toujours ACTA2. Les hachures indiquent une zone sans paire.','ACTA2 in fibroblast-like neighbors within 20 µm. Laminar still receives ACTA2. Hatching indicates no comparable pairs.')}</p>
   <p class="gainNote">${L('Grille de 128 µm en XY. Les zones non testées restent sans couleur. Une cellule peut participer à plusieurs paires.','128 µm XY grid. Untested regions are left uncolored. One cell can occur in multiple pairs.')}</p>`;
  $('gainCSV').onclick=exportPairs;
  $('gainRegion').value=pinnedRegion||'';
  $('gainRegion').onchange=e=>pinRegion(regions.get(e.target.value));
  $('gainZoom').onclick=()=>{const z=regions.get(pinnedRegion);if(z)frameRegion(z)};
  $('gainReset').onclick=()=>{signFilter=pinnedRegion=hotRegion=null;showGain();persistFilter();frameRegion();update()};
  for(const b of root.querySelectorAll('[data-gain]'))b.onclick=()=>{
   gain=b.dataset.gain;showGain();persistFilter();update()
  };
  for(const b of root.querySelectorAll('[data-sign]'))b.onclick=()=>{
   signFilter=signFilter===b.dataset.sign?null:b.dataset.sign;
   showGain();persistFilter();update()
  };
  regionDetail(regions.get(pinnedRegion))
 }
 function exportPairs(){
  const k=key(),{regions}=study(k),data=group(k).records;
  const lines=[],byId=new Map(data.map(r=>[r.id,r]));
  const pool=new Map();
  if(xenium)for(const r of data)if(!r.pos){
   if(!pool.has(r.zone))pool.set(r.zone,[]);
   pool.get(r.zone).push(r.id)
  }
  for(const p of data){
   if(!p.pos||!p.total||(pinnedRegion&&p.zone!==pinnedRegion)||!regionMatch(regions.get(p.zone)))continue;
   const targets=xenium?pool.get(p.zone):p.partnerIds||predSource(k,topic)[p.id].peers;
   for(const id of targets){
    const n=byId.get(id);
    lines.push([k,p.zone,topic,...(xenium?['RGB','near_far','vertical_128','reference']:[config.model,config.pool,config.fit,config.arm]),p.id,n.id,p.base,n.base,p.score,n.score,Number(p.base>n.base),Number(p.score>n.score),pairEffect(p,n)])
   }
  }
  const expected=[...regions.values()].filter(z=>regionMatch(z)&&(!pinnedRegion||z.zone===pinnedRegion)).reduce((n,r)=>n+r.total,0);
  if(lines.length!==expected)throw Error('Incorrect export size');
  downloadData(k+'_'+(pinnedRegion||signFilter||'all')+'_pairs',['field','region','test','model','pairs_rule','training','controls',xenium?'positive_index':'positive_id',xenium?'negative_index':'negative_id','before_plus','before_minus','after_plus','after_minus','before_correct','after_correct','effect'],lines)
 }

 function regionDetail(z){
  const host=$('gainReadout');if(!host)return;
  $('gainZoom').disabled=!pinnedRegion;
  $('gainCSV').textContent=(pinnedRegion?L('Paires de ','Pairs in ')+pinnedRegion:L('Paires du filtre','Filtered pairs'))+' ↓ CSV';
  $('gainCSV').disabled=![...study(key()).regions.values()].some(t=>regionMatch(t)&&(!pinnedRegion||pinnedRegion===t.zone)&&t.total);
  if(!z){
   const {regions}=study(key());
   const visible=[...regions.values()].filter(regionMatch);
   const v=visible.reduce((a,t)=>[a[0]+t.corrected,a[1]+t.introduced,a[2]+t.total],[0,0,0]);
   host.innerHTML=`<div class="gainStat"><strong>${signFilter?signText[signFilter]:(xenium?L('Coupe','Section'):field)+' '+key()}</strong><b>${pairTotal(v[2])}</b></div>
    <div>${N(v[0])} ${L('corrections','corrections')} · ${N(v[1])} ${L('erreurs introduites','errors introduced')}</div><div class="gainNote">${netHint}.</div>`;
   return
  }
  const picked=!!pinnedRegion;
  const before=N(100*z.base/z.total,2),after=N(100*z.aug/z.total,2);
  host.innerHTML=`<div class="gainStat"><strong>${z.k} · ${z.zone}</strong><b>${pairTotal(z.total)}</b></div>`+(!z.total?`<div>${L('Aucune paire comparable. Le gain ne peut pas être calculé.','No comparable pairs. Net gain is undefined.')}</div>`:
   `<div class="gainResult" data-balance="${z.sign}"><strong>${formatNet(z.net)}</strong> ${L('paires','pairs')} <span>${formatNet(z.points,2)} pt</span></div>
    <div>${L('Bien classées','Correctly ranked')} · ${before} % → ${after} %</div>
    <div class="gainBreak">${Object.keys(effectLabels).map(kind=>`<button data-example="${kind}" style="--state:${effectPalette[kind][0]}" ${picked&&z[kind]?'':'disabled'}><i>${effectPalette[kind][1]}</i><span>${effectLabels[kind]}</span><b>${N(z[kind])}</b><span>${picked&&z[kind]?'→':''}</span></button>`).join('')}</div>
    <div class="gainNote">${picked?L('Cliquer sur une ligne pour examiner une paire de cette zone.','Click a row to inspect an example pair in this region.'):L('Cliquer sur la zone pour examiner ses paires.','Click the region to explore its pairs.')}</div>`);
  for(const b of host.querySelectorAll('[data-example]'))b.onclick=()=>{
   const kind=b.dataset.example,[id,peer]=z.examples[kind];
   select(id,false,peer,kind)
  }
 }
 // Same scale and tints on every section. Signed numbers supply the exact magnitude.
 function paintZones(ctx,k,w,h,scale,project,mini=false){
  const {regions}=study(k),selected=activeRegion(k);
  if(!regions.size)return;
  ctx.save();
  ctx.fillStyle=mini?'rgba(11,19,32,.67)':'rgba(10,18,31,.64)';
  ctx.fillRect(0,0,w,h);
  ctx.textAlign='center';ctx.textBaseline='middle';
  let activePath;
  for(const z of regions.values()){
   if(!regionMatch(z))continue;
   const corners=[project(z.x,z.y),project(z.x1,z.y),project(z.x1,z.y1),project(z.x,z.y1)];
   const X=corners.map(v=>v[0]),Y=corners.map(v=>v[1]);
   const x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
   if(x1<0||x0>w||y1<0||y0>h)continue;
   const path=new Path2D();path.moveTo(...corners[0]);
   for(let i=1;i<4;i++)path.lineTo(...corners[i]);path.closePath();
   const [cx,cy]=project((z.x+z.x1)/2,(z.y+z.y1)/2);
   const area=Math.abs((X[1]-X[0])*(Y[3]-Y[0])-(Y[1]-Y[0])*(X[3]-X[0]));
   const size=area/Math.max(1,x1-x0,y1-y0);
   const selectedHere=selected===z;
   const tint=signInk[z.sign];
   const level=gain==='points'?Math.sqrt(Math.abs(z.points)/100):Math.log1p(Math.abs(z.net))/Math.log(1001);
   ctx.fillStyle=tint;ctx.globalAlpha=z.total?(mini ? .88 : z.net ? .47+.44*Math.min(1,level) : .67) : .16;
   ctx.fill(path);ctx.globalAlpha=1;
   if(!z.total){
    ctx.save();ctx.clip(path);ctx.strokeStyle='#e7eefaad';ctx.lineWidth=mini ? .7 : 1.35;
    const minY=Math.max(0,y0),maxY=Math.min(h,y1);
    ctx.beginPath();
    for(let i=Math.max(x0,0);i<=Math.min(w,x1)+maxY-minY;i+=mini?4:8){
     ctx.moveTo(i,minY);ctx.lineTo(i-(maxY-minY),maxY)
    }
    ctx.stroke();ctx.restore()
   }
   ctx.lineWidth=mini?1:2.4;ctx.strokeStyle='#0d192bd9';ctx.stroke(path);
   if(selectedHere)activePath=path;
   if(mini||size<21||!z.total)continue;
   const value=gain==='points'?formatNet(z.points,2):formatNet(z.net);
   const large=size>=64;
   const str=large?z.zone+'  '+value:value;
   const fontSize=large?Math.min(16,Math.floor(size/6)+1):Math.min(13,Math.floor(size*.33));
   ctx.font='600 '+fontSize+'px ui-monospace,Menlo,monospace';
   const sw=Math.ceil(ctx.measureText(str).width);
   if(sw>size-4||fontSize<9)continue;
   const pad=large?5:2,th=fontSize+(large?8:4);
   ctx.beginPath();ctx.roundRect(cx-sw/2-pad,cy-th/2,sw+2*pad,th,3);ctx.fillStyle='#0c1524db';ctx.fill();
   ctx.fillStyle='#fff';ctx.fillText(str,cx,cy+.5)
  }
  if(activePath){
   ctx.lineWidth=mini?3:5;ctx.strokeStyle='#0c1524';ctx.stroke(activePath);
   ctx.lineWidth=mini?1.5:2.5;ctx.strokeStyle='#fff';ctx.stroke(activePath)
  }
  if(!mini&&w>135){
   const text=selected?selected.zone+'   '+(selected.total?gainLabel(selected)+'  ·  '+pairTotal(selected.total):signText.na):
    regionTitle+'  ·  '+(gain==='points'?L('points de %','percentage points'):L('paires','pairs'))+'  ·  XY';
   ctx.font='600 12px system-ui';ctx.textAlign='left';
   const len=Math.min(w-22,ctx.measureText(text).width+18);
   ctx.beginPath();ctx.roundRect(11,11,len,27,4);ctx.fillStyle='#0d1729ec';ctx.fill();
   ctx.strokeStyle='#b9ccdf77';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(text,20,25,len-18)
  }
  ctx.restore()
 }

 const modeButtons=(id,local=false)=>`<div class="effectUnit" id="${id}" role="group" aria-label="${L('Mode de lecture','Display mode')}"><button data-unit="results">${local?L('Classement','Ranking'):L('Cellules','Cells')}</button><button data-unit="effects">${local?L('Effet de Laminar','Laminar effect'):L('Paires','Pairs')}</button>${local?'':`<button data-unit="zones">${regionTitle}</button>`}</div>`;
 function effectName(kind,sub){
  return kind==='unchanged'&&sub!=='all'?effectLabels[kind]+' · '+sameLabels[sub]:effectLabels[kind]
 }
 function effectControls(local,counts,kind,sub,change){
  const host=$(local?'localEffects':'predEffects'),unit=$(local?'pairUnit':'predUnit');
  host.hidden=!kind;
  for(const btn of unit.children){
   const use=btn.dataset.unit==='effects';
   const active=btn.dataset.unit===(!local&&gain?'zones':kind?'effects':'results');
   btn.setAttribute('aria-pressed',String(active));
   btn.onclick=()=>{
    if(active)return;
    if(!local){
     action=null;gain=btn.dataset.unit==='zones'?'count':null;hotRegion=pinnedRegion=signFilter=null;
     if(gain){change(null,'all');frameRegion();return}
    }
    const available=counts||effectCatalog(group(key()).records,null).counts;
    const first=Object.keys(effectLabels).find(k=>available[k])||'corrected';
    change(use?first:null,'all')
   }
  }
  if(!kind){host.replaceChildren();return}
  host.innerHTML=`<div class="effectChoices" role="group" aria-label="${L('Changement de classement','Change in ranking')}">${Object.entries(effectLabels).map(([v,n])=>{
   const [ink,sign]=effectPalette[v];
   return `<button type="button" data-effect="${v}" aria-pressed="${v===kind}" style="--state:${ink}"><i>${sign}</i><span>${n}</span><b>${N(counts[v])}</b></button>`
  }).join('')}</div>`+(kind==='unchanged'?`<div class="sameChoices" role="group" aria-label="${effectLabels.unchanged}">${Object.entries(sameLabels).map(([v,n])=>`<button data-same="${v}" aria-pressed="${v===sub}">${n}<b>${N(v==='all'?counts.unchanged:counts[v])}</b></button>`).join('')}</div>`:'');
  for(const b of host.querySelectorAll('[data-effect]'))b.onclick=()=>change(b.dataset.effect,'all');
  for(const b of host.querySelectorAll('[data-same]'))b.onclick=()=>change(kind,b.dataset.same)
 }
 function changeEffect(kind,sub){
  effect=kind;same=sub;preview=null;memory.clear();refresh(true);persistFilter();update()
 }
 function peerEffectCounts(peers){
  const counts={corrected:0,introduced:0,unchanged:0,ok:0,miss:0};
  for(const r of peers){
   counts[r.effect]++;
   if(r.effect==='unchanged')counts[r.outcome]++
  }
  return counts
 }

 const categories=()=>ranking()?{ok:L('Sans erreur','All correct'),miss:L('Tous faux','All incorrect'),mixed:L('Mixtes','Mixed'),...(!xenium?{unpaired:L('Sans paire','Unpaired')}:{})}:{ok:L('Correctes','Correct'),miss:L('Erreurs','Incorrect')};
 const summary=item=>pair&&pair.center.field===item.field?
  (item===pair.center?L('Centre','Center'):pairStatus(item))+' · '+L('Score ','Score ')+pairScore(item.score):effect?
  effectLabels[effect]+' · '+pairTotal(group(item.field).catalog.degree.get(item.id)):ranking()?item.total?item.wins+' / '+item.total+L(' classements corrects',' correctly ranked'):L('Score sans paire comparable','Score without a matching pair'):
  L('Comptage · ','Counts · ')+names[item.observed]+L('  /  Prédiction · ','  /  Prediction · ')+names[item.predicted];
 function group(k){
  if(!memory.has(k)){
   const records=recordsForTest(k,topic,config),counts={ok:0,miss:0,mixed:0,unpaired:0};
   for(const r of records)counts[r.outcome]++;
   const catalog=effect?effectCatalog(records,effect,same):null;
   const list=gain?records:catalog?records.filter(r=>catalog.degree.has(r.id)):records.filter(r=>choice==='all'||r.outcome===choice);
   memory.set(k,{records,list,counts,catalog,byId:new Map(list.map(r=>[r.id,r]))})
  }
  return memory.get(k)
 }
 const holder=document.createElement('section');
 holder.id='predPanel';
 const h=$('view').querySelector('h2');h.after(holder);
 const name=L('Prédictions','Predictions');
 const toggle=document.createElement('button');toggle.type='button';toggle.id='predSwitch';
 toggle.title=name;toggle.setAttribute('aria-label',name);toggle.setAttribute('aria-controls','predPanel');
 toggle.innerHTML=`<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 4h16l-6.2 7v5l-3.6 1v-6Z"/></svg><span>${name}</span>`;
 $('fieldInfo').before(toggle);
 holder.innerHTML=`<div class="predTop"><h2>${name}</h2><button id="predOff" aria-label="${L('Fermer le filtre','Close filter')}" title="${L('Fermer le filtre','Close filter')}">×</button></div>
 <label class="gridlabel">${L('Test de l’étude','Study test')}<select id="predTopic">${options(topics,topic)}</select></label>
 ${modeButtons('predUnit')}
 <div id="clickChoice" role="group" aria-labelledby="clickLabel"><span id="clickLabel">${L('Au clic','Click')}</span><button id="pickCell">${xenium?L('Cellule 2D','2D cell'):L('Cellule 3D','3D cell')}</button><button id="pickResult"></button></div>
 <div id="predMethod"></div><a id="labLink"></a><a id="weightLink" hidden></a><div id="gainArea" hidden></div><div id="rankForm" class="rankForm" hidden></div><div class="effectControls" id="predEffects" hidden></div>
 <div id="predOutcomes" role="group" aria-label="${L('Filtrer les résultats','Filter outcomes')}"></div>
 <label class="predSolo"><input type="checkbox" id="predOnly">${L('Masquer le reste de la coupe','Hide remaining tissue')}</label>
 <div id="predCount" role="status"></div>
 <div id="predNav"><button id="predPrev" aria-label="${L('Cellule précédente','Previous cell')}">‹</button><button id="predLocate"></button><button id="predNext" aria-label="${L('Cellule suivante','Next cell')}">›</button></div>
 <div id="predReadout" aria-live="polite"></div><p id="predExplanation"></p>`;
 const params=(keepPair=true)=>enabled?{pred:topic,result:choice,isolate:+solo,...(topic==='ACTA2'?rankParams(config):{}),...(gain?{gain,...(keepPair&&pinnedRegion?{region:pinnedRegion}:{}),...(keepPair&&signFilter?{sign:signFilter}:{})}:effect?{effect,same}:{}),...(keepPair&&pair?{pair:pair.center.id,...(pair.effect!==effect||pair.same!==same?{localEffect:pair.effect||'off',localSame:pair.same}:{}),...(pair.comparing?{compare:pair.pinned}:{})}:{})}:{};
 function persistFilter(){
  const url=new URL(location);
  for(const key of ['pred','result','isolate','pair','compare','effect','same','localEffect','localSame','gain','region','sign','model','pool','fitSet','inputs'])url.searchParams.delete(key);
  for(const [k,v]of Object.entries(params()))url.searchParams.set(k,v);
  history.replaceState(null,'',url)
 }
 let pair=null,action=null;
 const cellClick=()=>enabled&&(action??!zonal());
 const analysisButtons=`<div class="cellActions"><button id="predCell">${xenium?L('Détail 2D','2D details'):L('Détail 3D','3D details')}</button><button id="predInspect">${L('Voisinage','Neighborhood')}</button></div>`;
 function syncClick(){
  $('pickCell').setAttribute('aria-pressed',String(cellClick()));
  $('pickResult').setAttribute('aria-pressed',String(!cellClick()));
  $('pickResult').textContent=zonal()?regionName:pair?L('Partenaire','Partner'):effect?L('Paires','Pairs'):L('Résultat','Result')
 }
 $('pickCell').onclick=()=>{action=true;syncClick();update()};
 $('pickResult').onclick=()=>{action=false;syncClick();update()};
 const canRead=(k,id)=>enabled&&!zonal()&&!pair&&!!hit(k,id);
 const cellHint=()=>zonal()&&!cellClick()?netHint:enabled&&!cellClick()?
  (pair?L('Choisir un partenaire sur la coupe','Pick a partner on the section'):L('Cliquer sur un résultat coloré','Click a colored result')):
  xenium?L('Cliquer pour isoler une cellule en 2D','Click to isolate a cell in 2D'):L('Cliquer pour isoler une cellule en 3D','Click to isolate a cell in 3D');
 const pairNames={mixed:L('Centre','Center'),ok:L('Bien classées','Correct'),miss:L('Mal classées','Incorrect')};
 const labelId=id=>(xenium?L('Indice ','Index '):'#')+id;
 const currentPair=k=>pair&&pair.center.field===k?pair:null;
 function previewChange(k,id){
  if(!effect||pair||!enabled)return;
  if(preview?.field===k&&preview?.id===id||!preview&&id==null)return;
  preview=id==null?null:{field:k,id};update()
 }
 const canPreview=()=>!!effect&&enabled&&!pair;
 const matches=row=>pair.effect?effectMatches(row,pair.effect,pair.same):pair.filter==='all'||row.outcome===pair.filter;
 const pairTarget=()=>pair.hover??pair.pinned;
 const pairStatus=peer=>peer.outcome==='ok'?L('Paire bien classée','Correctly ranked pair'):L('Paire mal classée','Incorrectly ranked pair');
 const pairScore=v=>N(v,pair.precision);
 function fitPairs(){
  if(!pair)return;
  framePairs([pair.center.id,...pair.peers.filter(matches).map(row=>row.id)])
 }
 function clearPairs(restore=true){
  if(!pair)return;
  const before=pair.frame;
  pair=null;preview=null;holder.classList.remove('hasPairs');syncClick();
  if(restore&&before)restoreCamera(before);
 }
 function backFromPairs(){
  if(!pair)return false;
  clearPairs();picked=null;detail();if(gain)showGain();activate(true);persistFilter();update();return true
 }
 function showPairResult(){
  const target=pairTarget(),row=target==null?null:pair.byId.get(target);
  const el=$('pairResult'),c=pair.center;
  const btn=$('compareHoods');
  btn.disabled=pair.pinned==null;
  btn.textContent=L('Comparer les voisinages','Compare neighborhoods')+' ↗';
  for(const entry of $('pairList').children){
   const id=+entry.dataset.peer;
   entry.setAttribute('aria-pressed',String(pair.pinned===id));
   entry.classList.toggle('isCurrent',target===id)
  }
  if(!row){
   el.innerHTML=pair.effect&&!pair.peers.some(matches)?L('Aucune paire de ce type pour ce centre.','No such pair for this center.'):L('Choisissez une cellule dans la liste ou activez « Partenaire » pour la sélectionner sur la coupe.','Choose a cell in the list or set the click action to Partner to select it on the section.');
   el.style.removeProperty('--state')
  }else{
   const [ink,symbol]=pair.effect?effectPalette[row.effect]:predPalette[row.outcome];
   const higher=c.pos?c:row,lower=c.pos?row:c;
   const op=higher.score>lower.score?'&gt;':'&lt;';
   el.style.setProperty('--state',ink);
   const title=pair.effect?(row.effect==='unchanged'?sameLabels[row.outcome]:row.effect==='corrected'?L('Erreur corrigée','Error corrected'):L('Erreur introduite','Error introduced')):pairStatus(row);
   const before=higher.base>lower.base?'&gt;':'&lt;';
   const digits=(a,b)=>{let n=3;while(n<12&&N(a,n)===N(b,n))n++;return n};
   const precision=digits(higher.base,lower.base);
   const baseline=`<div>${!xenium&&config.pre===1?L('RVB','RGB'):L('Référence','Reference')} · ${N(higher.base,precision)} ${before} ${N(lower.base,precision)}</div>`;
   el.innerHTML=`<b><i>${symbol}</i>${title}</b><div>${L('Attendu','Expected')}  ·  ${labelId(higher.id)} &gt; ${labelId(lower.id)}</div>${pair.effect?baseline:''}<div>${pair.effect?L('Avec Laminar','With Laminar'):L('Scores','Scores')}  ·  ${pairScore(higher.score)} ${op} ${pairScore(lower.score)}</div>`
  }
  update()
 }
 function hoverPeer(id){
  if(!pair)return;
  if(id===pair.center.id||!pair.byId.has(id))id=null;
  if(pair.hover===id)return;
  pair.hover=id;showPairResult()
 }
 function pinPeer(id,fromMap){
  if(!pair)return;
  pair.hover=null;
  pair.pinned=pair.pinned===id||id===pair.center.id?null:id;
  if($('view').hidden)activate(false);
  const row=$('pairList').querySelector('[data-peer="'+id+'"]');
  if(row&&fromMap){
   const list=$('pairList');
   list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2;
   $('side').scrollTop=0
  }
  showPairResult();
  if(pair.pinned!=null){
   const el=$('compareHoods'),side=$('side'),box=el.getBoundingClientRect(),area=side.getBoundingClientRect();
   if(box.top<area.top+86||box.bottom>area.bottom)side.scrollTop+=box.top-area.top-95
  }
 }
 function changeLocalEffect(kind,sub){
  pair.effect=kind;pair.same=sub;pair.filter='all';
  filterPairs('all');persistFilter();
  if(pair.peers.some(matches))fitPairs()
 }
 function filterPairs(value){
  $('pairFilters').hidden=!!pair.effect;
  effectControls(true,peerEffectCounts(pair.peers),pair.effect,pair.same,changeLocalEffect);
  pair.filter=value;pair.hover=null;pair.pinned=null;pair.image=null;
  for(const button of $('pairFilters').children)button.setAttribute('aria-pressed',String(value===button.dataset.pairs));
  $('pairList').replaceChildren();
  for(const row of pair.peers.filter(matches)){
   const [ink,symbol]=pair.effect?effectPalette[row.effect]:predPalette[row.outcome];
   const el=document.createElement('button');el.type='button';
   el.dataset.peer=row.id;el.dataset.rank=row.outcome;el.dataset.change=row.effect;
   el.style.setProperty('--state',ink);
   el.setAttribute('aria-label',labelId(row.id)+' · '+pairStatus(row)+' · '+pairScore(row.score));
   el.innerHTML=`<i>${symbol}</i><span>${labelId(row.id)}</span><b>${pairScore(row.score)}</b>`;
   el.onpointermove=e=>{if(e.pointerType!=='touch')hoverPeer(row.id)};
   el.onpointerleave=()=>hoverPeer(null);
   el.onfocus=()=>{if(el.matches(':focus-visible'))hoverPeer(row.id)};
   el.onblur=()=>hoverPeer(null);
   el.onclick=()=>pinPeer(row.id,false);
   $('pairList').append(el)
  }
  $('pairList').scrollTop=0;
  showPairResult()
 }
 function pairDetails(){
  const c=pair.center,box=$('predReadout');
  pair.precision=3;
  while(pair.precision<12&&pair.peers.some(row=>pairScore(row.score)===pairScore(c.score)))pair.precision++;
  const condition=xenium?
   (c.pos?L('Fibroblaste à 20 µm ou moins','Fibroblast within 20 µm'):L('Aucun fibroblaste à 20 µm ou moins','No fibroblast within 20 µm')):
   (c.pos?L('ACTA2 détecté dans le voisinage fibroblastique','ACTA2 detected in fibroblast-like neighbors'):L('ACTA2 non détecté dans le voisinage fibroblastique','No ACTA2 detected in fibroblast-like neighbors'));
  const how=xenium?
   L('Le centre ayant un fibroblaste à 20 µm ou moins doit obtenir le score le plus élevé.','The center with a fibroblast within 20 µm should have the higher score.'):
   rankLabels.pool[config.pool]+'. '+L('Le score attendu est plus élevé du côté où au moins un voisin de profil fibroblastique exprime ACTA2.','The center with ACTA2 in at least one fibroblast-like neighbor should score higher.');
  holder.classList.add('hasPairs');syncClick();
  box.innerHTML=`<div class="pairTools"><button id="pairBack">← ${gain?regionTitle:L('Prédictions','Predictions')}</button><button id="pairFit">${L('Recadrer','Fit pairs')}</button></div>
   <div class="pairHead"><strong>${L('Comparaisons','Cell comparisons')} · ${labelId(c.id)}</strong>
   <small>${topics[topic]}${xenium?"":" · "+rankLabels.model[config.model]} · ${L('zone ','region ')}${c.zone}</small></div>
   ${gain?'':`<button id="pairToMap">${L('Gain net de la zone','Regional net gain')} · ${c.zone} ↗</button>`}
   <div class="pairSource"><b><i>A</i>${c.outcome==='mixed'?L('Centre · bilan mixte','Center · mixed results'):L('Centre sélectionné','Selected center')}</b><strong>${pairScore(c.score)}</strong><small>${condition}</small></div>
   ${analysisButtons}
   ${modeButtons('pairUnit',true)}
   <div class="effectControls" id="localEffects" hidden></div>
   <div id="pairFilters"  role="group" aria-label="${L('Filtrer les paires','Filter pairs')}">
   ${[['all',L('Toutes','All'),c.total],['ok',pairNames.ok,c.wins],['miss',pairNames.miss,c.total-c.wins]].map(([v,n,count])=>`<button data-pairs="${v}" style="--state:${predPalette[v]?.[0]||'var(--line)'}"><b>${v==='all'?'':`<i>${predPalette[v][1]}</i>`}${count}</b><span>${n}</span></button>`).join('')}</div>
   <button id="compareHoods" disabled></button>
   <div id="pairResult" role="status"></div>
   <div class="pairTitles"><span>${L('Cellules comparées','Compared cells')}</span><span>${L('Score brut','Raw score')} ↓</span></div>
   <div id="pairList"></div>
   <p>${how} ${L('Les traits relient les cellules comparées dans la même zone. Le rayon de 20 µm sert à définir le voisinage de chacune.','Lines link cells compared in the same region. The 20 µm radius defines each cell’s own neighborhood.')}</p>`;
  $('compareHoods').onclick=()=>{
   const peer=pair?.byId.get(pair?.pinned);
   if(!peer||peer===pair.center||pair.comparing)return;
   pair.hover=null;
   compareNeighborhoods({
    source:neighborhoodSource(),center:pair.center,peers:pair.peers.filter(matches),peer,
    onPeer:item=>{
     pair.comparing=true;pair.pinned=item.id;pair.hover=null;showPairResult();persistFilter()
    },
    onClose:()=>{
     if(!pair)return;
     pair.comparing=false;pair.hover=null;showPairResult();persistFilter();
     const row=$('pairList').querySelector('[data-peer="'+pair.pinned+'"]');
     if(row)$('pairList').scrollTop=row.offsetTop-($('pairList').clientHeight-row.offsetHeight)/2;
     $('compareHoods').focus({preventScroll:true})
    }
   })
  };
  if($('pairToMap'))$('pairToMap').onclick=()=>{
   const zone=pair.center.zone;
   clearPairs(false);gain='count';signFilter=hotRegion=null;pinnedRegion=zone;
   changeEffect(null,'all');frameRegion()
  };
  $('pairBack').onclick=backFromPairs;$('pairFit').onclick=fitPairs;
  for(const button of $('pairFilters').children)button.onclick=()=>filterPairs(button.dataset.pairs);
  $('predCell').onclick=()=>inspect(c);$('predInspect').onclick=()=>inspect(c,true);
  filterPairs('all');$('side').scrollTop=0
 }
 let restored=false;
 function restorePair(){
  if(restored||!enabled||!q.has('pair')||!/^\d+$/.test(q.get('pair')))return;
  restored=true;
  const item=group(key()).byId.get(+q.get('pair'));
  if(item&&(gain?item.total&&item.zone===pinnedRegion:item.outcome==='mixed'||effect)){
   select(item.id);
   if(pair&&q.has('localEffect'))changeLocalEffect(Object.hasOwn(effectPalette,q.get('localEffect'))?q.get('localEffect'):null,Object.hasOwn(sameLabels,q.get('localSame'))?q.get('localSame'):'all');
   const id=+q.get('compare');
   if(q.has('compare')&&pair&&id!==item.id&&pair.byId.has(id)&&matches(pair.byId.get(id))){
    pinPeer(id,false);$('compareHoods').click()
   }
  }
 }

 function detail(){
  const box=$('predReadout');
  const item=picked;
  $('predLocate').textContent=effect?L('Localiser une paire','Locate a pair'):item?L('Recentrer ici','Center here'):L('Localiser une cellule','Locate a cell');
  if(!item){box.replaceChildren();return}
  const [ink,symbol]=predPalette[item.outcome];
  const heading=xenium?L('Zone ','Region ')+item.zone+L(' · indice ',' · index ')+item.id:'#'+item.id+' · '+L('zone ','region ')+item.zone;
  const title=ranking()?categories()[item.outcome]:item.outcome==='ok'?L('Correcte','Correct'):L('Erreur','Incorrect');
  const lines=ranking()?[
    [xenium?L('Fibroblaste à ≤ 20 µm','Fibroblast within 20 µm'):L('ACTA2 chez un voisin fibroblastique','ACTA2 in a fibroblast-like neighbor'),item.pos?L('Oui','Yes'):L('Non','No')],
    [L('Score brut','Raw score'),N(item.score,3)],
    [L('Paires bien classées','Correctly ranked pairs'),item.total?item.wins+' / '+item.total:'—']
   ]:[
    [L('Profil dominant estimé','Estimated leading profile'),names[item.observed]],
    [L('Centre et voisins ×10','Center and neighbors ×10'),names[item.predicted]],
    [L('Centre seul ×10','Center only ×10'),names[item.center10]],
    [L('Centre seul ×1','Center only ×1'),names[item.center]],
    [L('ARN du profil dominant','RNA of leading profile'),N(item.counts[item.observed])+' / '+N(item.counts.reduce((x,y)=>x+y,0))]
   ];
  box.innerHTML=`<div class="predTag">${heading} <strong style="--state:${ink}"><i>${symbol}</i>${title}</strong></div>
   <dl>${lines.map(([t,v])=>`<dt>${t}</dt><dd>${v}</dd>`).join('')}</dl>
   ${analysisButtons}`;
  $('predCell').onclick=()=>inspect(item);$('predInspect').onclick=()=>inspect(item,true)
 }
 function refresh(reset=false){
  const k=key();
  if(!reset&&shownKey===k)return;
  if(shownKey&&shownKey!==k)pinnedRegion=hotRegion=signFilter=null;
  clearPairs(shownKey===k);shownKey=k;picked=null;preview=null;
  h.hidden=enabled;holder.hidden=!enabled;document.body.classList.toggle('predictions',enabled);
  toggle.setAttribute('aria-pressed',String(enabled));toggle.setAttribute('aria-expanded',String(enabled));
  if(!enabled)return;
  if(!Object.hasOwn(categories(),choice))choice='all';
  if(!ranking()){gain=null;effect=null;same='all'}
  holder.classList.toggle('hasGain',!!gain);$('gainArea').hidden=!gain;
  const {records,list,counts,catalog}=group(k);
  $('predUnit').hidden=!ranking();$('predOutcomes').hidden=!!effect;
  effectControls(false,catalog?.counts,effect,same,changeEffect);
  syncClick();const ts=categories(),rank=ranking();
  $('predMethod').textContent=xenium?L('Fig. 15C · modèle avec RVB Laminar · 20 µm','Fig. 15C · model with Laminar RGB · 20 µm'):rank?L('15C.8g · Laminar 1 024 D + contrôles · 20 µm','15C.8g · Laminar 1,024 D + controls · 20 µm'):L('Laminar · centre et voisins ×10 · 20 µm','Laminar · center and neighbors ×10 · 20 µm');
  if(effect||gain||topic==='ACTA2'&&Object.keys(rankParams(config)).length)$('predMethod').textContent=modelNote();
  const source=topic==='IGFBP7'||topic==='CALD1';
  $('labLink').href=source?labURL('sources',{gene:topic}):labURL(xenium?'xenium':'cosmx',{unit:k,...(xenium?{}:rankParams(config))});
  $('labLink').textContent=(source?L('Comparer les fichiers','Compare files'):L('Comparer les zones et exporter','Compare regions and export'))+' ↗';
  $('weightLink').hidden=topic!=='ACTA2'||!['4_13','6_4'].includes(k);
  $('weightLink').href=labURL('weights',{unit:k});
  $('weightLink').textContent=L('Pondération · 1 024 D contre RVB','Weighting · 1,024 D vs RGB')+' ↗';
  $('rankForm').hidden=topic!=='ACTA2'||!gain;
  $('rankForm').innerHTML=topic==='ACTA2'?rankPickers(config,'rank-'):'';
  for(const el of $('rankForm').querySelectorAll('select'))el.onchange=()=>{
   config=changeConfig(config,el.dataset.rankOption,el.value);
   memory.clear();regionCache.clear();signFilter=null;
   refresh(true);persistFilter();update()
  };
  if(gain){$('predReadout').replaceChildren();showGain();return}
  $('predOnly').checked=solo;
  $('predOutcomes').innerHTML=`<button data-outcome="all" aria-pressed="${choice==='all'}"><span>${L('Avec prédiction','With predictions')}</span><b>${N(records.length)}</b></button>`+
    Object.entries(ts).map(([v,n])=>`<button type="button" style="--state:${predPalette[v][0]}" data-outcome="${v}" aria-pressed="${v===choice}" ${counts[v]===0&&v!==choice?'disabled':''}><i aria-hidden="true">${predPalette[v][1]}</i><span>${n}</span><b>${N(counts[v])}</b></button>`).join('');
  for(const el of $('predOutcomes').children)el.onclick=()=>{
   choice=el.dataset.outcome;memory.clear();refresh(true);persistFilter();update();
   $('predOutcomes').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
  };
  $('predNav').hidden=!list.length;
  const available=records.length>0;
  $('predCount').innerHTML=available?`<b>${N(list.length)} / ${N(records.length)}</b> · ${xenium?L('coupe','section'):L('champ','field')} ${k}${!list.length?' · '+L('Aucun résultat dans cette catégorie.','No results in this category.'):''}`:
  `<p>${L('Aucune prédiction conservée pour ce test dans ','No saved prediction for this test in ')}${k}.</p>`+(xenium?'':`<a href="./${url('5_16',{pred:topic})}">${L('Ouvrir un champ évalué','Open a tested field')} · 5_16 ↗</a>`);
  $('predExplanation').textContent=rank?
   (xenium?L('Chaque paire compare deux centres tumoraux de la même zone, l’un proche d’un fibroblaste, l’autre éloigné. Le plus proche doit obtenir le score le plus élevé. ','Each pair compares two tumor centers in one region, one near a fibroblast and the other farther away. The closer one should score higher. '):L('Même zone. Le score doit être plus élevé pour le centre dont au moins un de ces voisins exprime ACTA2. ','Same region. The center with ACTA2 in at least one of these neighbors should rank higher. '))+
    L('La couleur résume les classements de chaque cellule. Ils sont tous corrects, tous faux ou mixtes. Un résultat mixte combine réussites et erreurs.','Colors summarize pair rankings for each cell. Mixed means at least one correct and one incorrect ranking.')+
    (xenium?'':L(' Sans paire, la justesse est indéterminée.',' Unpaired scores cannot be judged.')):
    L('La couleur indique si le modèle centre et voisins retrouve le profil dominant estimé. La moyenne des vecteurs voisins est pondérée par leurs transcrits observés du gène. Le comptage exclut le centre.','Color shows whether the center and neighbors model recovers the estimated leading profile. The neighbor vectors are weighted by their observed transcript counts for the gene. The count excludes the center.');
  if(catalog){
   if(records.length)$('predCount').innerHTML=catalog.total?
    `<b>${N(catalog.edges.length)} / ${N(catalog.total)} ${L('paires','pairs')}</b> · ${N(list.length)} ${list.length===1?L('cellule distincte','distinct cell'):L('cellules distinctes','distinct cells')} · ${k}`+
     (list.length?'':`<p>${L('Aucune paire dans cette catégorie.','No pairs in this category.')}</p>`):
    L('Aucune paire comparable dans ce champ.','No comparable pairs in this field.');
   $('predExplanation').textContent=L('Chaque paire compte une fois. Les cellules colorées participent à au moins une paire du filtre. Une même cellule peut figurer dans plusieurs catégories. Survolez une cellule pour voir ses liens. Choisissez « Paires » au clic pour examiner ses comparaisons.','Each pair is counted once. Colored cells belong to at least one matching pair. A cell can occur in several categories. Hover over a cell to see its links. Set the click action to Pairs to inspect its comparisons.');
  }
  $('predPrev').setAttribute('aria-label',effect?L('Paire précédente','Previous pair'):L('Cellule précédente','Previous cell'));
  $('predNext').setAttribute('aria-label',effect?L('Paire suivante','Next pair'):L('Cellule suivante','Next cell'));
  detail()
 }
 function select(id,jump=false,partner=null,fromRegion=null){
  if(pair){if(pair.center.id===id)inspect(pair.center);else if(pair.byId.has(id))pinPeer(id,true);return}
  const g=group(key()),item=g.byId.get(id);if(!item)return;
  picked=item;activate(false);
  if(item.outcome==='mixed'||effect||gain){
   pair=comparisonSet(item,g.records);
   if(pair){
    pair.frame=saveCamera();preview=null;
    pair.effect=fromRegion||effect;pair.same=same;pairDetails();
    if(partner!=null&&pair.byId.has(partner))pinPeer(partner,false);
    fitPairs();persistFilter();return
   }
   toast(L('Comparaisons incomplètes pour cette cellule.','Incomplete comparisons for this cell.'))
  }
  detail();
  if(jump)locate(item);
  const b=$('predReadout'),side=$('side');
  if(b.getBoundingClientRect().bottom>side.getBoundingClientRect().bottom)side.scrollTop+=b.getBoundingClientRect().bottom-side.getBoundingClientRect().bottom+10;
  update()
 }
 const cycle=step=>{
  const {list,catalog}=group(key());if(!list.length||gain)return;
  if(catalog){
   const size=catalog.edges.length;
   catalog.cursor=catalog.cursor==null?(step<0?size-1:0):(catalog.cursor+step+size)%size;
   const [a,b]=catalog.edges[catalog.cursor];select(a.id,true,b.id);return
  }
  const index=!picked?(step<0?list.length-1:0):(list.indexOf(picked)+step+list.length)%list.length;
  select(list[index].id,true)
 };
 function change(value){
  action=null;enabled=value;
  activate(true);
  refresh(true);persistFilter();update()
 }
 $('predPrev').onclick=()=>cycle(-1);$('predNext').onclick=()=>cycle(1);
 $('predLocate').onclick=()=>cycle(picked?0:1);
 toggle.onclick=()=>{if(enabled&&$('view').hidden)activate(true);else change(!enabled)};
 $('predOff').onclick=()=>change(false);
 $('predOnly').onchange=e=>{solo=e.target.checked;persistFilter();update()};
 $('predTopic').onchange=e=>{topic=e.target.value;choice='all';memory.clear();refresh(true);persistFilter();update()};
 function hit(k,id){
  if(!enabled)return;
  if(!currentPair(k))return group(k).byId.get(id);
  const row=pair.byId.get(id);return row&&(row===pair.center||matches(row))?row:null
 }
 function caption(k){
  if(zonal()){
   const z=study(k).regions.get(pinnedRegion);
   return topics[topic]+(xenium?'':' · '+rankLabels.model[config.model])+' · '+regionTitle+' · '+(gain==='points'?L('points de %','percentage points'):L('paires','pairs'))+(signFilter?' · '+signText[signFilter]:'')+(z?' · '+z.zone+' '+gainLabel(z)+' / '+pairTotal(z.total):'')
  }
  if(currentPair(k)){
   const c=pair.center;
   return topics[topic]+' · '+labelId(c.id)+' · '+c.zone+' · '+(pair.effect?effectName(pair.effect,pair.same):pair.filter==='all'?L('Toutes les paires','All pairs'):pairNames[pair.filter])+' · '+(pair.effect?pairTotal(pair.peers.filter(matches).length):c.wins+'/'+c.total+L(' bien classées',' correctly ranked'))
  }
  const {list,records,catalog}=group(k),tags=categories();
  if(catalog)return topics[topic]+' · '+effectName(effect,same)+' · '+N(catalog.edges.length)+' / '+N(catalog.total)+L(' paires',' pairs');
  return topics[topic]+' · '+(choice==='all'?L('Avec prédiction','With predictions'):tags[choice])+' · '+N(list.length)+' / '+N(records.length)
 }
 function paint(ctx,k,w,h,scale,geometry,mini=false){
  if(!enabled)return;
  const {list,records,catalog}=group(k);
  ctx.save();
  ctx.fillStyle=solo?'#080f19':'rgba(5,12,22,.83)';ctx.fillRect(0,0,w,h);
  const active=currentPair(k);
  const focus=!mini&&picked?.field===k?picked:null;
  const rows=active?active.peers.filter(matches):list;
  const target=active&&!mini?pairTarget():null;
  const kind=active?active.effect:effect;
  const probe=!active&&!mini&&catalog&&preview?.field===k?preview.id:null;
  const adjacent=probe!=null?new Set(catalog.partners.get(probe)):null;
  const resolved=new Map();
  function link(a,b,color,thick,dashed){
   if(!a||!b)return;
   ctx.save();ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
   ctx.lineWidth=thick+2;ctx.strokeStyle='#071327aa';ctx.stroke();
   ctx.strokeStyle=color;ctx.lineWidth=thick;
   if(dashed)ctx.setLineDash([6,5]);
   ctx.stroke();ctx.restore()
  }
  if(!active&&!mini&&catalog){
   const tint=effectPalette[kind][0];
   if(adjacent){
    const ref=geometry(probe,true);
    for(const id of adjacent)link(ref,geometry(id,true),tint,1.8,kind==='introduced')
   }else if(rows.length<=128||scale>.7){
    const visibleIds=new Set(),pending=[];
    for(const item of rows){
     const shape=geometry(item.id);resolved.set(item.id,shape);
     if(shape&&shape[0]>=0&&shape[0]<w&&shape[1]>=0&&shape[1]<h)visibleIds.add(item.id)
    }
    for(const id of visibleIds){
     for(const other of catalog.partners.get(id))if(id<other&&visibleIds.has(other))pending.push([id,other]);
     if(pending.length>40)break
    }
    if(pending.length<=40)for(const [a,b] of pending)link(resolved.get(a),resolved.get(b),tint,1.5,kind==='introduced')
   }
  }
  if(active&&!mini){
   // In dense regions draw only the link currently being inspected.
   const ref=geometry(active.center.id,true);
   if(ref)for(const peer of rows){
    if(target==null?rows.length>8:target!==peer.id)continue;
    const dest=geometry(peer.id,true);if(!dest)continue;
    link(ref,dest,kind?effectPalette[kind][0]:predPalette[peer.outcome][0],target===null?1.5:2.6,kind?kind==='introduced':peer.outcome==='miss')
   }
  }
  let visible=0;
  const draw=(item,highlight=false)=>{
   const shape=resolved.has(item.id)?resolved.get(item.id):geometry(item.id);if(!shape)return;
   const [x,y,points]=shape;
   if(item!==active?.center&&!(highlight&&!active&&!catalog)&&x>=0&&y>=0&&x<w&&y<h)visible++;
   const [ink,symbol]=item===active?.center?[predPalette.mixed[0],'A']:kind?effectPalette[kind]:predPalette[item.outcome];
   ctx.beginPath();
   for(const point of points)ctx.lineTo(point[0],point[1]);
   ctx.closePath();ctx.fillStyle=ink;ctx.fill();
   ctx.lineJoin='round';
   if(!mini&&scale>.55){ctx.lineWidth=clamp(scale*.35,.27,1.3);ctx.strokeStyle='#071327';ctx.stroke()}
   if(highlight&&!mini){
    ctx.lineWidth=4;ctx.strokeStyle='#08121c';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke()
   }
   if(!mini&&scale>1.6){
    const size=clamp(scale*3.1,9,16);
    ctx.font='bold '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#061423';ctx.fillText(symbol,x,y)
   }
  };
  for(const item of rows){
   const highlight=target===item.id||probe===item.id;
   ctx.globalAlpha=adjacent&&!highlight&&!adjacent.has(item.id) ? .18 : target!=null&&!highlight ? .52 : 1;
   draw(item,highlight)
  }
  ctx.globalAlpha=1;
  if(active)draw(active.center,true);else if(focus)draw(focus,true);
  if(!mini){
   const inView=cellTotal(visible)+L(' à l’écran',' in view');
   let line;
   if(active){
    const status=kind?effectName(kind,pair.same)+' · ':'';
    line=status+labelId(active.center.id)+' · '+active.center.zone+'   /   '+N(visible)+' '+L('sur ','of ')+pairTotal(rows.length)
   }else if(catalog){
    line=effectName(kind,same)+' · '+(adjacent?labelId(probe)+' · '+pairTotal(adjacent.size):inView)
   }else line=topics[topic]+(choice==='all'?'':' · '+categories()[choice])+' · '+inView;
   ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='500 12px system-ui';
   const length=Math.min(w-18,ctx.measureText(line).width+18);
   ctx.fillStyle='rgba(8,16,30,.94)';ctx.fillRect(9,8,length,26);ctx.fillStyle='#f6f9ff';ctx.fillText(line,18,21,length-16);
   if(!visible){
    const str=active&&!rows.length?L('Aucune paire de ce type','No matching pairs'):active?L('Paires hors cadre · Recadrer','Pairs out of view · Fit pairs'):!records.length?L('Aucune prédiction disponible','No predictions available'):list.length?L('Aucun centre visible · Utiliser « Localiser »','No visible centers · Use Locate'):L('Aucune cellule pour ce filtre','No cells match this filter');
    ctx.fillStyle='rgba(8,16,30,.93)';ctx.fillRect(0,h/2-19,w,38);ctx.textAlign='center';ctx.fillStyle='#f6f9ff';ctx.fillText(str,w/2,h/2,w-16)
   }
  }
  ctx.restore()
 }
 refresh(true);
 function map(ctx,k,geometry){
  const g=currentPair(k)||group(k);
  if(!g.image||g.solo!==solo){
   const image=document.createElement('canvas');image.width=600;image.height=250;
   paint(image.getContext('2d'),k,600,250,0,geometry,true);g.image=image;g.solo=solo
  }
  ctx.drawImage(g.image,0,0)
 }
 function legend(ctx,x,y,width,k=key()){
  ctx.save();ctx.font='600 12px system-ui';ctx.textAlign='left';ctx.textBaseline='middle';
  const active=currentPair(k),kind=active?active.effect:effect;
  const labels=zonal()?Object.keys(signText).filter(t=>t!=='na'||!xenium).map(t=>[signInk[t],signSymbol[t]+' '+signText[t]]):kind?[...(active?[[predPalette.mixed[0],pairNames.mixed]]:[]),[effectPalette[kind][0],effectPalette[kind][1]+' '+effectLabels[kind]]]:
   Object.entries(active?pairNames:categories()).map(([k,v])=>[predPalette[k][0],predPalette[k][1]+' '+v]);
  const full=labels.reduce((n,[,label])=>n+ctx.measureText(label).width+16,-16);
  ctx.translate(x,y);ctx.scale(Math.min(1,width/full),1);
  let u=0;
  for(const [color,label]of labels){ctx.fillStyle=color;ctx.fillText(label,u,0);u+=ctx.measureText(label).width+16}
  ctx.restore()
 }
 const actViews=new Map();
 function actView(k){
  if(!window.neighborStudy?.[k])return;
  const cfg=topic==='ACTA2'?config:rankConfig(new URLSearchParams()),id=k+':'+cfg.slot+':'+cfg.level;
  if(!actViews.has(id)){
   const f=window.atlasRank[k],scores={},zones={};
   for(const [idx,original] of Object.entries(window.neighborStudy[k].scores)){
    scores[idx]={...original,pairs:0,scores:f.scores[idx][cfg.slot]}
    zones[original.zone]={pairs:0,rates:[0,0,0]}
   }
   for(const [a,b,level]of f.pairs){
    if(level<cfg.level)continue;
    const pos=scores[a],neg=scores[b],z=zones[pos.zone];
    pos.pairs++;neg.pairs++;z.pairs++;
    for(let i=0;i<3;i++)z.rates[i]+=Number(pos.scores[i]>neg.scores[i])
   }
   for(const z of Object.values(zones))z.rates=z.pairs?z.rates.map(v=>100*v/z.pairs):[];
   actViews.set(id,{zones,scores})
  }
  return {...actViews.get(id),config:cfg}
 }
 return {actView,on,hit,cellClick,cellHint,canRead,only:()=>solo&&!zonal(),select,params,paint,map,refresh,caption,zonal,paintZones,zoneClick,zoneHover,netHint,summary,legend,restorePair,hoverPeer,backFromPairs,currentPair,previewChange,canPreview}
}


// Expose the guide's drawing engine to the same controls as CosMx.
// Its original menus are not part of this workspace.
function attachSectionEngine(){
 window.bridge={
  state:()=>({layer:lay,cmp,split,mode,band:bandAt(view.s),auto:automatic,scale:view.s,zoom:view.s/minScale(),x:-view.ox/view.s,y:-view.oy/view.s,w:area.width/view.s,h:area.height/view.s}),
  zoom:ratio=>magnify(area.width/2,area.height/2,ratio),preset:key=>frameForLayer(key),
  layer:key=>setLayer(key),toggle:()=>{cmp=!cmp;refresh()},
  centerCell:(x,y,r,duration,preserve=false,fitScale=null)=>{
   releaseView();
   const [u,v]=midpoint(),s0=view.s,start=performance.now();
   const goal=fitScale??Math.min(35,.415*Math.min(area.width,area.height)/(r+10));
   if(cmp&&!preserve)split=.87;
   automatic=false;applyLayer('cells');refresh();
   const step=now=>{
    const t=reduced.matches?1:Math.max(0,Math.min(1,(now-start)/duration)),e=t*t*(3-2*t);
    const scale=s0*Math.pow(goal/s0,e);
    const w=goal===s0?e:(1-Math.pow(s0/goal,e))/(1-s0/goal);
    centerView(scale,u+(x-u)*w,v+(y-v)*w);
    if(t===1)frameId=0;
    draw();
    if(t<1)frameId=requestAnimationFrame(step)
   };
   step(start)
  },
  move:(x,y)=>{releaseView();centerView(view.s,x,y);requestPaint()},
  split:v=>{split=v;moving();requestPaint()},
  color:v=>{cmp=false;mode=v;refresh()},
  coords:(x,y)=>[(x-view.ox)/view.s,(y-view.oy)/view.s],
  cellAt:(x,y,include)=>{
   const a=tissue;
   let j=-1,dist=Infinity;
   for(let i=0;i<a.n;i++){
    const dx=x-a.x[i],dy=y-a.y[i],p=a.p[i];
    if(!p||Math.abs(dx)>80||Math.abs(dy)>80||(include&&!include(i)))continue;
    let hit=false;
    for(let b=0,h=p.length-2;b<p.length;h=b,b+=2){
     const u=p[b]/2,v=p[b+1]/2,t=p[h]/2,w=p[h+1]/2;
     if((v>dy)!==(w>dy)&&dx<(t-u)*(dy-v)/(w-v)+u)hit=!hit
    }
    const distance=dx*dx+dy*dy;
    if(hit&&distance<dist){dist=distance;j=i}
   }
   if(j<0)return null;
   return {j,x:a.x[j],y:a.y[j],type:a.l[j],color:'#'+a.c[j],n:a.t[j],p:a.p[j]}
  },
  centers:()=>({x:tissue.x,y:tissue.y}),tissue:()=>tissue,
  legend:()=>({items:KS.map((k,i)=>[k,labMap[k],countLabels(referenceLayer())[k]||0,sel.has(k),i]),layer:lay}),
  hover:i=>{hov=i<0?null:KS[i];requestPaint()},
  select:i=>{hov=null;if(i<0)sel.clear();else{const k=KS[i];if(sel.has(k))sel.delete(k);else sel.add(k)}refresh()}
 };
 const baseDraw=draw;
 let filtered=false;
 window.bridge.filter=value=>{
  if(filtered===value)return;
  filtered=value;document.documentElement.classList.toggle('predView',filtered);draw()
 };
 draw=function(){
  const old=cmp;
  if(filtered)cmp=false;
  try{baseDraw()}finally{cmp=old}
  window.parent.sectionChanged?.()
 };
 frameForLayer('bins32');window.parent.sectionChanged?.()
}
async function openSection(k){
 const o=windows2D[k],keys=Object.keys(windows2D),i=keys.indexOf(k),ref=k==='10x'?L('Annotations','Annotations'):L('Profil estimé','Estimated profile');
 document.body.classList.add('view','xview');gallery.hidden=true;stage.hidden=false;
 document.title=xeniumTitle(k)+' · Xenium · Succinylation Atlas';
 viewerNav(k,sectionOptions(k)+optionsAmas(await loadAmas(),''),'');
 $('choose').onchange=e=>allerVers(e.target.value);
 $('prev').onclick=()=>location.assign(sectionUrl(keys[(i+keys.length-1)%keys.length],forecasts.params(false)));
 $('next').onclick=()=>location.assign(sectionUrl(keys[(i+1)%keys.length],forecasts.params(false)));
 const title=L('Champ de tissu','Tissue field');
 const note=k==='10x'?L('Annotations de la coupe 10x.','Reference 10x labels.'):L('Profils de Vérone estimés à partir des ARN spatiaux.','Verona profiles estimated from spatial RNA.');
 const res={auto:'Auto',bins128:'128 µm',bins64:'64 µm',bins32:'32 µm',bins16:'16 µm',bins8:'8 µm',cells:L('Cellules','Cells'),tx:L('Transcrits','Transcripts')};
 stage.innerHTML=`${workspaceTools()}<div id="desk">${viewSurface()}<aside id="side">${viewerTabs()}
 <div id="view" class="panel"><h2>${title}</h2><canvas id="minimap" width="600" height="250" aria-label="${L('Mini-carte','Minimap')}"></canvas>
 <label class="gridlabel">${L('Couleur des cellules','Cell color')}<select id="cellMode">${options({ref,field:'Laminar · '+L('RVB','RGB')},'field')}</select></label>
 <div id="cellKey" class="legend">${note}</div>${splitButton()}
 <label class="gridlabel">${L('Résolution du champ','Field resolution')}<select id="resolution">${options(res,'auto')}</select></label>
 <p id="resolutionText" class="hint"></p><div id="xActions" class="row"></div>
 <button id="showTypes">${L('Explorer les territoires','Explore territories')}</button><p class="hint">${L('Les données de cette fenêtre sont en 2D. La règle et le lasso utilisent les positions en µm.','This window contains 2D data. The ruler and lasso use positions in µm.')}</p>
 </div>
 <div class="panel" hidden id="layers"><h2>${L('Territoires','Territories')}</h2><p class="hint">${note} ${L('Survolez un profil ou cliquez pour l’isoler.','Hover over a profile or click to isolate it.')}</p><div id="xList"></div><button id="resetTypes">${L('Tout réafficher','Show all')}</button></div>
 <div class="panel" hidden id="section"><h2>${xeniumTitle(k)}</h2><p>2 048 × 2 184 µm · ${L('4,47 mm²','4.47 mm²')}</p><div id="xScores"></div><a href="${guideUrl(k)}">${L('Ouvrir cette coupe dans l’étude','Open this section in the study')} ↗</a></div>
 <div class="panel" hidden id="cell"><h2>${L('Inspecteur','Inspector')}</h2><div id="inspect"><p>${L('Cliquez dans une cellule pour la sélectionner.','Click inside a cell to select it.')}</p></div><div id="selection"></div></div></aside></div>`;
 $('panes').innerHTML=`<div class="pane"><div class="cap">${capText(k,o.cells,o.encoded,'✓ '+statusNames.encoded)}</div>
 <div class="film"><iframe id="laminar-original" title="${xeniumTitle(k)}"></iframe><canvas id="drawTool" hidden></canvas><div id="xScaleBar"><span></span><i></i></div><div class="busy">${L('Chargement','Loading')}…</div></div></div>`;
 barIcons();
 const unavailable=L('Aucun plan z fourni pour cette coupe.','No z planes supplied for this section.');
 for(const id of ['d3','explode','slice']){$(id).disabled=true;$(id).title=unavailable}
 const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on));
 press('d2',true);
 $('fieldInfo').textContent=L('Fenêtre de 4,47 mm²','4.47 mm² window');
 $('hint').textContent=L('Molette pour zoomer · cliquer sur une cellule','Wheel to zoom · click a cell');
 const tab=t=>{for(const id of Object.keys(tabTitles)){press('tab_'+id,id===t);$(id).hidden=t!==id}$('side').scrollTop=0};
 for(const t of Object.keys(tabTitles))$('tab_'+t).onclick=()=>{if(prior&&t!=='cell')leaveNear(true);tab(t)};
 tab('view');$('showTypes').onclick=()=>$('tab_layers').click();
 const frame=$('laminar-original'),film=frame.parentElement;
 const m=$('minimap'),g=m.getContext('2d'),image=new Image();image.src='./xenium/'+k+'.png';
 const w=250*2048/2184,x0=(600-w)/2;
 let prior=null,api,queued=0,mode='',hover=null,modeKey='',selectedCell=null;
 const grip=splitGrip(film,pos=>api?.split(pos));
 const tool=$('drawTool');
 const overlay=document.createElement('canvas');overlay.id='predictionLayer';overlay.hidden=true;
 overlay.style.pointerEvents='none';tool.before(overlay);
 let inspectX;
 const forecasts=predictionPanel({
  xenium:true,key:()=>k,update:()=>window.sectionChanged?.(),repaint:()=>window.sectionChanged?.(),
  frameRegion:r=>{
   if(!api)return;
   if(!r){api.preset('bins32');return}
   api.centerCell((r.x+r.x1)/2,(r.y+r.y1)/2,20,590,true,Math.min(film.clientWidth,film.clientHeight)/198)
  },
  activate:reset=>{
   if(prior)leaveNear(true);
   use('');selectedCell=null;
   if(reset||$('view').hidden)tab('view')
  },
  locate:item=>{
   if(!api)return;
   const a=api.tissue();api.centerCell(a.x[item.id],a.y[item.id],20,600,true)
  },
  neighborhoodSource:()=>{
   const t=api.tissue(),profileColors=new Map(api.legend().items.map(([name,color])=>[name,color]));
   return {xenium:true,x:t.x,y:t.y,width:2048,height:2184,sign:1,idAt:j=>j,index:id=>id,
    profile:j=>t.l[j],isFib:j=>t.l[j]==='Fibroblasts',activity:j=>0,transcripts:j=>t.t[j],
    colors:j=>({profile:profileColors.get(t.l[j])||'#73849d',rgb:t.c[j]?'#'+t.c[j]:null}),
    vertices:j=>{
     const poly=t.p[j],path=[];if(poly)for(let i=0;i<poly.length;i+=2)path.push([t.x[j]+poly[i]*.5,t.y[j]+poly[i+1]*.5]);
     return path
    }}
  },
  saveCamera:()=>frame.contentWindow.sectionState(),
  restoreCamera:state=>frame.contentWindow.restoreSection(state,true),
  framePairs:ids=>{
   const t=api.tissue();
   const extent=pairExtent(ids,(id,add)=>{
    const poly=t.p[id];if(!poly)return;
    for(let i=0;i<poly.length;i+=2)add(t.x[id]+poly[i]*.5,t.y[id]+poly[i+1]*.5)
   },film.clientWidth,film.clientHeight);
   if(extent)api.centerCell(extent.x,extent.y,20,590,true,extent.scale)
  },
  inspect:(item,near=false)=>{
   if(!api||!inspectX)return;
   const a=api.tissue(),j=item.id;
   inspectX({j,x:a.x[j],y:a.y[j],p:a.p[j],n:a.t[j],type:a.l[j],color:'#'+a.c[j]});
   if(near)$('xFocus').click()
  }
 });
 function drawPredictions(s){
  overlay.hidden=!forecasts.on()||!!prior;
  api.filter(!overlay.hidden||!!prior);
  if(overlay.hidden)return;
  const w=film.clientWidth,h=film.clientHeight,ratio=Math.min(devicePixelRatio,2);
  if(overlay.width!==Math.round(w*ratio)||overlay.height!==Math.round(h*ratio)){
   overlay.width=Math.round(w*ratio);overlay.height=Math.round(h*ratio)
  }
  const ctx=overlay.getContext('2d'),t=api.tissue(),sc=s.scale,pad=50*sc;
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
  if(forecasts.zonal())return forecasts.paintZones(ctx,k,w,h,sc,(x,y)=>[(x-s.x)*sc,(y-s.y)*sc]);
  forecasts.paint(ctx,k,w,h,sc,(j,edge)=>{
   const poly=t.p[j],x=(t.x[j]-s.x)*sc,y=(t.y[j]-s.y)*sc;
   if(!poly||(!edge&&(x< -pad||x>w+pad||y< -pad||y>h+pad)))return null;
   const path=[];for(let i=0;i<poly.length;i+=2)path.push([x+poly[i]*sc*.5,y+poly[i+1]*sc*.5]);
   return [x,y,path]
  })
 }
 function use(t){
  mode=t;press('measure',t==='measure');press('lasso',t==='lasso');tool.hidden=!mode;tool.style.pointerEvents=mode?'auto':'none';
  $('hint').textContent=t==='measure'?L('Choisir deux points dans le plan XY.','Choose two points in XY.'):t?L('Entourer des centres cellulaires.','Outline cell centers.'):L('Molette pour zoomer · cliquer sur une cellule','Wheel to zoom · click a cell');
  if(t){leaveNear();$('selection').replaceChildren();tool.width=film.clientWidth;tool.height=film.clientHeight;selectedCell=null;$('inspect').replaceChildren()}
 }
function leaveNear(restore=false){
 if(!prior)return;
 const from=prior;prior=null;selectedCell=null;tool.hidden=true;
 $('inspect').replaceChildren();$('selection').replaceChildren();
 if(restore)frame.contentWindow.restoreSection(from,true);
 if(forecasts.on()&&restore)tab('view');
 window.sectionChanged?.()
}
function xNeighbors(){
 const cell=selectedCell;if(!cell||!$('xRadius'))return;
 const r=+$('xRadius').value;
 const {x,y,p,l,t}=api.tissue();
 cell.radius=r;cell.near=[];
 const totals=new Map();
 for(let i=0;i<x.length;i++){
  if(i===cell.j||Math.hypot(x[i]-cell.x,y[i]-cell.y)>r+1e-8)continue;
  const type=l[i],count=totals.get(type)||0;
  totals.set(type,count+1);cell.near.push({x:x[i],y:y[i],p:p[i],type,n:t[i]})
 }
 const edge=Math.min(cell.x,cell.y,2048-cell.x,2184-cell.y)<r;
 const score=window.sectionScores?.[k]?.[cell.j];
 const evaluation=!score?L('Aucun score de proximité conservé pour ce centre.','No saved proximity score for this center.'):r!==20?L('Le test de proximité a été réalisé à 20 µm.','The proximity test used a 20 µm radius.'):
  L('Proximité fibroblastique · modèle avec RVB Laminar','Fibroblast proximity · model with Laminar RGB')+' · '+score[0]+'. '+L('Score brut ','Raw score ')+N(score[2],3)+' · '+score[3]+' / '+score[4]+L(' paires bien classées.',' correctly ranked pairs.');
 $('xDistance').textContent=r+' µm';
 $('xNear').innerHTML=`<h3>${N(cell.near.length)} ${L('voisins','neighbors')}</h3>
 <dl>${[...totals].sort((a,b)=>b[1]-a[1]).map(([t,n])=>`<dt>${t}</dt><dd>${N(n)}</dd>`).join('')}</dl>
 <p class="hint">${L('Centres à distance XY ≤ ','Centers within XY distance ≤ ')}${r} µm. ${L('Centre sélectionné exclu.','Selected center excluded.')} ${edge?L('Rayon partiellement hors fenêtre.','Part of the radius is outside this window.'):''}</p>
 <p class="hint">${evaluation}</p>`;
 sync()
}
function drawSelection(cell,s){
 const ctx=tool.getContext('2d');
 function traceCell(item){
  if(!item.p||item.p.length<6)return false;
  ctx.beginPath();
  for(let j=0;j<item.p.length;j+=2)ctx.lineTo((item.x+item.p[j]/2-s.x)*s.scale,(item.y+item.p[j+1]/2-s.y)*s.scale);
  ctx.closePath();return true
 }
 if(!cell.near&&traceCell(cell)){
  ctx.fillStyle='rgba(6,12,22,.80)';ctx.fillRect(0,0,tool.width,tool.height);
  ctx.globalCompositeOperation='destination-out';ctx.fill();ctx.globalCompositeOperation='source-over'
 }
 if(cell.near){
  ctx.fillStyle='rgba(6,12,22,.72)';ctx.fillRect(0,0,tool.width,tool.height);
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#fff';
  for(const item of [cell,...cell.near])if(traceCell(item))ctx.fill();

  ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#c2d9fe';ctx.lineWidth=1.4;ctx.setLineDash([6,5]);
  ctx.beginPath();ctx.arc((cell.x-s.x)*s.scale,(cell.y-s.y)*s.scale,cell.radius*s.scale,0,Math.PI*2);ctx.stroke();ctx.setLineDash([])
 }
 if(traceCell(cell)){ctx.strokeStyle='#101926';ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle='#ffda78';ctx.lineWidth=2;ctx.stroke()}
}
function saveSection(){
 const state=api.state(),cv=frame.contentDocument.getElementById('cv'),scale=cv.width/film.clientWidth;
 const output=document.createElement('canvas'),w=film.clientWidth,h=film.clientHeight;
 output.width=cv.width;output.height=Math.round((h+78)*scale);
 const ctx=output.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#070c12';ctx.fillRect(0,0,w,h+78);
 ctx.drawImage(cv,0,34,w,h);
 if(!overlay.hidden)ctx.drawImage(overlay,0,34,w,h);
 if(!tool.hidden)ctx.drawImage(tool,0,34,w,h);
 if(state.cmp&&overlay.hidden){ctx.fillStyle='#ffffffdf';ctx.fillRect(w*state.split,34,1,h)}
 ctx.fillStyle='#fff';ctx.font='13px system-ui';
 ctx.fillText('Xenium · '+k+' · '+(!overlay.hidden?forecasts.caption(k):state.cmp?ref+'  |  Laminar':state.mode==='field'?'Laminar':ref)+' · '+res[state.layer],12,22,w-24);
 if(!overlay.hidden)forecasts.legend(ctx,12,h+56,w-135);
 else ctx.fillText(selectedCell?.near?N(selectedCell.near.length)+L(' voisins à ',' neighbors within ')+selectedCell.radius+' µm':mode?$('selection').textContent:$('zoomRead').textContent,12,h+60,w-145);
 const len=[.1,.2,.5,1,2,5,10,20,50,100,200,500].filter(d=>d*state.scale<=99).at(-1)||.1;
 ctx.fillRect(w-112,h+64,len*state.scale,2);ctx.fillText(N(len,1)+' µm',w-112,h+58);
 output.toBlob(blob=>{const a=document.createElement('a');a.download='Xenium_'+k+'.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)})
}


 function sync(){
  queued=0;if(!api)return;
  const s=api.state();
  drawPredictions(s);
  if(!mode&&!prior)$('hint').textContent=forecasts.cellHint();
  markLevel((prior||forecasts.on())&&s.layer==='cells'?3:stages.indexOf(s.band));press('splitField',s.cmp);grip(!prior&&s.cmp&&overlay.hidden,s.split);
  $('cellMode').value=s.mode;$('splitNote').hidden=!s.cmp;
  $('splitNote').textContent=L('À gauche, ','Left, ')+ref.toLowerCase()+L('. À droite, couleurs Laminar.','. Right, Laminar colors.');
  $('resolution').value=s.auto?'auto':s.layer;
  $('resolutionText').textContent=(s.auto?'Auto · ':'')+res[s.layer]+' · Laminar-b';
  const inner=frame.contentDocument,stat=inner.getElementById('stat');
  $('zoomRead').textContent=(stat.firstChild?.textContent||'').trim();
  const bar=$('xScaleBar');
  const length=[.1,.2,.5,1,2,5,10,20,50,100,200,500].filter(d=>d*s.scale<=Math.min(film.clientWidth*.23,126)).at(-1)||.1;
  bar.firstChild.textContent=N(length,1)+' µm';bar.lastChild.style.width=(length*s.scale)+'px';
  const action=[...stat.querySelectorAll('button:not([hidden])')];
  if(action.map(b=>b.textContent).join()!==$('xActions').dataset.tag){
   $('xActions').replaceChildren();$('xActions').dataset.tag=action.map(b=>b.textContent).join();
   for(const el of action){const b=document.createElement('button');b.textContent=el.textContent;b.title=el.title;b.onclick=()=>el.click();$('xActions').append(b)}
  }
  g.clearRect(0,0,600,250);
  if(image.naturalWidth)g.drawImage(image,x0,0,w,250);
  if(!overlay.hidden){
   const t=api.tissue(),sc=250/2184;
   if(forecasts.zonal())forecasts.paintZones(g,k,600,250,sc,(x,y)=>[x0+x*sc,y*sc],true);
   else forecasts.map(g,k,j=>{
    const poly=t.p[j],x=x0+t.x[j]*sc,y=t.y[j]*sc,path=[];
    if(!poly)return null;
    for(let i=0;i<poly.length;i+=2)path.push([x+poly[i]*sc*.5,y+poly[i+1]*sc*.5]);
    return [x,y,path]
   })
  }
  g.lineWidth=3;g.strokeStyle='#fff';g.strokeRect(x0+s.x*250/2184,s.y*250/2184,s.w*250/2184,s.h*250/2184);
  const rec=api.legend(),tag=JSON.stringify(rec);
  if(tag!==modeKey){
   modeKey=tag;
   $('xList').innerHTML=rec.items.map(([n,c,v,on,i])=>`<button aria-pressed="${on}" data-type="${i}">${dot(c)}<span>${n.replaceAll('_',' ')}</span><b>${N(v)}</b></button>`).join('');
   for(const el of $('xList').children){const i=+el.dataset.type;el.onmouseenter=()=>api.hover(i);el.onmouseleave=()=>api.hover(-1);el.onclick=()=>api.select(i)}
  }
  if(selectedCell&&!mode){
   const cell=selectedCell;
   tool.hidden=false;tool.width=film.clientWidth;tool.height=film.clientHeight;
   drawSelection(cell,s);
  }
 }
 window.sectionChanged=()=>{if(!queued)queued=requestAnimationFrame(sync)};
 image.onload=window.sectionChanged;
 viewer={redraw:()=>{if(api){frame.contentDocument.documentElement.dataset.theme=html.dataset.theme;frame.contentWindow.draw()}},refresh:()=>{}};
 frame.onload=()=>{
  api=frame.contentWindow.bridge;if(!api)return;
  const sub=frame.contentDocument;
  film.querySelector('.busy').remove();window.viewerReady=true;
  const result=sub.getElementById('res').cloneNode(true);result.querySelector('.fold-results')?.remove();
  result.querySelectorAll('[style]').forEach(n=>n.removeAttribute('style'));
  $('xScores').replaceChildren(...result.children);
  $('resolution').onchange=e=>api.layer(e.target.value);
  $('cellMode').onchange=e=>api.color(e.target.value);
  $('splitField').onclick=()=>api.toggle();$('resetTypes').onclick=()=>api.select(-1);
  m.onclick=e=>api.move(clamp((600*e.offsetX/m.clientWidth-x0)*2184/250,0,2048),e.offsetY*2184/m.clientHeight);
  for(const b of stage.querySelectorAll('[data-level]'))b.onclick=()=>{leaveNear();use('');$('selection').replaceChildren();api.preset(stages[+b.dataset.level])};
  const zoomBy=ratio=>{if(mode){use('');$('selection').replaceChildren()}api.zoom(ratio)};
  $('plus').onclick=()=>zoomBy(1.5);$('minus').onclick=()=>zoomBy(1/1.5);
  $('fit').onclick=()=>{leaveNear();$('inspect').replaceChildren();$('selection').replaceChildren();selectedCell=null;use('');api.preset('bins32')};
  $('d2').onclick=()=>tab('view');
  $('png').onclick=saveSection;
  const cv=sub.getElementById('cv');
  cv.addEventListener('pointerdown',e=>hover=[e.clientX,e.clientY]);
  cv.addEventListener('pointermove',e=>{
   if(!prior&&forecasts.zonal()&&!e.buttons&&e.pointerType!=='touch'){forecasts.zoneHover(k,...api.coords(e.clientX,e.clientY));return}
   if(prior||!(forecasts.currentPair(k)||forecasts.canPreview())||e.pointerType==='touch'||e.buttons)return;
   const cell=api.cellAt(...api.coords(e.clientX,e.clientY),j=>forecasts.hit(k,j));
   forecasts.previewChange(k,cell?.j??null);forecasts.hoverPeer(cell?.j??null)
  });
  cv.addEventListener('pointerleave',()=>{forecasts.zoneHover(k);forecasts.previewChange(k,null);forecasts.hoverPeer(null)});
  cv.addEventListener('pointerup',e=>{
   if(!hover||Math.hypot(hover[0]-e.clientX,hover[1]-e.clientY)>4)return;
   const filtered=forecasts.on()&&!prior;
   if(filtered&&!forecasts.cellClick()&&forecasts.zonal()){forecasts.zoneClick(k,...api.coords(e.clientX,e.clientY));return}
   const xy=api.coords(e.clientX,e.clientY),result=filtered&&!forecasts.cellClick();
   const c=api.cellAt(...xy,filtered&&(result||forecasts.only())?j=>forecasts.hit(k,j):undefined);
   if(result){if(c)forecasts.select(c.j);return}
   if(c)inspectX(c)
  });
  inspectX=c=>{
   if(!c)return;
   use('');prior??=frame.contentWindow.sectionState();
   selectedCell=c;tab('cell');
   const single=()=>{
    delete c.near;
    $('xRead').hidden=true;$('xFocus').hidden=false;
    const span=Math.max(2,...Array.from(c.p||[],Math.abs));
    api.centerCell(c.x,c.y,20,530,false,Math.min(50,.58*Math.min(film.clientWidth,film.clientHeight)/span));
    $('hint').textContent=L('Cellule 2D · Échap pour revenir','2D cell · Esc to return');sync()
   };
   $('inspect').innerHTML=`<button type="button" id="xClose">← ${L('Revenir à la coupe','Back to section')}</button>
   <h3>${L('Cellule 2D · indice ','2D cell · index ')}${c.j}</h3><b>${ref} · ${c.type}</b>
   <div class="cellActions"><button id="xFocus">${L('Voir le voisinage','View neighborhood')}</button>
   ${forecasts.canRead(k,c.j)?`<button id="xResult">${L('Voir le résultat','View result')}</button>`:''}</div>
   <div id="xRead" hidden><button type="button" id="xSingle">← ${L('Cellule seule','Cell only')}</button><label class="range">${L('Rayon entre centres','Center-to-center radius')}<output id="xDistance"></output><input id="xRadius" type="range" min="5" max="100" step="1" value="20"></label><div id="xNear"></div></div>
   <dl><dt>X</dt><dd>${N(c.x,1)} µm</dd><dt>Y</dt><dd>${N(c.y,1)} µm</dd><dt>Laminar</dt><dd>${dot(c.color)} ${c.color}</dd><dt>${L('Transcrits','Transcripts')}</dt><dd>${N(c.n)}</dd></dl><p class="hint">${note} ${L('Coordonnées locales de la fenêtre.','Local window coordinates.')}</p><p class="hint">${unavailable} <a id="cosExample" href="./${url('6_4',{mode:'3d'})}">${L('Autre échantillon en 3D','Different sample in 3D')} · CosMx 6_4 ↗</a></p>`;
   $('xSingle').onclick=single;
   if($('xResult'))$('xResult').onclick=()=>{leaveNear(true);forecasts.select(c.j)};
   single();
   $('xFocus').onclick=()=>{
    if(!selectedCell)return;
    $('xRead').hidden=false;$('xFocus').hidden=true;
    $('hint').textContent=L('Voisinage · Échap pour revenir','Neighborhood · Esc to return');
    api.centerCell(c.x,c.y,20,830);xNeighbors()
   };
   $('xRadius').oninput=()=>{api.centerCell(c.x,c.y,+$('xRadius').value,170);xNeighbors()};
   $('xClose').onclick=()=>leaveNear(true);
  };
  const marks=[];let active=false;
  for(const t of ['measure','lasso'])$(t).onclick=()=>{marks.length=0;use(mode===t?'':t)};
  function path(){
   const c=tool.getContext('2d');c.clearRect(0,0,tool.width,tool.height);c.beginPath();
   marks.forEach(p=>c.lineTo(...p));if(mode==='lasso')c.closePath();
   c.strokeStyle='#ffdc86';c.lineWidth=2;c.stroke();c.fillStyle='#ffdc8622';c.fill()
  }
  tool.onpointerdown=e=>{active=true;tool.setPointerCapture(e.pointerId);if(mode==='lasso'||marks.length===2)marks.length=0;marks.push([e.offsetX,e.offsetY]);path()};
  tool.onpointermove=e=>{if(mode==='lasso'&&active){marks.push([e.offsetX,e.offsetY]);path()}};
  tool.onpointerup=e=>{
   active=false;const pts=marks.map(p=>api.coords(...p));if(pts.length<2)return;
   const [u,v]=pts;let label='';
   if(mode==='measure')label=N(Math.hypot(u[0]-v[0],u[1]-v[1]),2)+' µm';
   else{
    const poly=new Path2D();for(const a of pts)poly.lineTo(...a);poly.closePath();
    const c=tool.getContext('2d'),d=api.centers();let n=0;
    for(let i=0;i<d.x.length;i++)if(c.isPointInPath(poly,d.x[i],d.y[i],'evenodd'))n++;
    label=N(n)+L(' centres dans le tracé',' centers inside the outline')
   }
   $('selection').textContent=label;tab('cell')
  };
  const key=e=>{
   if(['INPUT','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.metaKey)return;
   if(e.key==='Escape'){if(!prior&&forecasts.backFromPairs())return;leaveNear(true);use('')}
   if(e.key==='+'||e.key==='=')api.zoom(1.4);if(e.key==='-')api.zoom(1/1.4)
  };
  window.addEventListener('keydown',key);sub.addEventListener('keydown',key);
  frame.contentWindow.resize();sync();forecasts.restorePair()
 };
 const response=await fetch('./xenium/'+k+'-'+html.lang+'.html');
 if(!response.ok)throw Error('Xenium '+k);
 const base=(await response.text()).replace('<head>','<head><base href="./"><script>document.documentElement.dataset.theme="'+html.dataset.theme+'"<\/script>')
 .replace(/function overviewFit\(\)\{[\s\S]*?\n\}/,'function overviewFit(){return {scale:Math.max(.001,Math.min((area.width-22)/2048,(area.height-22)/2184)),offset:0}}')
 .replace(/function alignSplit\(x\)\{[\s\S]*?\n\}/,'function alignSplit(x){}')
 .replace('</head>',`<style>.predView #tip,header,#key,#scale,#secs,#stat,#res,#bar,#div,#lbl1,#lbl2{display:none!important}main#main,body main{position:relative!important;inset:auto!important;margin:0!important;width:100%!important;height:100%!important;flex:1!important;min-height:0!important;border-radius:0!important}#bar{bottom:8px!important;left:8px!important;color:white!important;background:#0d1523ed!important}#bar span{color:white!important}#bar .ln{background:white!important;border-color:white!important}html:root[data-theme]{--map-bg:#070c12;--bg:#070c12}body{padding:0!important}</style></head>`);
 frame.srcdoc=base.replace('</body>',`<script>(${attachSectionEngine.toString()})()<\/script></body>`)
}


// Local study workbench. The raw controls never update a score or launch an encoder.
const labTitle=L('Explorer l’étude','Explore study');
const labModes={xenium:'Xenium',cosmx:'CosMx · ACTA2',weights:L('Pondération','Weighting'),case3917:L('Cellule 3917','Cell 3917'),lambda:L('λ par fichier','λ by file'),sources:L('Origine des ARN','RNA sources'),tables:L('Tables de l’étude','Study tables'),pilot:L('Pilote sans ACTA2','ACTA2 masking pilot')};
const labURL=(lab,more={})=>'./'+url('',{lab,...more});
const labEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const labSigned=(v,d=2)=>v==null?'—':(v>0?'+':v<0?'−':'')+N(Math.abs(v),d);
function downloadData(name,columns,lines){
 const cell=v=>{
  let s=String(v??'');
  if(typeof v==='string'&&/^[\s]*[=+@-]/.test(s)&&!Number.isFinite(Number(s.replace(',','.'))))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"'
 };
 const blob=new Blob(['\ufeff',[columns,...lines].map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function labSelect(id,label,opts,value){
 return `<label>${label}<select id="${id}">${options(opts,value)}</select></label>`
}
const labField=(cos,k,z,c)=>'./'+url(cos?k:'',{...(!cos?{section:k}:rankParams(c)),pred:cos?'ACTA2':'fibro',gain:'count',region:z});
function studyJumps(){
 const sections={s14:L('Objectif et méthode','Study aims and methods'),atlas:L('Champ de tissu','Tissue field'),interfaces:L('Interfaces et proximité','Interfaces and proximity'),cosmx80:'CosMx · ACTA2',shiau:'Shiau · IDO1','phase-3':L('Prédire IDO1','Predicting IDO1'),'study-next':L('Perspectives','Outlook'),'study-conclusion':L('Conclusions','Conclusions'),articles:L('Comprendre les articles','Understanding the papers'),s5:L('Cycle de Krebs','Krebs cycle'),s7:L('Succinylation et SIRT5','Succinylation and SIRT5'),'newman-etude':L('Formate et purines','Formate and purines'),sources:L('Sources et méthodes','Sources and methods')};
 return `<select id="labChapter" aria-label="${L('Ouvrir le guide','Open guide')}"><option value="">${L('Dans le guide…','In the guide…')}</option>${options(sections,'')}</select>`
}
function renderStudy(){
 const mode=q.get('lab');
 topNav(`<a href="./${url('')}">‹ ${L('Coupes','Sections')}</a>${studyJumps()}`);
 $('labChapter').onchange=e=>{if(e.target.value)location.assign('../etude-v1.html'+url('',{coupe:windows2D[$('labUnit')?.value]?$('labUnit').value:'10x'})+'#'+e.target.value)};
 document.body.classList.add('lab');
 document.title=labModes[mode]+' · '+labTitle;
 gallery.innerHTML=`<div class="labHead"><div><div class="kicker">Laminar · ${L('Données locales','Local data')}</div><h1>${labTitle}</h1></div>
  <div class="labNav">${Object.entries(labModes).map(([k,t])=>`<a href="${labURL(k)}" ${mode===k?'aria-current="page"':''}>${t}</a>`).join('')}</div></div>
  <div id="labMain"></div>`;
 viewer={refresh:()=>{},redraw:()=>{for(const a of gallery.querySelectorAll('a[href]')){const u=new URL(a.href);u.searchParams.set('theme',html.dataset.theme);a.href=u}}};
 if(mode==='tables')return labArchive();
 if(mode==='pilot')return labPilot();
 if(mode==='weights')return labWeights();
 if(mode==='case3917')return labCase();
 if(mode==='lambda')return labLambda();
 if(mode==='sources')return labSources();
 const cos=mode==='cosmx',src=cos?window.atlasRank:window.sectionScores;
 const batches=[L('49 initiaux','49 initial'),L('8 ajoutés','8 added'),L('23 de confirmation','23 held out')];
 let config=rankConfig(q);
 const sectionTitle=cos?field:L('Coupe','Section'),zoneLabel=L('Zone','Region');
 const signs={up:L('Gain','Gain'),down:L('Perte','Loss'),even:L('Égalité','Tied'),na:L('Sans paire','Unpaired')};
 const all=L('Tous','All'),modelNames=[L('Contrôles','Controls'),L('+ RVB','+ RGB'),'+ 1 024 D'];
 const pick=(id,label,opts,value='*')=>labSelect(id,label,{'*':all,...opts},value);
 const init=Object.hasOwn(src,q.get('unit'))?q.get('unit'):'*';
 const unitKeys=Object.keys(src);
 $('labMain').innerHTML=`<div class="labIntro"><h2>${cos?L('ACTA2 dans le voisinage','ACTA2 in the neighborhood'):L('Proximité des fibroblastes','Fibroblast proximity')}</h2>
  <a href="../etude-v1.html${url('')}#${cos?'cosmx80':'interfaces'}">${L('Lire l’étude','Read the study')} ↗</a></div>
  <p>${cos?L('Les modèles RVB et 1 024 D incluent les mêmes contrôles. L’appariement porte sur le nombre de voisins fibroblastiques à 20 µm. ACTA2 reste visible par Laminar. Les 23 champs réservés sont maintenant évalués. À effectif égal, 268 des 297 zones contiennent des paires comparables.','The RGB and 1,024 D models use the same controls. Matching uses the number of fibroblast-like neighbors within 20 µm. Laminar still sees ACTA2. The 23 reserved fields are now scored. Matching on neighbor counts leaves comparable pairs in 268 of 297 regions.'):L('Dans une même zone, la cellule tumorale proche d’un fibroblaste doit obtenir le score le plus élevé. Chaque point compare le modèle de référence au modèle enrichi des couleurs Laminar.','In each region the tumor cell closer to a fibroblast should rank higher. Each point compares the baseline with the model using Laminar colors.')}</p>
  ${cos?`<div class="weightLinks"><a href="${labURL('tables',{table:'CosMx/rgb-297'})}">${L('Test des couleurs · 297 zones','Color test · 297 regions')} ↗</a><a href="${labURL('tables',{table:'CosMx/ido1-80'})}">${L('IDO1 · comptages par zone','IDO1 · counts by region')} ↗</a></div>`:''}
  <div class="labFields">${cos?rankPickers(config,'lab-'):''}
   ${cos?pick('labBatch',L('Série','Series'),Object.fromEntries(batches.map((v,i)=>[i,v]))):''}
   ${cos?pick('labSlide',slide,Object.fromEntries([...new Set(Object.keys(src).map(k=>k.split('_')[0]))].map(k=>[k,k]))):''}
   ${pick('labUnit',sectionTitle,Object.fromEntries(unitKeys.map(k=>[k,k])),init)}
   ${pick('labSign',L('Bilan','Balance'),cos?signs:{up:signs.up,down:signs.down,even:signs.even})}
   <label>${L('Zone','Region')}<input type="search" id="labZone" placeholder="${cos?'A01':'D05'}" maxlength="3"></label>
   <label>${L('Paires minimum','Minimum pairs')}<input type="number" id="labMin" min="0" placeholder="0"></label>
   ${labSelect('labWeight',L('Poids égal par','Equal weight per'),{region:L('Zone','Region'),pair:L('Paire','Pair')},'region')}
   <button id="labReset">${L('Réinitialiser','Reset')}</button>
  </div>
  <div id="labStats" aria-live="polite"></div>
  <div class="labBody"><div class="labPlot"><div id="labChart"></div><div id="labPoint"></div>
  <p class="hint">${L('Au-dessus de la diagonale, le second modèle classe mieux les paires. Cliquez sur un point ou un identifiant pour ouvrir la zone.','Above the diagonal, the second model ranks pairs more accurately. Click a point or an ID to open that region.')}</p></div>
  <section class="labList"><div class="labIntro"><h3 id="labCount"></h3><button id="labCSV">↓ CSV</button></div><div class="labScroll" id="labRows" tabindex="0"></div>
  <p class="hint">${L('Solde = erreurs corrigées − erreurs introduites. Δ = 100 × solde / nombre de paires. Plusieurs paires peuvent partager une cellule. Les moyennes excluent les zones sans score.','Net = errors corrected − errors introduced. Δ = 100 × net / pair count. Different pairs may share a cell. Averages exclude regions without scores.')}</p></section></div>`;
 let inventory=[],filtered=[],sort='k',reverse=false;
 const unitKey=r=>cos?r.k.split('_')[0]:r.k;
 const urlFilters={labBatch:'batch',labSlide:'slide',labUnit:'unit',labSign:'balance',labZone:'searchRegion',labMin:'minPairs',labWeight:'weight'};
 for(const [id,param] of Object.entries(urlFilters)){
  const el=$(id),v=q.get(param);if(!el||!v)continue;
  if(el.tagName==='SELECT'){if(Array.from(el.options).some(o=>o.value===v))el.value=v}
  else if(id==='labZone'&&/^[a-z0-9]{1,3}$/i.test(v)||id==='labMin'&&/^\d{1,8}$/.test(v))el.value=v
 }
 function compute(){
  inventory=[];
  for(const k of unitKeys){
   const f=src[k];
   const t=cos?'ACTA2':'fibro',s=regionStudy(k,t,recordsForTest(k,t,config),cos?config:null);
   for(const z of s.regions.values())inventory.push({...z,batch:cos?f.batch:0,ref:z.total?100*z.base/z.total:null,post:z.total?100*z.aug/z.total:null})
  }
 }
 const headers={k:sectionTitle,zone:zoneLabel,total:L('Paires','Pairs'),net:L('Solde','Net'),points:'Δ pt',ref:L('Avant %','Before %'),post:L('Après %','After %'),corrected:L('Corrigées','Corrected'),introduced:L('Introduites','Introduced'),unchanged:L('Inchangées','Unchanged')};
 const link=r=>labField(cos,r.k,r.zone,config);
 function table(){
  const cmp=(a,b)=>typeof a==='number'?a-b:String(a).localeCompare(String(b),undefined,{numeric:true});
  filtered.sort((a,b)=>a[sort]==null&&b[sort]!=null?1:b[sort]==null&&a[sort]!=null?-1:(reverse?-1:1)*cmp(a[sort]??'',b[sort]??'')||cmp(a.k,b.k)||cmp(a.zone,b.zone));
  $('labRows').innerHTML=`<table><thead><tr>${Object.entries(headers).map(([k,t])=>`<th aria-sort="${sort===k?(reverse?'descending':'ascending'):'none'}"><button data-order="${k}">${t}${sort===k?(reverse?' ↓':' ↑'):''}</button></th>`).join('')}</tr></thead><tbody>${filtered.map((r,i)=>{
   const scored=r.net!=null;
   return `<tr data-row="${i}" data-balance="${r.sign}"><td><a href="${link(r)}">${r.k} ↗</a></td><td>${r.zone}</td><td>${N(r.total)}</td>${scored?`<td>${labSigned(r.net,0)}</td><td>${labSigned(r.points)}</td><td>${N(r.ref,2)}</td><td>${N(r.post,2)}</td><td>${N(r.corrected)}</td><td>${N(r.introduced)}</td><td>${N(r.unchanged)}</td>`:`<td colspan="7">${signs[r.sign]}</td>`}</tr>`
  }).join('')}</tbody></table>`;
  $('labRows').scrollTop=0;
  for(const b of $('labRows').querySelectorAll('button'))b.onclick=()=>{reverse=sort===b.dataset.order?!reverse:false;sort=b.dataset.order;table()};
  for(const r of $('labRows').querySelectorAll('[data-row]')){
   const show=()=>highlight(filtered[+r.dataset.row]);r.onmouseenter=show;r.onfocusin=show
  }
 }
 const color=r=>r.sign==='up'?'var(--net-up)':r.sign==='down'?'var(--bad)':'var(--muted)';
 function highlight(r){
  const ring=$('labRing');ring.style.display='none';
  $('labPoint').textContent=r?r.k+' · '+r.zone+'  /  '+N(r.total)+' '+L('paires','pairs')+'  /  '+(r.net!=null?labSigned(r.points)+' pt':signs[r.sign]):L('Survolez une zone pour lire le résultat.','Hover over a region to read its result.');
  if(r?.net!=null){ring.setAttribute('cx',40+2.7*r.ref);ring.setAttribute('cy',291-2.7*r.post);ring.style.display=''}
 }
 function draw(){
  const batch=cos?$('labBatch').value:'*',slide=cos?$('labSlide').value:'*';
  const unit=$('labUnit').value,sign=$('labSign').value,min=+$('labMin').value,code=$('labZone').value.trim().toUpperCase();
  const valid=(r)=> (batch==='*'||+batch===r.batch)&&(slide==='*'||unitKey(r)===slide);
  for(const option of $('labUnit').options)if(option.value!=='*')option.disabled=!valid({k:option.value,batch:src[option.value].batch});
  if($('labUnit').selectedOptions[0]?.disabled)$('labUnit').value='*';
  filtered=inventory.filter(r=>valid(r)&&($('labUnit').value==='*'||r.k===unit)&&(sign==='*'||r.sign===sign)&&r.total>=min&&r.zone.includes(code));
  const usable=filtered.filter(r=>r.net!=null),weighted=$('labWeight').value==='pair';
  const n=usable.reduce((s,r)=>s+r.total,0),den=weighted?n:usable.length;
  const avg=den?usable.reduce((s,r)=>s+r.points*(weighted?r.total:1),0)/den:null;
  const stats=[[L('Zones évaluées','Evaluated regions'),N(usable.length)+' / '+N(filtered.length)],[L('Paires évaluées','Ranked pairs'),N(n)],[L('Gains','Gains'),N(usable.filter(r=>r.net>0).length)],[L('Pertes','Losses'),N(usable.filter(r=>r.net<0).length)],[L('Égalités','Ties'),N(usable.filter(r=>r.net===0).length)],[weighted?L('Δ par paire','Δ per pair'):L('Δ moyen par zone','Mean regional Δ'),avg==null?'—':labSigned(avg)+' pt']];
  $('labStats').innerHTML=stats.map(([name,v])=>`<div><span>${name}</span><b>${v}</b></div>`).join('');
  $('labCount').textContent=N(filtered.length)+' / '+N(inventory.length)+' '+L('zones','regions');
  const labelX=cos?modelNames[config.pre]:L('Référence','Reference'),labelY=cos?modelNames[config.post]:L('+ RVB Laminar','+ Laminar RGB');
  $('labChart').innerHTML=`<svg viewBox="0 0 330 331" role="img" aria-label="${labelX+' / '+labelY}"><g stroke="var(--line)" stroke-width=".7">${[0,25,50,75,100].map(t=>`<path d="M${40+t*2.7} 21v270 M40 ${291-2.7*t}h270"/><text x="32" y="${295-t*2.7}" text-anchor="end">${t}</text><text x="${40+t*2.7}" y="307" text-anchor="middle">${t}</text>`).join('')}</g><path d="M40 291L310 21" stroke="var(--stroke)" stroke-dasharray="4 3"/>
    <text x="40" y="12">${labelY} (%)</text><text x="310" y="326" text-anchor="end">${labelX} (%)</text>
    ${usable.map((r,i)=>`<circle cx="${40+2.7*r.ref}" cy="${291-2.7*r.post}" r="3.3" stroke="var(--paper)" stroke-width=".55" fill="${color(r)}" opacity=".8" data-i="${i}"/>`).join('')}
    <circle r="6" fill="none" stroke="var(--ink)" style="display:none;pointer-events:none" id="labRing"/></svg>`;
  for(const point of $('labChart').querySelectorAll('[data-i]')){
   const r=usable[+point.dataset.i];point.onpointerenter=()=>highlight(r);point.onclick=()=>location.assign(link(r))
  }
  highlight(null);table();
  const state=cos?rankParams(config):{};
  for(const [id,param]of Object.entries(urlFilters)){
   const v=$(id)?.value;
   if(v&&v!=='*'&&v!=='region')state[param]=v
  }
  history.replaceState(null,'',labURL(mode,state))
 }
 $('labCSV').onclick=()=>downloadData(cos?'CosMx_ACTA2':'Xenium',['field','region','batch','state','model','pairs_rule','training','controls','pairs','corrected','introduced','unchanged','net','delta_pp','before_pct','after_pct'],filtered.map(r=>[r.k,r.zone,cos?['initial','added','remaining'][r.batch]:'Xenium',r.sign,...(cos?[config.model,config.pool,config.fit,config.arm]:['RGB','near_far','vertical_128','reference']),r.total,...(r.net==null?Array(6).fill(null):[r.corrected,r.introduced,r.unchanged,r.net,r.points,r.ref]),r.post]));
 for(const el of gallery.querySelectorAll('.labFields select,.labFields input')){
  el.oninput=()=>{if(el.dataset.rankOption){config=changeConfig(config,el.dataset.rankOption,el.value);compute()}draw()}
 }
 $('labReset').onclick=()=>location.assign(labURL(mode));
 compute();draw()
}
// Read-only sensitivity analysis of paired ACTA2 rankings.
const weightTitles={
 context:L('Contexte des 145 zones','Context in 145 regions'),
 sensitivity:L('Pondération et effectifs','Weights and sample sizes'),
 strata:L('Groupes à nombre de voisins égal','Groups matched on neighbor count'),
 center:L('Profils des 168 centres','Profiles of 168 centers'),
 'omit-center':L('Retrait d’un centre','Omitting one center'),
 reuse:L('Comparaisons par centre','Comparisons per center'),
 contrast:L('Un ou deux voisins fibroblastiques','One or two fibroblast-like neighbors'),
 neighbor:L('Retrait des paires liées à un voisin','Omitting pairs linked to a neighbor'),
 sharing:L('Voisin partagé ou non','Shared versus unshared neighbor')
};
function labWeights(){
 const all=window.atlasWeights;
 const read=name=>{
  const [header,...rows]=all[name];
  return rows.map(a=>Object.fromEntries(header.map((h,i)=>[h,a[i]])))
 };
 const key=q.get('unit')==='4_13'?'4_13':'6_4',six=key==='6_4',main=$('labMain');
 const local=name=>read(name).filter(r=>r.field===key);
 const regions=local('context'),summaries=local('sensitivity'),base=summaries.find(r=>r.criterion==='matched');
 const people=local('center'),reused=local('reuse'),omits=local('omit-center'),neighbors=local('neighbor');
 const config=rankConfig(new URLSearchParams({model:'RV',inputs:'controls_only'}));
 const one=(id,near=false)=>'/3d/index.html'+url('',{pred:'ACTA2',...rankParams(config),...(near?{neighbors:20,metric:'act',flat:1,profile:'main'}:{})})+'#'+key+'/'+id;
 const go=z=>labField(true,key,z,config);
 const archive=name=>labURL('tables',{table:'CosMx/weight-'+name});
 const txt=v=>labSigned(+v);
 const sign=v=>`<b class="weightDelta" data-dir="${Math.sign(+v)}">${txt(v)}</b>`;
 const zoneLabel=L('Zone','Region'),pairLabel=L('Paires','Pairs'),centerLabel=L('Centres','Centers');
 const byZone=L('Par zone','Per region'),byPair=L('Par paire','Per pair');
 const intro=six?L('C01 gagne 3 classements sur seulement 4 paires. Chaque zone pèse autant dans la première moyenne. Dans la seconde, C01 ne pèse que 4 paires sur 191. Sans C01, les deux moyennes sont négatives.','C01 gains 3 rankings in just 4 pairs. It has the same weight as every other region in the first mean, but accounts for only 4 of 191 pairs in the second. Both means are negative without C01.'):
 L('D02 concentre 25 paires sur 61 et perd 12 classements. Son poids passe de 25 % à 41 %. À l’inverse, C02 gagne 6 classements sur 10. Sans D02, les deux moyennes sont positives. Sans C02, elles sont négatives.','D02 accounts for 25 of 61 pairs and loses 12 rankings. Its weight rises from 25% to 41%. C02 gains 6 rankings in 10 pairs. Both means are positive without D02 and negative without C02.');
 const focus=six?'G03':'D02',hot=six?'1013':'4024',chief=six?'976':'3917';
 const summary=six?L('En G03, les centres 976 et 981 ont le même et unique voisin de profil fibroblastique, la cellule 1013. Face aux sept mêmes témoins, ils cumulent 11 erreurs supplémentaires sur 14 paires. En F04, quatre centres partagent la cellule 3306 et gagnent 8 classements sur 20.','In G03, centers 976 and 981 share their only fibroblast-like neighbor, cell 1013. Against the same seven negatives they accumulate 11 extra errors in 14 pairs. In F04, four centers share cell 3306 and gain 8 rankings in 20 pairs.'):
 L('En D02, les centres 3917 et 3951 partagent leur seul voisin de profil fibroblastique, la cellule 4024. Face aux dix mêmes témoins, ils perdent respectivement 9 et 2 classements. Un troisième centre, 3989, partage aussi 4024 et contribue une paire inchangée.','In D02, centers 3917 and 3951 share their only fibroblast-like neighbor, cell 4024. Against the same ten negatives they lose 9 and 2 rankings, respectively. A third center, 3989, also shares 4024 and contributes one unchanged pair.');
 const links=ids=>ids.filter(Boolean).map(id=>`<a href="${one(id)}">#${id}</a>`).join(' · ');
 const table=(headers,rows)=>`<div class="labScroll" tabindex="0"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(cols=>`<tr>${cols.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const stat=(l,v)=>`<div><span>${l}</span><b>${v}</b></div>`;
 const perCenter=100*reused.reduce((s,r)=>s+Number(r.net)/r.appearances,0)/reused.length;
 const total=h=>regions.reduce((s,r)=>s+Number(r[h]),0);
 const compare=ex=>`<div class="weightTrial"><span>${L('Paires conservées','Remaining pairs')} <b>${ex.pairs_left}</b></span><span>${byZone} ${sign(ex.mean_zone_pp)}</span><span>${byPair} ${sign(ex.mean_pair_pp)}</span></div>`;
 const choices=regions.slice().sort((a,b)=>Math.abs(+b.zone_weight_pp-b.pair_weight_pp)-Math.abs(+a.zone_weight_pp-a.pair_weight_pp));
 const initial=regions.some(r=>r.zone===q.get('region'))?q.get('region'):six?'C01':'D02';
 main.innerHTML=`<div class="labIntro"><h2>${L('Pourquoi le gain change de signe','Why the gain changes sign')}</h2>
 <div class="weightTabs">${['6_4','4_13'].map(k=>`<a href="${labURL('weights',{unit:k})}" ${key===k?'aria-current="page"':''}>${field} ${k}</a>`).join('')}</div></div>
 <p>${L('ACTA2 à 20 µm · écart entre les taux de bon classement des modèles 1 024 D et RVB, en points de pourcentage. Les deux modèles utilisent les mêmes contrôles. Un gain positif favorise les 1 024 dimensions.','ACTA2 within 20 µm · difference in correct ranking rates between 1,024 D and RGB, in percentage points. Both models use the same controls. Positive values favor 1,024 dimensions.')}</p>
 <div id="labStats" class="weightStats">${stat(byZone,sign(base.mean_zone_pp))}${stat(byPair,sign(base.mean_pair_pp))}${stat(L('Par centre','Per center'),sign(perCenter))}${stat(L('Zones / paires','Regions / pairs'),base.zones+' / '+base.pairs)}${stat(centerLabel,base.unique_centers)}${stat(L('Corrigées / introduites','Fixed / introduced'),total('corrected')+' / '+total('introduced'))}</div>
 <div class="weightGrid"><div><h3>${L('Contribution de chaque zone','Contribution of each region')}</h3>
 <p class="hint">${L('Sélectionnez une ligne pour recalculer les deux moyennes sans cette zone.','Select a row to recompute both averages without that region.')}</p>
 <div class="weightLegend"><span>● ${byZone}</span><span>◆ ${byPair}</span><span>${L('Points','Points')}</span></div>
 <div id="weightPlot">${choices.map(r=>{
  const x=v=>50+v*2.35,a=x(r.zone_weight_pp),b=x(r.pair_weight_pp);
  return `<button data-zone="${r.zone}"><strong>${r.zone}</strong><svg viewBox="0 0 200 18" preserveAspectRatio="none" aria-hidden="true"><line x1="100" y1="0" x2="100" y2="18" stroke="var(--control)"/><line x1="${2*a}" x2="${2*b}" y1="9" y2="9" stroke="var(--muted)" stroke-width="1.5"/></svg><span class="weightMark"><i style="left:${a}%"></i><i style="left:${b}%"></i></span><span>${txt(r.zone_weight_pp)}</span><span>${txt(r.pair_weight_pp)}</span></button>`
 }).join('')}</div></div>
 <div><h3>${L('Le poids des petites zones','The weight of small regions')}</h3><p>${intro}</p>
 <div id="weightRegion" aria-live="polite"></div></div></div>
 <section class="weightBlock"><div class="labIntro"><h2>${L('Quand les mêmes centres reviennent','When the same centers recur')}</h2><a href="${go(focus)}">${L('Voir la zone','View region')} ${focus} ↗</a></div>
 <p>${summary}</p>
 <p>${L('Si chacun des ','Giving each of the ')}${base.unique_centers}${L(' centres compte une seule fois, le gain atteint ',' centers equal weight gives a gain of ')}<strong>${txt(perCenter)} pt</strong>. ${L('On calcule d’abord le gain parmi les comparaisons de chaque centre, puis la moyenne entre centres. Ce calcul de sensibilité inclut les deux membres de chaque paire.','First average over each center’s own comparisons, then average across centers. This sensitivity check includes both endpoints of every pair.')}</p>
 <div class="weightGrid">
  <div>${labSelect('omitCell',L('Écarter les paires d’un centre','Omit pairs involving one center'),Object.fromEntries(omits.map(r=>[r.omit_center,r.zone+' · #'+r.omit_center+' · '+r.pairs_removed+' '+pairLabel.toLowerCase()])),chief)}<div id="weightCenter" aria-live="polite"></div></div>
  <div>${labSelect('omitNeighbor',L('Écarter les paires liées à un voisin ACTA2+','Omit pairs linked to one ACTA2+ neighbor'),Object.fromEntries(neighbors.map(r=>[r.neighbor,r.zones+' · #'+r.neighbor+' · '+r.pairs_removed+' '+pairLabel.toLowerCase()])),hot)}<div id="weightNeighbor" aria-live="polite"></div></div>
 </div>
 <p class="hint">${L('Chaque retrait est indépendant et conserve les scores d’origine. Pour un voisin, on retire toutes les paires dont le centre positif a ce voisin dans son rayon de 20 µm. Les retraits peuvent se recouper.','Each omission is separate and keeps the original scores. For a neighbor we omit all pairs whose positive center has that neighbor within 20 µm. Omissions can overlap.')}</p></section>
 <section class="weightBlock"><h2>${L('Le contexte suffit-il à expliquer l’écart ?','Does cell context explain the difference?')}</h2>
 <p>${six?L('G03 et F04 ont des nombres de paires proches et un seul voisin de profil fibroblastique par centre. Le modèle RVB classe correctement 14 paires sur 28 en G03 et aucune sur 25 en F04. Le modèle à 1 024 dimensions en classe 4 et 10 respectivement. Le niveau de départ diffère déjà fortement.','G03 and F04 have similar pair counts and one fibroblast-like neighbor per center. RGB ranks 14 of 28 pairs correctly in G03 and none of 25 in F04. The 1,024-dimensional model ranks 4 and 10 correctly, respectively. Baseline performance already differs substantially.'):
 L('Avec un seul voisin de profil fibroblastique, D02 perd 11 classements sur 20 et B01 affiche un solde nul sur 18. Avec deux voisins, le champ gagne 10 classements sur 21. Les centres et les zones représentées changent entre ces groupes.','With one fibroblast-like neighbor, D02 loses 11 of 20 rankings and B01 breaks even across 18 pairs. With two such neighbors the field gains 10 of 21. The sets of centers and regions differ between groups.')}</p>
 ${table([L('Comparaisons retenues','Included comparisons'),zoneLabel+'s',centerLabel,pairLabel,byZone,byPair],summaries.map(r=>[r.criterion==='matched'?L('Toutes les paires appariées','All matched pairs'):r.criterion==='dense'?L('Au moins 2 centres de chaque statut','At least 2 centers per status'):L('Voisins fibroblastiques','Fibroblast-like neighbors')+' · '+r.criterion.slice(5),r.zones,r.unique_centers,r.pairs,sign(r.mean_zone_pp),sign(r.mean_pair_pp)]))}
 <p class="hint">${L('Le seuil de deux centres par statut s’applique dans chaque zone à nombre égal de voisins fibroblastiques. Il change aussi les centres retenus. Les deux dernières colonnes sont en points.','The two-per-status threshold applies within each region at a fixed fibroblast-like count. It also changes the set of centers. The last two columns are in percentage points.')}</p>
 <div class="pilotColumns"><div><h3>${L('Dans les autres champs','Across the other fields')}</h3>
 <p>${L('Dans 28 zones de 19 autres champs, les centres positifs ont un seul voisin fibroblastique et peuvent être comparés aux mêmes centres négatifs. Quand ce voisin est partagé entre plusieurs centres positifs de la zone, le gain est plus faible dans 14 zones, plus élevé dans 12 et identique dans 2.','In 28 regions of 19 other fields, positive centers have one fibroblast-like neighbor and can be compared with the same negative centers. When this neighbor is shared by multiple positive centers in the region, the gain is lower in 14 regions, higher in 12 and equal in 2.')}</p>
 <p>${L('Dans les 58 zones des autres champs où les deux groupes sont présents, le gain avec deux voisins plutôt qu’un augmente dans 24 zones, diminue dans 29 et reste égal dans 5.','Among the 58 regions in other fields with both counts, gain with two neighbors versus one is higher in 24, lower in 29 and unchanged in 5.')}</p></div>
 <div><h3>${L('Ce que l’on peut conclure','What the data support')}</h3><p>${L('Le poids des zones et la répétition de certains centres expliquent la sensibilité de la moyenne. Les paires qui partagent un centre ou un voisin ne sont pas indépendantes. Les comparaisons entre zones ne dégagent aucune direction constante pour le contexte testé.','Region weights and repeated centers explain why the mean is sensitive. Pairs sharing a center or a neighbor are dependent. Across regions the tested context shows no consistent direction.')}</p>
 <p>${L('Deux inversions strictes sur 56 champs évaluables parmi les 57 déjà analysés. Cette analyse descriptive porte sur 2 435 paires dans 145 zones. Les 23 champs réservés restent exclus.','Two strict reversals among 56 evaluable fields out of 57 previously analyzed. This descriptive analysis covers 2,435 pairs in 145 regions. All 23 reserved fields remain excluded.')}</p></div></div></section>
 <section class="weightBlock"><h3>${L('Calcul et données','Calculation and data')}</h3>
 <p>${L('Dans chaque zone de 128 µm de côté, on compare les centres PanCK élevés à nombre égal de voisins de profil fibroblastique dans un rayon de 20 µm. Un centre est positif si au moins un de ces voisins contient au moins un transcrit ACTA2. Les profils sont estimés. Chaque paire oppose un centre positif et un négatif.','Within each 128 µm square, PanCK-high centers are matched on fibroblast-like neighbor count within 20 µm. A center is positive if at least one such neighbor contains at least one ACTA2 transcript. Profiles are estimated. Each pair includes one positive and one negative center.')}</p>
 <p>${L('Gain local = 100 × (corrections − erreurs introduites) / nombre de paires. Pour la moyenne par zone, chaque gain local est divisé par le nombre de zones. Pour la moyenne par paire, chaque gain local est multiplié par la part des paires de sa zone. On additionne les contributions sans arrondir.','Local gain = 100 × (corrections − errors introduced) / pair count. For the region mean each local gain is divided by the number of regions. For the pair mean each local gain is multiplied by its region’s share of pairs. Contributions are summed before rounding.')}</p>
 <p class="hint">${L('Scores archivés hors fichier d’apprentissage, entraînement limité aux centres ayant au moins un voisin fibroblastique. ACTA2 est exclu des contrôles ARN et reste présent dans l’entrée de Laminar. Aucun réentraînement.','Archived scores held out by file. Training was restricted to centers with at least one fibroblast-like neighbor. RNA controls exclude ACTA2, which remains in the Laminar input. No refitting.')}</p>
 <div class="weightLinks">${Object.entries(weightTitles).map(([k,t])=>`<a href="${archive(k)}">${t} ↗</a>`).join('')}</div></section>`;
 function showRegion(z){
  const r=regions.find(s=>s.zone===z),pieces=local('strata').filter(h=>h.zone===z);
  for(const btn of $('weightPlot').children)btn.setAttribute('aria-pressed',String(btn.dataset.zone===z));
  $('weightRegion').innerHTML=`<div class="labIntro"><h3>${zoneLabel} ${z} · ${sign(r.delta_pp)} pt</h3><a href="${go(z)}">${L('Voir sur la coupe','View on section')} ↗</a></div>
   <p>${centerLabel} · ${r.centers} &nbsp; ${pairLabel} · ${r.pairs}<br>${L('Bons classements','Correct rankings')} · ${L('RVB','RGB')} (${r.rgb_correct}/${r.pairs}) → 1 024 D (${r.vector_correct}/${r.pairs})</p>
   <p>${L('Poids dans la moyenne','Weight in mean')} · ${N(100/base.zones,2)} % → ${N(100*r.pairs/base.pairs,2)} %</p>
   ${table([L('Voisins fibro.','Fib. neighbors'),L('Centres + × −','Centers + × −'),pairLabel,L('Solde','Net')],pieces.map(h=>[h.n_fib,h.positive+' × '+h.negative,h.pairs,txt(h.net)]))}
   <strong>${L('Sans la zone ','Without region ')}${z}</strong>
   ${compare({pairs_left:base.pairs-r.pairs,mean_zone_pp:r.omitting_zone_mean_zone_pp,mean_pair_pp:r.omitting_zone_mean_pair_pp})}`;
  history.replaceState(null,'',labURL('weights',{unit:key,region:z}))
 }
 for(const btn of $('weightPlot').children)btn.onclick=()=>showRegion(btn.dataset.zone);
 $('omitCell').onchange=()=>{
  const id=$('omitCell').value,o=omits.find(x=>x.omit_center===id),r=people.find(x=>x.center===id),u=reused.find(x=>x.id===id);
  $('weightCenter').innerHTML=`${compare(o)}<p>${links([id])} · ${L('solde retiré','net removed')} ${txt(u.net)} / ${o.pairs_removed}<br>
   ${L('Voisins de profil fibroblastique','Fibroblast-like neighbors')} · ${r.fib} / ${r.neighbors}<br>
   ACTA2+ · ${links(r.act_fib_ids.split('|'))||'0'}</p><a href="${one(id,true)}">${L('Examiner le voisinage','Inspect neighborhood')} ↗</a>${!six&&['3917','3951'].includes(id)?`<p><a href="${labURL('case3917',{center:id})}">${L('Analyser les dix classements','Inspect all ten rankings')} ↗</a></p>`:''}`
 };
 $('omitNeighbor').onchange=()=>{
  const id=$('omitNeighbor').value,o=neighbors.find(x=>x.neighbor===id);
  $('weightNeighbor').innerHTML=`${compare(o)}<p>${links([id])} · ${L('solde retiré','net removed')} ${txt(o.net_removed)} / ${o.pairs_removed}<br>
   ${L('Centres positifs concernés','Affected positive centers')} · ${o.distinct_centers}<br>${links(o.centers.split('|'))}</p><a href="${one(id)}">${L('Voir la cellule en 3D','View cell in 3D')} ↗</a>`
 };
 showRegion(initial);$('omitCell').onchange();$('omitNeighbor').onchange()
}


// Archived within-zone comparisons. Model scores are meaningful only within a column.
function labCase(){
 const db=window.case3917;
 const rows=k=>{const [h,...a]=db[k];return a.map(r=>Object.fromEntries(h.map((v,i)=>[v,r[i]])))};
 const ids=['3917','3951','4795','1519'],centers=rows('positive');
 const id=ids.includes(q.get('center'))?q.get('center'):ids[0],c=centers.find(r=>r.center===id);
 const peers=rows('pairs').filter(r=>r.center===id).sort((a,b)=>a.V5-b.V5);
 const rank=Object.fromEntries(rows('rank').filter(r=>r.center===id).map(r=>[r.model,r]));
 const models={C:L('Témoin','Control'),R5:L('RVB','RGB'),V5:'λ 5',V50:'λ 50',V500:'λ 500',V5000:'λ 5 000'};
 const metric=t=>t==='C'||t==='R5'?models[t]:'1 024 D · '+models[t];
 const one=(j,near=false)=>'/3d/index.html'+url('',{pred:'ACTA2',model:'RV',...(near?{neighbors:20,metric:'act',flat:1,profile:'main'}:{})})+'#'+c.field+'/'+j;
 const openPair=j=>'./'+url(c.field,{pred:'ACTA2',gain:'count',model:'RV',region:c.zone,pair:id,compare:j});
 const three=v=>Number(v).toLocaleString(html.lang,{minimumFractionDigits:3,maximumFractionDigits:3});
 const hits=t=>c[t]+' / '+c.pairs;
 const mk=(k,v)=>`<div><span>${k}</span><b>${v}</b></div>`;
 const yes=L('Bien classée','Correct'),no=L('Mal classée','Incorrect');
 const intro={
 '3917':L('Les contrôles seuls placent 3917 devant un seul des dix comparateurs. Avec les RVB, elle en dépasse neuf. Avec les 1 024 dimensions au réglage principal, les dix passent devant elle. Sur les neuf paires perdues face aux RVB, huit étaient déjà mal classées avec les contrôles seuls.','Controls alone place 3917 above just one of the ten comparators. With RGB it outranks nine. At the primary setting all ten outrank it with the 1,024 dimensions. Controls alone already misranked eight of the nine pairs lost relative to RGB.'),
 '3951':L('3951 partage le voisin 4024 et les dix comparateurs de 3917. Les 1 024 dimensions échouent aussi dix fois, mais les RVB ne classaient correctement que deux paires au départ.','3951 shares neighbor 4024 and all ten comparators with 3917. All ten vector rankings also fail, but only two RGB rankings were correct to begin with.'),
 '4795':L('Seul autre centre avec au moins dix comparateurs dont les RVB réussissent au moins 90 % des classements et le vecteur aucun. Le réglage λ 50 ne rétablit aucune de ses paires.','The only other center with at least ten comparators, at least 90% correct with RGB and no correct vector ranking. Setting λ to 50 restores none of its rankings.'),
 '1519':L('La plus grande perte nette hors du champ 4_13. Les RVB réussissent quinze paires contre une pour le vecteur. Le voisin 3030 porte deux transcrits ACTA2.','The largest net loss outside field 4_13. RGB ranks fifteen pairs correctly and the vector ranks one. Neighbor 3030 carries two ACTA2 transcripts.')
 };
 const tab=(heads,lines)=>`<div class="labScroll" tabindex="0"><table><thead><tr>${heads.map(v=>`<th scope="col">${v}</th>`).join('')}</tr></thead><tbody>${lines.map(line=>`<tr>${line.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const bar=rows('aggregate').filter(r=>['others','others_initial','others_added','others_not_file4'].includes(r.sample));
 const samples={others:L('Autres champs','Other fields'),others_initial:L('Série initiale','Initial set'),others_added:L('Champs ajoutés','Added fields'),others_not_file4:L('Hors fichier 4','Excluding file 4')};
 const cases=ids.map(i=>centers.find(v=>v.center===i));
 const distances=rows('distance').filter(r=>r.model==='V5'&&r.subset==='all');
 const factors={neighbor_distance_um:L('Distance au centre du voisin','Distance to neighbor center'),spot_distance_um:L('Distance à l’ARN ACTA2 le plus proche du voisin','Distance to neighbor’s nearest ACTA2 spot'),center_rna:L('Quantité d’ARN du centre','Center RNA count'),panck:L('Nombre de voisins PanCK élevés','PanCK-high neighbor count'),neighbors:L('Nombre total de voisins','Total neighbors')};
 const keyLabel=L('Centre','Center'),region=L('Zones','Regions'),pairsLabel=L('Paires','Pairs');
 const exportNames={rank:L('Scores des centres','Center scores'),pairs:L('Scores des comparateurs','Comparator scores'),positive:L('Voisinages','Neighborhoods'),holdouts:L('Fichiers exclus','Excluded files'),frequency:L('Fréquences','Frequencies'),aggregate:L('Autres champs','Other fields'),distance:L('Contexte local','Local context')};
 $('labMain').innerHTML=`<div class="labIntro"><h2>${L('ACTA2 · Pourquoi le classement s’inverse','ACTA2 · Why the ranking reverses')}</h2>
  <a href="${labURL('weights',{unit:'4_13'})}">${L('Pondération du champ 4_13','Field 4_13 weighting')} ↗</a></div>
  <div class="weightTabs caseTabs">${cases.map(r=>`<a href="${labURL('case3917',{center:r.center})}" ${r.center===id?'aria-current="page"':''}>${r.field} · #${r.center}</a>`).join('')}</div>
  <p>${intro[id]}</p>
  <div id="labStats" class="weightStats">${mk(L('Zone','Region'),c.zone)}${mk(models.C,hits('C'))}${mk(models.R5,hits('R5'))}${mk('1 024 D · λ 5',hits('V5'))}${mk('1 024 D · λ 50',hits('V50'))}${mk(L('Solde à λ 5','Net at λ 5'),labSigned(+c.net,0))}</div>
  <div class="weightGrid caseGrid">
   <div><h3>${L('Un même centre face à ses comparateurs','One center and its comparators')}</h3>
    <p class="hint">${L('Chaque ligne oppose le centre positif à un centre négatif. Les quatre dernières colonnes utilisent les 1 024 dimensions. Sélectionnez une ligne pour voir les scores.','Each row compares the positive center with a negative center. The last four columns use 1,024 dimensions. Select a row to inspect scores.')}</p>
    <div id="caseMatrix">
     <div><span>${L('Indice','ID')}</span>${Object.values(models).map(v=>`<span>${v}</span>`).join('')}</div>
     ${peers.map(p=>`<button data-cmp="${p.negative}" aria-controls="caseScores"><b>${p.negative}</b>${Object.keys(models).map(t=>`<span data-hit="${Number(p['margin_'+t]>0)}" aria-label="${metric(t)} · ${p['margin_'+t]>0?yes:no}">${p['margin_'+t]>0?'✓':'×'}</span>`).join('')}</button>`).join('')}
     <div><span>${L('Justes','Correct')}</span>${Object.keys(models).map(t=>`<b>${c[t]}</b>`).join('')}</div>
    </div><div class="caseLegend"><span>✓ ${yes}</span><span>× ${no}</span></div>
    <p class="hint">${L('λ règle la pénalisation des coefficients du classifieur. Le réglage principal est 5. Les valeurs 50, 500 et 5 000 étaient déjà archivées. Les contrôles sont communs. Les deux représentations viennent de Laminar.','λ controls the classifier coefficient penalty. The primary setting is 5. Settings 50, 500 and 5,000 were already archived. Both Laminar representations use the same controls.')}</p>
   </div>
   <div><div class="labIntro"><h3>${keyLabel} #${id} · ${c.field}</h3><a href="${one(id)}">${L('Fiche 3D','3D detail')} ↗</a></div>
    <p>${L('Seul voisin de profil fibroblastique dans les 20 µm','Only fibroblast-like neighbor within 20 µm')} · <a href="${one(c.neighbor)}">#${c.neighbor}</a> · ${N(c.neighbor_distance_um,2)} µm.<br>
    ${L('Transcrits ACTA2 de ce voisin','ACTA2 transcripts in this neighbor')} · ${c.act_fib} · ${c.spots_um.split('|').map(v=>N(v,2)+' µm').join(' / ')} ${L('du centre.','from the center.')}</p>
    <a class="caseHood" href="${one(id,true)}">${L('Voir le voisinage à 20 µm','View the 20 µm neighborhood')} ↗</a>
    <div id="caseScores" aria-live="polite"></div>
   </div>
  </div>
  <section class="weightBlock"><div class="labIntro"><h2>${L('La sensibilité au réglage','Sensitivity to the classifier setting')}</h2><a href="${labURL('lambda',{file:c.field.split('_')[0],set:'all'})}">${L('Comparer λ par lame','Compare λ by slide')} ↗</a></div>
   <div class="pilotColumns"><div><h3>${L('3917 · dix paires, une cellule positive','3917 · ten pairs, one positive center')}</h3>
   <p>${L('À λ 5, le score de 3917 vaut 2,299. Les dix comparateurs sans signal cible obtiennent de 2,334 à 3,969. À λ 50, le score de 3917 se situe juste au-dessus de leur médiane. Cinq classements redeviennent corrects. À λ 500 et 5 000, neuf le sont.','At λ 5, 3917 scores 2.299. The ten comparators without the target signal score between 2.334 and 3.969. At λ 50, 3917 scores just above their median and five rankings become correct. At λ 500 and 5,000, nine are correct.')}</p>
   <p>${L('Pour le fichier 4, la validation interne sur les autres fichiers avait retenu λ 50 pour le vecteur et λ 5 pour les RVB. En excluant en plus, tour à tour, chacun des sept autres fichiers de l’apprentissage, le vecteur à λ 5 garde zéro à trois réussites contre huit à neuf pour les RVB.','For file 4, internal validation on other files had selected λ 50 for the vector and λ 5 for RGB. When each of the other seven files is also excluded from training in turn, the vector at λ 5 retains zero to three correct rankings versus eight to nine with RGB.')}</p></div>
   <div><h3>${L('Hors du champ 4_13','Outside field 4_13')}</h3>
   <p>${L('Sur 776 centres positifs, seuls 11 ont au moins dix comparateurs, répartis sur quatre zones de trois champs. Un seul, le centre 4795 de 1_5, reproduit le contraste de 3917 avec au moins 90 % de succès pour les RVB et aucun pour le vecteur à λ 5. Avec un minimum de cinq comparateurs, on retrouve trois cas sur 150. Ces seuils décrivent le cas après observation.','Of 776 positive centers, only 11 have ten or more comparators, across four regions in three fields. Only center 4795 in 1_5 repeats the 3917 pattern of at least 90% correct for RGB and zero for the vector at λ 5. With at least five comparators there are three cases in 150. These thresholds describe the case after observation.')}</p>
   <p>${L('La cellule 4795 contient 64 transcrits contre 909 pour 3917. Leur unique voisin de profil fibroblastique porte, dans chaque cas, un seul transcrit ACTA2. Le profil de 4024 reste fibroblastique avec la règle stricte, celui de 4739 change. Ces profils sont estimés.','Cell 4795 has 64 transcripts versus 909 for 3917. Each center has a single fibroblast-like neighbor carrying just one ACTA2 transcript. Under the strict rule, 4024 remains fibroblast-like while 4739 changes profile. These are estimated profiles.')}</p></div></div>
   ${tab([L('Hors 4_13','Excluding 4_13'),region,pairsLabel,models.R5,'1 024 D · λ 5','λ 50','λ 500','λ 5 000',L('λ interne · vecteur','Internal λ · vector')],bar.map(r=>[samples[r.sample],r.zones,N(r.pairs),...['R5','V5','V50','V500','V5000','Vcv'].map(t=>N(r[t],2)+' %')]))}
   <p class="hint">${L('Taux de classement correct, chaque zone a le même poids. Passer de λ 5 à 50 améliore 47 zones, en dégrade 45 et laisse 49 taux inchangés. Les pénalités 500 et 5 000 donnent neuf succès pour 3917 et une moyenne plus faible que λ 5 dans les autres champs.','Correct ranking rate, with equal region weights. Moving from λ 5 to 50 improves 47 regions, worsens 45 and leaves 49 rates unchanged. The settings that recover nine pairs for 3917 have a lower average than λ 5 elsewhere.')}</p>
  </section>
  <section class="weightBlock"><h2>${L('À voisin et comparateurs identiques','Holding the neighbor and comparators fixed')}</h2>
   <p>${L('Hors de 4_13, 61 zones de 37 champs permettent de comparer plusieurs centres positifs partageant le même et unique voisin de profil fibroblastique. On compare leurs taux de réussite face aux mêmes centres négatifs. Pour chaque facteur, on soustrait le taux du centre de valeur plus faible à celui du centre de valeur plus élevée.','Outside 4_13, 61 regions across 37 fields allow comparisons between positive centers sharing the same single fibroblast-like neighbor. Their success rates use the same negative centers. Each contrast subtracts the lower-value center’s success rate from the higher-value center’s rate.')}</p>
   ${tab([L('Facteur comparé','Factor'),region,L('Taux inférieur','Lower rate'),L('Identique','Same'),L('Supérieur','Higher'),L('Écart moyen · pt','Mean difference · pp')],distances.map(r=>[factors[r.factor],r.zones,r.lower,r.equal,r.higher,labSigned(+r.mean_pp)]))}
   <p class="hint">${L('Modèle vectoriel à λ 5. Les écarts sont moyennés par voisin dans la zone, puis par zone. Les égalités du facteur sont exclues. Les comparaisons se recoupent et les autres caractéristiques des cellules peuvent différer.','Vector model at λ 5. Differences are averaged for each shared neighbor within a region, then by region. Tied factor values are omitted. Comparisons overlap and other cell features may differ.')}</p>
   <p>${L('Quand les centres sont plus éloignés du centre de leur voisin commun, le taux de réussite du vecteur baisse de 6,50 points en moyenne, celui des RVB de 4,50 points. Pour leur différence de −2,00 points, le retrait d’un seul champ à la fois donne des valeurs de −3,70 à +0,65. L’écart entre modèles est donc sensible aux champs retenus.','When centers are farther from the center of their shared neighbor, vector accuracy is 6.50 points lower on average and RGB accuracy is 4.50 points lower. Omitting one field at a time changes the −2.00 point difference to values ranging from −3.70 to +0.65. The gap between models is sensitive to field inclusion.')}</p>
   <p>${L('Dans les 42 zones où ce voisin partagé porte un seul transcrit ACTA2, les centres plus éloignés de ce transcrit réussissent moins souvent dans 11 zones, aussi souvent dans 17 et plus souvent dans 14. L’écart moyen est de +0,46 point. La distance au transcrit ne suffit donc pas à expliquer les erreurs de 3917.','In the 42 regions where the shared neighbor carries a single ACTA2 transcript, centers farther from that transcript rank less accurately in 11 regions, equally in 17 and more accurately in 14. The average difference is +0.46 percentage points. Transcript distance alone cannot explain the errors for 3917.')}</p>
  </section>
  <section class="weightBlock"><h3>${L('Portée et données','Scope and data')}</h3>
   <p>${L('Le test classe des paires et ne prédit pas directement un taux d’ACTA2. Le centre positif doit dépasser son comparateur de la même zone. Un centre PanCK élevé est positif si au moins un voisin de profil fibroblastique contient au moins un transcrit ACTA2 à une distance entre centres de 20 µm ou moins. Les deux centres comparés ont le même nombre de voisins de ce profil. Les positions des transcrits servent ici à examiner la distance.','This is a ranking task. The positive center should outrank its comparator from the same region. A PanCK-high center is positive if at least one fibroblast-like neighbor within 20 µm between centers carries at least one ACTA2 transcript. The paired centers have equal numbers of fibroblast-like neighbors. Transcript coordinates are used here to examine distance.')}</p>
   <p class="hint">${L('57 champs archivés, dont 56 évaluables. Les 23 champs réservés sont exclus. Apprentissage restreint hors fichier, contrôles historiques, ACTA2 visible par Laminar. Les résultats décrivent les scores du classifieur associé à chaque représentation. Ils ne permettent pas d’identifier une cause biologique ou une erreur interne de l’encodeur.','57 archived fields, 56 evaluable. The 23 reserved fields are excluded. Restricted training, held out by file, historical controls, ACTA2 visible to Laminar. Scores come from the classifier paired with each representation. They do not identify a biological cause or an internal encoder error.')}</p>
   <div class="weightLinks">${Object.entries(exportNames).map(([v,n])=>`<button data-case-export="${v}">↓ ${n} · CSV</button>`).join('')}</div>
  </section>`;
 function pick(p){
  for(const btn of $('caseMatrix').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.cmp===p.negative));
  $('caseScores').innerHTML=`<h3>#${id} (+) · #${p.negative} (−)</h3>
  ${tab([L('Modèle','Model'),'#'+id,'#'+p.negative,L('Écart','Gap')],Object.keys(models).map(t=>[metric(t),three(rank[t].score),three(p[t]),`<span class="weightDelta" data-dir="${Math.sign(+p['margin_'+t])}">${labSigned(+p['margin_'+t],3)}</span>`]))}
  <p class="hint">${L('Scores bruts à comparer sur une même ligne. Un écart positif signifie que le centre est bien classé. Les échelles diffèrent selon le modèle.','Compare raw scores within a row. A positive gap means the pair ranks correctly. Models have different score scales.')}</p>
  <a id="openCasePair" href="${openPair(p.negative)}">${L('Comparer ces voisinages à λ 5','Compare these neighborhoods at λ 5')} ↗</a>`;
  history.replaceState(null,'',labURL('case3917',{center:id,peer:p.negative}))
 }
 for(const btn of $('caseMatrix').querySelectorAll('button'))btn.onclick=()=>pick(peers.find(p=>p.negative===btn.dataset.cmp));
 for(const btn of $('labMain').querySelectorAll('[data-case-export]'))btn.onclick=()=>{
  const k=btn.dataset.caseExport,[head,...data]=db[k];downloadData('CosMx_3917_'+k,head,data)
 };
 pick(peers.find(p=>p.negative===q.get('peer'))||peers.find(p=>+p.margin_R5>0&&+p.margin_V5<0)||peers[0])
}


// Compare archived vector rankings at fixed and internally selected penalties.
function labLambda(){
 const db=window.lambdaAudit;
 const table=name=>{
  const [head,...rows]=db[name];return rows.map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]])))
 };
 const overall=table('summary'),files=table('slides'),folds=table('validation');
 const sets={reserved:L('23 champs de confirmation','23 held-out fields'),complete:L('80 champs · ensemble','80 fields · combined'),all:L('57 champs déjà analysés','57 previously analyzed fields'),reserved_no6:L('Confirmation · hors fichier 6','Held out · excluding file 6'),complete_no6:L('Ensemble · hors fichier 6','Combined · excluding file 6'),initial:L('49 champs initiaux','49 initial fields'),added:L('8 champs ajoutés','8 added fields'),without_4_13:L('57 · sans le champ 4_13','57 · excluding field 4_13'),min5:L('57 · au moins 5 paires par zone','57 · at least 5 pairs per region'),dense:L('57 · 2 centres ou plus par statut et groupe','57 · 2+ centers per status and group'),one_fib:L('57 · un voisin de profil fibroblastique','57 · one fibroblast-like neighbor')};
 const measures={gain_pp:L('Gain moyen par zone · points','Mean gain per region · points'),net_fixed:L('Erreurs évitées, solde net','Net errors avoided'),pair_pp:L('Gain par paire · points','Gain per pair · points')};
 const start=(id,opts,def)=>Object.hasOwn(opts,q.get(id))?q.get(id):def;
 let sample=start('set',sets,'reserved'),axis=start('axis',measures,'gain_pp'),active=q.get('file')||(sample.startsWith('reserved')?'6':'4');
 const fileLabel=L('Fichier','File'),region=L('Zones','Regions'),pair=L('Paires','Pairs'),chosen=L('λ interne','Internal λ');
 const name={V5:'λ 5',V50:'λ 50',Vcv:chosen};
 const percent=x=>N(x,2)+' %';
 const fmt=v=>labSigned(v,axis==='net_fixed'?0:2);
 const signed=(v,d=2)=>`<b class="weightDelta" data-dir="${Math.sign(v)}">${labSigned(v,d)}</b>`;
 const stat=(l,v)=>`<div><span>${l}</span><b>${v}</b></div>`;
 const tab=(heads,lines)=>`<div class="labScroll" tabindex="0"><table><thead><tr>${heads.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${lines.map(line=>`<tr>${line.map((x,i)=>`<td data-label="${heads[i]}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const series=()=>overall.filter(r=>r.key===sample);
 const forFile=()=>files.filter(r=>r.scope===sample&&r.reference==='V5');
 const head=L('ACTA2 · Le choix de λ sur 80 champs','ACTA2 · Choosing λ across 80 fields');
 const trials=table('comparison'),leave=table('leaveOut');
 const referenceLink=labURL('cosmx',{model:'RV',batch:2});
 const trialRows=['all','reserved','complete'].map(id=>{
  const c=trials.filter(t=>t.key===id),v=c.find(t=>t.reference==='R5'&&t.model==='V5');
  return [`<button type="button" data-trial="${id}">${sets[id]}</button>`,v.zones,N(v.pairs),percent(v.before),percent(v.after),signed(v.gain_pp),signed(c[0].gain_pp),signed(c[1].gain_pp)];
 });
 $('labMain').innerHTML=`<div class="labIntro"><h2>${head}</h2><a href="${labURL('case3917')}">${L('Revoir la cellule 3917','Revisit cell 3917')} ↗</a></div>
  <p>${L('Sur les 23 champs réservés, les 1 024 dimensions à λ = 5 classent mieux les paires que les trois couleurs. Passer à λ = 50 fait perdre 3,36 points par zone. La validation interne en fait perdre 1,00.','On the 23 held-out fields, the 1,024 dimensions at λ = 5 rank pairs better than the three colors. Moving to λ = 50 costs 3.36 points per region. Internal selection costs 1.00 point.')}</p>
  <div id="lambdaTrials">${tab([L('Série','Set'),region,pair,L('RVB · λ 5','RGB · λ 5'),'1 024 D · λ 5',L('Δ vs RVB','Δ vs RGB'),'λ 50 − λ 5',chosen+' − λ 5'],trialRows)}</div>
  <p class="hint">${L('Taux de classement correct, à poids égal par zone. Les trois écarts sont en points. Les deux derniers comparent les réglages du classifieur à 1 024 dimensions. ACTA2 reste visible par Laminar.','Correct ranking rates with equal weight per region. Differences are percentage points. The last two columns compare penalties for the 1,024-dimensional classifier. Laminar still sees ACTA2.')} <a href="${referenceLink}">${L('Voir les 135 nouvelles zones','Explore the 135 new regions')} ↗</a></p>
  <div class="labFields lambdaOptions">${labSelect('lambdaSet',L('Population','Population'),sets,sample)}${labSelect('lambdaAxis',L('Lecture du graphique','Chart metric'),measures,axis)}
   <button id="lambdaExport">↓ ${L('Résultats par fichier','Results by file')} · CSV</button></div>
  <div id="labStats" aria-live="polite"></div>
  <div class="weightGrid lambdaGrid">
   <div><h3>${L('Écart par rapport à λ 5','Change from λ 5')}</h3>
   <div class="lambdaKey"><span>● λ 50</span><span>◆ ${chosen}</span></div>
   <div id="lambdaPlot"></div>
   <p class="hint">${L('Choisissez un fichier pour examiner son réglage. À droite de zéro, le classement s’améliore. Les deux symboles se superposent si la validation retient λ 50.','Select a file to examine its penalty. Positive values indicate improvement. The markers coincide when internal validation selects λ 50.')}</p>
   <p id="lambdaSigns"></p></div>
   <div id="lambdaDetail" aria-live="polite"></div>
  </div>
  <section class="weightBlock"><h3>${L('Erreurs corrigées et introduites','Errors fixed and introduced')}</h3>
   <div id="lambdaBalance"></div><p id="lambdaCompare"></p>
   <p class="hint">${L('Une correction est une paire mal classée avec le premier réglage et bien classée avec le second. Le solde retranche les erreurs nouvelles des corrections. Une zone pèse autant que les autres dans le gain moyen par zone, quel que soit son nombre de paires.','A correction means that the second setting ranks a pair correctly where the first failed. Net errors avoided equal corrections minus new errors. In the region mean, regions have equal weight regardless of pair count.')}</p>
  </section>
  <section class="weightBlock"><h3>${L('Le fichier 6 concentre 109 des 123 nouvelles zones évaluables','File 6 accounts for 109 of the 123 evaluable new regions')}</h3>
   <div class="pilotColumns"><div><p>${L('Sur les 23 champs réservés, λ = 50 améliore le classement dans un fichier sur quatre. Même en retirant le fichier 6, il perd 11,62 points. Il ne reste alors que 14 zones, avec 186 paires.','Across the 23 held-out fields, λ = 50 improves ranking in one of four files. Even after excluding file 6 it loses 11.62 points. Only 14 regions with 186 pairs remain.')}</p></div>
   <div><p>${L('La validation interne conserve λ = 5 pour les fichiers 2 et 6. Sur les quatre fichiers, elle corrige 13 erreurs et en introduit 9. Le gain de 4 paires coexiste avec une baisse du taux moyen par zone, car les zones contiennent des nombres de paires différents.','Internal selection keeps λ = 5 for files 2 and 6. Across all four files it fixes 13 errors and introduces 9. The net gain of 4 pairs coincides with a lower mean regional rate because pair counts vary by region.')}</p></div></div>
   <p class="hint">${L('Contrôle sur les seuls champs de confirmation. Chaque ligne retire un fichier du bilan, à scores constants.','Held-out fields only. Each row omits one file from the summary while keeping the scores fixed.')}</p>
   ${tab([L('Fichier retiré','File omitted'),region,pair,'λ 50 · pt',chosen+' · pt','λ 50 · '+L('solde','net'),chosen+' · '+L('solde','net')],leave.filter(r=>r.scope==='reserved'&&r.model==='V50').map(r=>{
    const v=leave.find(t=>t.scope===r.scope&&t.key===r.key&&t.model==='Vcv');return [r.key,r.zones,N(r.pairs),signed(r.gain_pp),signed(v.gain_pp),signed(r.net_fixed,0),signed(v.net_fixed,0)]
   }))}
  </section>
  <section class="weightBlock"><h3>${L('Pourquoi 297 zones dans le test des couleurs et 268 ici ?','Why are there 297 regions in the color test and 268 here?')}</h3>
   <p>${L('Le test initial compare tous les centres de statuts opposés dans chaque zone. Hors fichier, ajouter les couleurs à la référence porte l’AUC moyenne de 0,5932 à 0,6906 sur 297 zones. Ici, on impose aussi le même nombre de voisins de profil fibroblastique et on utilise les contrôles de la comparaison à 1 024 dimensions. Il reste 268 zones. Les gains des deux tests ne s’additionnent pas.','The initial test compares all opposite-status centers within each region. With one file held out at a time, adding color raises mean AUC from 0.5932 to 0.6906 over 297 regions. Here we also match on fibroblast-like neighbor count and use the controls of the 1,024-dimensional comparison. That leaves 268 regions. The gains from the two tests cannot be added.')} <a href="${labURL('tables',{table:'CosMx/rgb-297'})}">${L('AUC par zone','AUC by region')} ↗</a></p>
  </section>
  <section class="weightBlock"><h3>${L('Protocole et limites','Design and limitations')}</h3>
  <p>${L('Sur 80 champs, 77 contiennent une paire comparable, dont 21 des 23 champs réservés. Le réglage initial est λ = 5. Les filtres par effectif et le retrait de 4_13 portent sur les 57 champs historiques. Chaque paire oppose deux centres PanCK élevés de la même zone, à nombre égal de voisins de profil fibroblastique dans les 20 µm. Le score doit être supérieur pour celui dont au moins un tel voisin contient ACTA2. Les paires peuvent partager des cellules.','Of 80 fields, 77 contain a comparable pair, including 21 of the 23 held-out fields. The initial setting is λ = 5. Count filters and the exclusion of 4_13 apply to the historical 57 fields. Each pair matches two PanCK-high centers from one region with equal counts of fibroblast-like neighbors within 20 µm. The center with ACTA2 in at least one such neighbor should score higher. Pairs can share cells.')}</p>
  <p>${L('Chaque fichier évalué est exclu de l’apprentissage et du choix de λ. Dans les 49 champs initiaux, chacun des sept autres fichiers est mis à tour de rôle de côté pour la validation. Le meilleur taux moyen par zone détermine λ pour le fichier évalué. Les autres contrôles gardent la pénalité 5. ACTA2 reste présent dans l’entrée de Laminar.','The evaluated file is excluded from fitting and penalty selection. Using only initial fields, each of the seven other files is held out in turn for validation. The highest mean regional ranking rate determines the penalty for the evaluated file. Control variables keep penalty 5. Laminar inputs include ACTA2.')}</p>
  <p>${L('Les huit fichiers ne permettent pas de conclure à huit patients indépendants. Les 23 champs réservés proviennent de fichiers déjà représentés. Le pilote de retrait d’ACTA2 est un contrôle distinct sur trois champs déjà explorés.','The eight files do not establish eight independent patients. The 23 held-out fields come from files already represented. The ACTA2 removal pilot is a separate check on three previously examined fields.')}</p>
  <div class="weightLinks"><button data-lambda="comparison">↓ ${L('Comparaisons','Comparisons')} · CSV</button><button data-lambda="validation">↓ ${L('Validation interne','Internal validation')} · CSV</button><button data-lambda="fields">↓ ${L('Champs','Fields')} · CSV</button><button data-lambda="leaveOut">↓ ${L('Retraits','Omissions')} · CSV</button></div></section>`;
 function display(){
  const out=series(),a=out[0],b=out[1];
  for(const btn of $('lambdaTrials').querySelectorAll('[data-trial]')){
   btn.setAttribute('aria-pressed',String(btn.dataset.trial===sample));
   btn.onclick=()=>{sample=btn.dataset.trial;$('lambdaSet').value=sample;display()}
  }
  const rows=forFile(),fixed=rows.filter(r=>r.model==='V50');
  if(!fixed.some(r=>r.key===active))active=fixed[0].key;
  $('labStats').innerHTML=stat(L('Fichiers','Files'),a.files)+stat(region,a.zones)+stat(pair,N(a.pairs))+stat('λ 5',percent(a.before))+stat('λ 50',percent(a.after))+stat(chosen,percent(b.after));
  const bound=Math.max(1,Math.ceil(Math.max(...rows.map(r=>Math.abs(r[axis])))));
  const at=v=>50+46*v/bound;
  $('lambdaPlot').innerHTML=`<div><span>${fileLabel}</span><span class="lambdaAxis"><span>−${bound}</span><span>0</span><span>+${bound}</span></span><span>λ 50</span><span>${chosen}</span></div>`+
   fixed.map(f=>{
    const v=rows.find(p=>p.key===f.key&&p.model==='Vcv'),x=at(f[axis]),y=at(v[axis]);
    return `<button data-file="${f.key}" aria-pressed="${active===f.key}" aria-controls="lambdaDetail"><b>${f.key}</b>
      <span class="lambdaTrack"><i style="left:${Math.min(x,y)}%;width:${Math.abs(x-y)}%"></i><i style="left:${x}%"></i><i style="left:${y}%"></i></span>
      <span>${fmt(f[axis])}</span><span>${fmt(v[axis])}</span></button>`
   }).join('');
  const summary=r=>[1,-1,0].map(sign=>rows.filter(u=>u.model===r.model&&Math.sign(u[axis])===sign).length).join(' / ');
  $('lambdaSigns').innerHTML=`<b>${L('Fichiers en gain / perte / égalité','Files improving / worsening / tied')}</b><br>λ 50 · ${summary(a)} &nbsp; &nbsp; ${chosen} · ${summary(b)}<br><small>${measures[axis]}</small>`;
  $('lambdaBalance').innerHTML=tab([L('Réglages','Settings'),L('Erreurs avant','Errors before'),L('Corrigées','Fixed'),L('Introduites','Introduced'),L('Erreurs après','Errors after'),L('Solde','Net'),L('Par zone · pt','Per region · pp'),L('Par paire · pt','Per pair · pp')],out.map(r=>[name[r.reference]+' → '+name[r.model],N(r.errors_before),r.corrected,r.introduced,N(r.errors_after),signed(r.net_fixed,0),signed(r.gain_pp),signed(r.pair_pp)]));
  $('lambdaCompare').innerHTML=`${L('En comparant directement la validation interne à λ 50, le gain moyen par zone est de ','Comparing internal validation directly with λ 50 gives a mean regional gain of ')}${signed(out[2].gain_pp)} pt. ${L('Solde des erreurs évitées','Net errors avoided')} · ${signed(out[2].net_fixed,0)}.`;
  for(const btn of $('lambdaPlot').querySelectorAll('button'))btn.onclick=()=>{active=btn.dataset.file;detail()};
  detail()
 }
 function detail(){
  for(const btn of $('lambdaPlot').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.file===active));
  const [a,b]=forFile().filter(r=>r.key===active);
  const inner=folds.filter(r=>r.slide===active);
  const line=r=>[name[r.model],percent(r.after),signed(r.gain_pp),r.corrected+' / '+r.introduced,signed(r.net_fixed,0)];
  $('lambdaDetail').innerHTML=`<div class="labIntro"><h3>${fileLabel} ${active} · λ ${a.lambda_v}</h3><span>${a.zones} ${region.toLowerCase()} · ${N(a.pairs)} ${L('paires','pairs')}</span></div>
    <p>${L('À λ 5, le modèle classe correctement','At λ 5 the model correctly ranks')} <strong>${percent(a.before)}</strong> ${L('des paires en moyenne par zone.','of pairs on average per region.')}</p>
    ${tab(['λ',L('Taux','Rate'),L('Δ zone · pt','Δ region · pp'),L('Corr. / introd.','Fixed / new'),L('Solde','Net')],[line(a),line(b)])}
    <h3>${L('Comment λ a été choisi','How λ was selected')}</h3>
    <p class="hint">${L('Taux sur les','Rates on the')} ${inner[0].inner_zones} ${L('zones de validation, hors fichier','validation regions, excluding file')} ${active}.</p>
    <div class="lambdaInner">${inner.map(t=>`<div data-selected="${t.selected}">λ ${N(t.lambda_tested)}<br><b>${percent(t.inner_rate)}</b>${t.selected?' ✓':''}</div>`).join('')}</div>
    <p class="hint">${L('Le choix reste fixe quand vous filtrez les champs du test.','Filtering the evaluation fields leaves the selected penalty unchanged.')}</p>`;
  history.replaceState(null,'',labURL('lambda',{file:active,set:sample,axis}))
 }
 $('lambdaSet').onchange=e=>{sample=e.target.value;display()};
 $('lambdaAxis').onchange=e=>{axis=e.target.value;display()};
 $('lambdaExport').onclick=()=>downloadData('CosMx_lambda_'+sample,db.slides[0],db.slides.slice(1).filter(r=>r[0]===sample));
 for(const btn of $('labMain').querySelectorAll('[data-lambda]'))btn.onclick=()=>{
  const k=btn.dataset.lambda,[h,...values]=db[k];downloadData('CosMx_lambda_'+k,h,values)
 };
 display()
}


function labSources(){
 const [head,...body]=window.lambdaAudit.genes;
 const rows=body.map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]])));
 const choices={remaining:L('26 nouveaux champs','26 additional fields'),previous:L('54 déjà examinés','54 previously examined'),total:L('80 champs · ensemble','80 fields · combined'),remaining_no6:L('Nouveaux · hors fichier 6','Additional · excluding file 6'),initial:L('49 champs initiaux','49 initial fields')};
 const genes={IGFBP7:'IGFBP7',CALD1:'CALD1'},start=(k,options,fallback)=>Object.hasOwn(options,q.get(k))?q.get(k):fallback;
 const pct=v=>N(+v,2)+' %',delta=x=>`<b class="weightDelta" data-dir="${Math.sign(+x)}">${labSigned(+x,2)}</b>`;
 const table=(headers,data)=>`<div class="labScroll" tabindex="0"><table><thead><tr>${headers.map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${data.map(row=>`<tr>${row.map((v,i)=>`<td data-label="${headers[i]}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 const columns=[L('Champs','Fields'),L('Zones','Regions'),L('Voisinages','Neighborhoods'),L('Centre ×1','Center ×1'),L('Centre ×10','Center ×10'),L('Centre et voisins ×10','Center and neighbors ×10'),L('Δ vs ×1','Δ vs ×1'),L('Δ vs ×10','Δ vs ×10')];
 const line=r=>[r.fields,r.zones,N(+r.neighborhoods),pct(r.center_pct),pct(r.center10_pct),pct(r.L_pct),delta(r.change_pp),delta(r.vs_center10_pp)];
 $('labMain').innerHTML=`<div class="labIntro"><h2>${L('Quel profil cellulaire fournit le plus de transcrits ?','Which cell profile contributes the most transcripts?')}</h2><a href="${labURL('tables',{table:'CosMx/source-decisions-80'})}">${L('Décisions par cellule','Cell-level decisions')} ↗</a></div>
 <p>${L('Dans un rayon de 20 µm, on additionne les transcrits du gène par profil estimé, en excluant la cellule centrale. On compare la prédiction de Laminar à ce comptage dans les voisinages où plusieurs profils contribuent et où un profil domine sans égalité.','Within 20 µm, we count transcripts of the gene by estimated profile, excluding the center cell. We compare Laminar predictions with those counts in neighborhoods where several profiles contribute and one profile leads outright.')}</p>
 <div class="labFields">${labSelect('sourcesSet',L('Série','Set'),choices,start('set',choices,'remaining'))}${labSelect('sourcesGene',L('Détail par gène','Gene details'),genes,start('gene',genes,'IGFBP7'))}<button id="sourcesCSV">↓ ${L('Résultats par fichier','Results by file')} · CSV</button></div>
 <section aria-live="polite"><div id="sourcesTotal"></div>
 <p class="hint">${L('Pourcentage de profils dominants correctement identifiés, en donnant le même poids à chaque zone. Les écarts en points comparent le modèle centre et voisins à chaque modèle du centre seul. Les effectifs comptent uniquement les observations évaluables.','Percentage of correctly identified leading profiles, weighting each region equally. Differences in percentage points compare the center and neighbors model against each center-only model. Counts include evaluable observations only.')}</p>
 <div class="labIntro" style="margin-top:20px"><h3 id="sourcesTitle"></h3><a id="sourcesMap"></a></div><div id="sourcesFiles"></div></section>
 <div class="weightBlock"><h3>${L('Pourquoi deux résultats pour le centre seul ?','Why are there two center-only results?')}</h3>
 <p>${L('Le modèle initial du centre seul utilise un multiplicateur de régularisation de 1. Celui du centre et des voisins utilise 10, choisi sur les données initiales. Le contrôle ×10 utilise le même multiplicateur pour le centre seul. La pénalité absolue dépend encore de la variance des entrées. Ce multiplicateur est distinct du λ de l’analyse ACTA2.','The original center-only model uses a regularization multiplier of 1. The model combining center and neighbors uses 10, selected on the initial data. The ×10 control applies the same multiplier to the center alone. The absolute penalty still depends on feature variance. This multiplier is distinct from λ in the ACTA2 analysis.')}</p>
 <p>${L('Les 26 nouveaux champs donnent un gain de 0,68 point pour IGFBP7 et de 4,10 points pour CALD1 à multiplicateur égal. Le résultat varie selon le fichier. Le fichier 6 apporte 120 des 142 zones pour IGFBP7 et 121 des 142 pour CALD1. Les zones ne sont pas forcément les mêmes pour les deux gènes.','Across 26 additional fields the gain at equal multiplier is 0.68 points for IGFBP7 and 4.10 points for CALD1. Results vary by file. File 6 supplies 120 of 142 IGFBP7 regions and 121 of 142 CALD1 regions. The two sets of regions need not coincide.')}</p></div>
 <section class="weightBlock"><h3>${L('Ce que le modèle voit','What the model sees')}</h3>
 <p>${L('Les 1 024 dimensions du centre sont associées à la moyenne des vecteurs voisins, pondérée par les transcrits observés du gène chez chaque voisin. Les profils estimés servent à sélectionner les voisinages, à entraîner et à évaluer le classifieur. Ils sont absents de ses entrées au test. Le modèle a accès au gène. Ce test porte donc sur l’attribution d’un signal déjà mesuré.','The 1,024 center dimensions are combined with the mean of neighboring vectors, weighted by each neighbor’s observed transcript count for the gene. Estimated profiles define eligibility, training labels and evaluation. They are excluded from test inputs. The model sees the gene, so this test concerns attribution of an already measured signal.')}</p>
 <p>${L('Pour ces deux gènes, 54 champs avaient déjà été étudiés. L’apprentissage reste limité aux 49 initiaux, hors fichier évalué. Les 26 autres champs proviennent de fichiers déjà représentés. Les profils sont estimés et les voisinages peuvent se recouvrir.','For these genes, 54 fields were previously analyzed. Training stays within the initial 49 fields, excluding the file being evaluated. The other 26 fields come from files already represented. Profiles are estimated and neighborhoods can overlap.')}</p></section>`;
 function render(){
  const batch=$('sourcesSet').value,gene=$('sourcesGene').value;
  const sel=rows.filter(r=>r.batch===batch);
  $('sourcesTotal').innerHTML=table([L('Gène','Gene'),...columns],sel.filter(r=>r.file==='all').map(r=>[r.gene,...line(r)]));
  $('sourcesTitle').textContent=gene+' · '+choices[batch];
  $('sourcesFiles').innerHTML=table([L('Fichier','File'),...columns],sel.filter(r=>r.gene===gene&&r.file!=='all').map(r=>[r.file,...line(r)]));
  const k=({remaining:'6_1',previous:'1_5',total:'6_1',remaining_no6:'1_14',initial:'1_5'})[batch];
  const link=$('sourcesMap');link.href='./'+url(k,{pred:gene});link.textContent=L('Explorer le champ ','Explore field ')+k+' ↗';
  link.hidden=!Object.values(window.neighborStudy[k].sources).some(r=>r[gene]);
  history.replaceState(null,'',labURL('sources',{set:batch,gene}))
 }
 $('sourcesSet').onchange=$('sourcesGene').onchange=render;
 $('sourcesCSV').onclick=()=>downloadData('CosMx_IGFBP7_CALD1',head,body);
 render()
}


async function labArchive(){
 const bytes=Uint8Array.from(atob(window.atlasTables),x=>x.charCodeAt(0));
 const db=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 for(const [name,rows]of Object.entries(window.atlasWeights))db['CosMx/weight-'+name]=rows;
 const groupOf=k=>k.split('/')[0],groups=[...new Set(Object.keys(db).map(groupOf))],first=Object.hasOwn(db,q.get('table'))?q.get('table'):'Xenium/regions';
 const tablesTitle={
  ...Object.fromEntries(Object.entries(weightTitles).map(([k,v])=>['weight-'+k,v])),
  'regions':L('Gain par zone · 5 coupes','Regional gain · 5 sections'),
  'ty':L('IDO1 par type cellulaire','IDO1 by cell type'),'ctx':L('Contexte immunitaire','Immune context'),
  'total':L('Effectifs par tumeur','Counts by tumor'),'loc':L('Voisinage immunitaire','Immune neighborhood'),
  'decomp':L('Décomposition de U5','U5 decomposition'),'tests':L('Tests par tumeur','Tumor tests'),
  'diag':L('Sensibilité au retrait d’une tumeur','Leave-one-tumor-out sensitivity'),
  'verification-acta2':L('ACTA2 · bilan comparé','ACTA2 · paired review'),'poids-acta2':L('ACTA2 · poids des zones','ACTA2 · region weights'),
  'sources-80':L('IGFBP7 et CALD1 · 80 champs','IGFBP7 and CALD1 · 80 fields'),
  'source-decisions-80':L('IGFBP7 et CALD1 · décisions par cellule','IGFBP7 and CALD1 · cell-level decisions'),
  'ido1-80':L('IDO1 · comptages vérifiés sur 297 zones','IDO1 · counts verified across 297 regions'),
  'rgb-297':L('ACTA2 · AUC du test des couleurs, 297 zones','ACTA2 · color test AUC, 297 regions'),
  'acta2-80':L('ACTA2 · synthèse des 80 champs','ACTA2 · summary of 80 fields'),
  'acta2-80-regions':L('ACTA2 · résultats des 80 champs par zone','ACTA2 · 80 fields by region'),
  'lambda-80':L('ACTA2 · régularisation sur 80 champs','ACTA2 · regularization across 80 fields'),
  'replay-57':L('ACTA2 · synthèse des 57 champs','ACTA2 · summary of 57 fields'),
  'replay-regions':L('ACTA2 · résultats par zone','ACTA2 · region results'),
  'audit-ARN':L('Retrait d’ACTA2 · comptages','ACTA2 removal · counts'),
  'cosmx-zones':L('IDO1, SUCNR1 et NT5E · 297 zones','IDO1, SUCNR1 and NT5E · 297 regions'),
  'Laminar_lames':L('CALD1 et IGFBP7 · 54 champs historiques','CALD1 and IGFBP7 · 54 historical fields')
 };
 const title=k=>{const code=k.split('/')[1];return tablesTitle[code]||code.replaceAll('_',' ').replaceAll('-',' · ')};
 const main=$('labMain');
 main.innerHTML=`<div class="labIntro"><h2>${L('Données des figures','Figure data')}</h2><a id="labGuide">${L('Voir dans l’étude','View in study')} ↗</a></div>
  <p>${L('Les noms de colonnes et les codes d’origine sont conservés. Une case vide indique une valeur absente. Les résultats proviennent de plusieurs analyses, avec des populations et des critères différents.','Original column names and codes are preserved. Empty values are missing. These analyses use different populations and criteria.')}</p>
  <p id="tableNote" class="hint" hidden></p>
  <div class="labFields tableFields">
  ${labSelect('dbGroup',L('Collection','Collection'),Object.fromEntries(groups.map(k=>[k,k])),groupOf(first))}
  ${labSelect('dbTable',L('Table','Table'),{},'')}
  <label>${L('Recherche dans les lignes','Search all rows')}<input type="search" id="dbQuery"></label>
  ${labSelect('dbColumn',L('Colonne','Column'),{},'')}
  ${labSelect('dbTest',L('Condition','Condition'),{eq:'=',gt:'>',ge:'≥',lt:'<',le:'≤',has:L('Contient','Contains'),empty:L('Manquant','Missing')},'eq')}
  <label>${L('Valeur','Value')}<input type="search" id="dbValue"></label>
  <button id="dbClear">${L('Réinitialiser','Reset')}</button></div>
  <div class="labIntro"><h3 id="dbTitle"></h3><button id="dbCSV">↓ CSV</button></div>
  <div class="labScroll" id="dbRows" tabindex="0"></div>
  <div class="labIntro"><span class="hint" id="dbState"></span><div class="row"><button id="dbPrev">‹ ${L('Précédent','Previous')}</button><button id="dbNext">${L('Suivant','Next')} ›</button></div></div>`;
 let header,values,visible=[],index=0,by=-1,dir=1;
 const size=60,num=v=>v==null||String(v).trim()===''?NaN:Number(String(v).replace(',','.'));
 const cmp=(a,b)=>Number.isFinite(num(a))&&Number.isFinite(num(b))?num(a)-num(b):String(a??'').localeCompare(String(b??''),html.lang,{numeric:true});
 function page(){
  const data=visible.slice(index,index+size);
  $('dbRows').innerHTML=`<table><thead><tr>${header.map((name,i)=>`<th><button data-sort="${i}">${labEsc(name)}${by===i?(dir===1?' ↑':' ↓'):''}</button></th>`).join('')}</tr></thead><tbody>${data.map(r=>`<tr>${r.map(v=>`<td>${labEsc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  $('dbRows').scrollTop=0;
  $('dbTitle').textContent=N(visible.length)+' / '+N(values.length)+L(' lignes · ',' rows · ')+N(header.length)+L(' colonnes',' columns');
  $('dbState').textContent=visible.length?N(index+1)+'–'+N(index+data.length)+' / '+N(visible.length):L('Aucune ligne','No rows');
  $('dbPrev').disabled=!index;$('dbNext').disabled=index+size>=visible.length;
  for(const b of $('dbRows').querySelectorAll('[data-sort]'))b.onclick=()=>{
   const value=+b.dataset.sort;
   dir=by===value?-dir:1;by=value;filter()
  }
 }
 function filter(){
  const text=$('dbQuery').value.trim().toLowerCase(),j=+$('dbColumn').value,test=$('dbTest').value,target=$('dbValue').value.trim();
  $('dbValue').disabled=test==='empty';
  visible=values.filter(r=>{
   if(text&&!r.some(v=>String(v??'').toLowerCase().includes(text)))return false;
   const val=r[j];if(test==='empty')return val==null||val==='';
   if(!target)return true;
   if(val==null||val==='')return false;
   if(test==='has')return String(val).toLowerCase().includes(target.toLowerCase());
   if(test!=='eq'&&(!Number.isFinite(num(val))||!Number.isFinite(num(target))))return false;
   const c=cmp(val,target);
   return test==='eq'?c===0:test==='ge'?c>=0:test==='gt'?c>0:test==='le'?c<=0:c<0
  });
  if(by>=0)visible.sort((a,b)=>cmp(a[by],b[by])*dir);
  index=0;page()
 }
 function load(){
  const key=$('dbTable').value;[header,...values]=db[key];by=-1;dir=1;
  const note={
   'CosMx/rgb-297':L('Sur les 297 zones, l’AUC moyenne hors fichier passe de 0,5932 pour la référence (a) à 0,6906 avec les couleurs (b). Elle augmente dans 234 zones, baisse dans 57 et reste égale dans 6. ACTA2 est présent dans l’encodage.','Across 297 regions, mean held-out file AUC rises from 0.5932 for the baseline (a) to 0.6906 with color (b). It increases in 234 regions, decreases in 57 and ties in 6. The encoder sees ACTA2.'),
   'CosMx/ido1-80':L('Détection d’au moins un ARN IDO1 dans le centre PanCK élevé. Avec un voisin de profil fibroblastique exprimant ACTA2 à 20 µm, 262 centres sur 2 364 sont positifs, contre 667 sur 5 949 sans ce voisin. L’écart moyen par zone est de +0,05 point. Il est positif dans quatre fichiers sur huit. Comparaison descriptive, sans modèle prédictif.','Detection of at least one IDO1 transcript in a PanCK-high center. With an ACTA2-expressing fibroblast-like neighbor within 20 µm, 262 of 2,364 centers are positive, versus 667 of 5,949 without one. The regional mean difference is +0.05 points. It is positive in four of eight files. This is a descriptive comparison with no predictive model.'),
   'CosMx/source-decisions-80':L('Le modèle L réunit centre et voisins pondérés par les transcrits observés du gène. Les codes 1, 2 et 3 désignent respectivement les profils PanCK élevé, immunitaire et fibroblastique. Les marges sont des différences de scores bruts.','Model L combines the center with neighbors weighted by observed gene counts. Codes 1, 2 and 3 denote PanCK-high, immune and fibroblast-like profiles, respectively. Margins are raw score differences.')
  }[key];$('tableNote').hidden=!note;$('tableNote').textContent=note||'';
  $('dbQuery').value=$('dbValue').value='';$('dbTest').value='eq';
  $('dbColumn').innerHTML=header.map((c,i)=>`<option value="${i}">${labEsc(c)}</option>`).join('');
  $('labGuide').href='../etude-v1.html'+url('')+'#'+({Xenium:'interfaces',CosMx:'cosmx80',Shiau:'shiau',Validation:'resultats'})[groupOf(key)];
  history.replaceState(null,'',labURL('tables',{table:key}));
  $('dbRows').scrollLeft=0;filter()
 }
 function group(selected){
  $('dbTable').innerHTML=Object.keys(db).filter(k=>groupOf(k)===$('dbGroup').value).sort((a,b)=>title(a).localeCompare(title(b))).map(k=>`<option value="${labEsc(k)}" ${selected===k?'selected':''}>${labEsc(title(k))}</option>`).join('');
  load()
 }
 $('dbGroup').onchange=()=>group(({CosMx:'CosMx/cosmx-zones',Shiau:'Shiau/ty',Xenium:'Xenium/regions',Validation:'Validation/audit-qc'})[$('dbGroup').value]);
 $('dbTable').onchange=load;$('dbClear').onclick=load;
 for(const id of ['dbQuery','dbColumn','dbTest','dbValue'])$(id).oninput=filter;
 $('dbPrev').onclick=()=>{index-=size;page()};$('dbNext').onclick=()=>{index+=size;page()};
 $('dbCSV').onclick=()=>downloadData($('dbTable').value.replace('/','_'),header,visible);
 group(first)
}
// Frozen pilot. Aggregate exact regional fractions without rounding displayed percentages.
function pilotCompleted(records){
 const fields=['6_11','6_4','1_12'];
 const data=records.map(r=>{
  const n=+r.pairs,frac=k=>Math.round(Number(r[k])*n)/n;
  const a=frac('rgb'),b=frac('vec'),c=frac('R_after'),d=frac('V_after');
  if(![a,b,c,d].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||n<1||
   Math.abs(+r.gain-(b-a))>1e-10||Math.abs(+r.gain_after-(d-c))>1e-10)throw Error('Pilot score check');
  return {...r,n,a,b,c,d,id:r.key+'/'+r.zone}
 });
 if(data.length!==19||new Set(data.map(r=>r.id)).size!==19||sum(data,'n')!==424)throw Error('Pilot coverage');
 const keys={'*':L('Les trois champs','All three fields'),...Object.fromEntries(fields.map(k=>[k,k]))};
 const selected=Object.hasOwn(keys,q.get('pilot'))?q.get('pilot'):'*';
 const before=L('Avant','Before'),after=L('Après','After'),change=L('Variation','Change'),rgb=L('RVB','RGB'),vector=L('1 024 D','1,024 D');
 const zone=L('Zone','Region'),pairs=L('Paires','Pairs');
 const pn=x=>(100*x).toLocaleString(L('fr-FR','en-GB'),{minimumFractionDigits:2,maximumFractionDigits:2});
 const pct=x=>pn(x)+' %';
 const delta=x=>Math.abs(x)<1e-9?'0':(x>0?'+':'−')+pn(Math.abs(x));
 const mark=v=>`<b class="weightDelta" data-dir="${Math.abs(v)<1e-9?0:Math.sign(v)}">${delta(v)}</b>`;
 const fieldsOf=k=>data.filter(r=>k==='*'||r.key===k);
 const calc=(rows,byPair=false)=>{
  const count=sum(rows,'n'),m=k=>rows.reduce((s,r)=>s+r[k]*(byPair?r.n:1),0)/(byPair?count:rows.length);
  const a=m('a'),b=m('b'),c=m('c'),d=m('d');
  return {a,b,c,d,pre:b-a,post:d-c,shift:d-c-b+a,count,regions:rows.length}
 };
 const tab=(heads,lines)=>`<table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${lines.map(row=>`<tr>${row.map((v,i)=>`<td data-label="${heads[i]}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const link=r=>`/${url(r.key,{pred:'ACTA2',gain:'points',region:r.zone,model:'RV',inputs:'controls_only'})}`;
 $('labMain').innerHTML=`<div class="labIntro"><h2>${L('Que reste-t-il du gain sans ACTA2 ?','How much of the gain remains without ACTA2?')}</h2><a href="/Suivi_pilote_ACTA2.html${url('')}">${L('Bilan du pilote','Pilot results')} ↗</a></div>
  <p>${L('Les mêmes 424 paires ont été classées deux fois, avec et sans ACTA2 dans les trois champs de test. Chaque zone a le même poids dans l’analyse prévue. L’avantage des 1 024 dimensions sur leur projection en trois couleurs diminue et varie selon le champ.','The same 424 pairs were ranked twice, with and without ACTA2 in the three test fields. Each region has equal weight in the planned analysis. The advantage of the 1,024 dimensions over their three-color projection shrinks and varies by field.')}</p>
  <div class="labFields maskTools">${labSelect('pilotKey',field,keys,selected)}
   ${labSelect('pilotUnit',L('Poids égal pour chaque','Equal weight per'),{region:L('Zone · analyse principale','Region · primary analysis'),pair:L('Paire · sensibilité','Pair · sensitivity')},q.get('weight')==='pair'?'pair':'region')}
   <button id="pilotExport">↓ ${L('Bilan','Summary')} · CSV</button><a href="/Suivi_pilote_ACTA2.csv" download>↓ ${L('19 zones','19 regions')} · CSV</a></div>
  <div id="pilotState" role="status"></div>
  <div class="maskGrid">
   <div><h3>${L('Écart entre les 1 024 dimensions et les RVB','Difference between 1,024 dimensions and RGB')}</h3>
    <p class="maskLegend"><span>○ ${L('Avec ACTA2','With ACTA2')}</span><span>◆ ${L('Sans ACTA2','Without ACTA2')}</span></p>
    <div id="maskPlot"></div>
    <p class="hint">${L('À droite de zéro, le vecteur complet classe mieux les paires. À gauche, les couleurs font mieux. Sélectionnez une ligne pour voir le détail.','To the right of zero, the full vector ranks pairs better. To the left, color performs better. Select a row to inspect the results.')}</p>
   </div>
   <div><h3 id="maskHeading"></h3><div id="maskRates" class="labScroll" tabindex="0"></div><p id="maskCount" class="hint"></p><p id="maskBalance"></p></div>
  </div>
  <section class="weightBlock"><h3>${L('Une zone peut-elle inverser le résultat ?','Can one region reverse the result?')}</h3>
   <p>${L('Ce contrôle descriptif retire une zone du calcul de la moyenne. Les modèles et les scores restent fixes. La zone C01 du champ 6_4 ne comporte que quatre paires. Après retrait d’ACTA2, le vecteur en classe quatre correctement et les RVB une seule.','This descriptive check omits one region when computing the average. Models and scores stay fixed. Region C01 in field 6_4 contains just four pairs. After removing ACTA2, the vector ranks all four correctly and RGB ranks one correctly.')}</p>
   <div class="maskDrop"><label>${L('Zone écartée du bilan ci-dessous','Region omitted from the calculation below')}<select id="maskOmit"></select></label><p id="maskImpact" role="status"></p></div>
  </section>
  <section class="weightBlock"><h3>${L('6_11 · trois classements perdus','6_11 · three lost rankings')}</h3>
   <p>${L('Sur les 42 paires, les couleurs conservent leurs 17 classements corrects. Le vecteur passe de 25 à 22. Une erreur apparaît en A03 pour la paire 721 / 621. En B01, les centres 1255 et 1319 passent tous deux derrière le même comparateur, la cellule 1488. Ces deux changements partagent donc une cellule.','Across 42 pairs, RGB retains its 17 correct rankings. The vector goes from 25 to 22. One new error occurs in A03 for pair 721 / 621. In B01, centers 1255 and 1319 both fall behind the same comparator, cell 1488. These two changes therefore share one cell.')}</p>
   <div class="weightLinks">${['A03','B01'].map(z=>`<a href="${link({key:'6_11',zone:z})}">${L('Avant retrait','Before removal')} · 6_11 / ${z} ↗</a>`).join('')}</div>
  </section>
  <section class="weightBlock"><h3>${L('Résultats par zone','Regional results')}</h3><p class="hint">${L('Toutes les zones de la sélection figurent ici. Les liens ouvrent la coupe avant retrait. Les taux indiquent la part des paires bien classées. Les écarts sont exprimés en points.','All selected regions appear here. Links open the original, unmasked map. Rates describe correct rankings. Differences are percentage points.')}</p>
   <div id="pilotRows" class="labScroll maskRows" tabindex="0"></div></section>
  <section class="weightBlock"><h3>${L('Ce que le retrait permet de conclure','What the removal test can tell us')}</h3>
   <div class="pilotColumns"><div><p>${L('Sur les 19 zones après retrait, le vecteur complet fait mieux dans huit zones, moins bien dans huit et jeu égal dans trois. Le gain moyen change de signe quand on donne le même poids à chaque paire. Certaines paires partagent une cellule.','After removal, the full vector performs better in eight regions, worse in eight and equally in three. The mean advantage changes sign when each pair is weighted equally. Some pairs share a cell.')}</p>
    <p>${L('Les 272 centres appariés ont un profil PanCK élevé. Chaque paire oppose deux centres de la même zone avec autant de voisins de profil fibroblastique à 20 µm. Un seul centre a au moins un tel voisin exprimant ACTA2 selon les données initiales.','The 272 matched centers are PanCK-high. Each pair compares two centers from the same region with equal counts of fibroblast-like neighbors within 20 µm. Only one has such a neighbor expressing ACTA2 in the original data.')}</p></div>
    <div><p>${L('On a retiré 3 167 transcrits ACTA2 sur 4 028 759, dont 764 sans cellule assignée. Les quantités d’ARN de contrôle excluent ACTA2 dans les deux conditions. Les mêmes classifieurs à λ = 5 ont été appliqués après huit décalages par champ.','We removed 3,167 ACTA2 transcripts out of 4,028,759, including 764 unassigned transcripts. Control RNA counts exclude ACTA2 in both conditions. The same classifiers at λ = 5 were applied after eight offsets per field.')}</p>
    <p>${L('L’apprentissage utilise les champs initiaux hors fichier testé et conserve ACTA2 dans les représentations. Le retrait peut modifier les groupes de transcrits traités ensemble. Ces trois champs ciblés, issus de deux fichiers, ne permettent pas de conclure que la prédiction est indépendante d’ACTA2.','Training uses initial fields outside the test file and retains ACTA2 in the embeddings. Removal can change which transcripts are processed together. These three selected fields from two files cannot establish ACTA2-independent prediction.')}</p></div></div>
   <div class="weightLinks"><a href="${labURL('lambda',{set:'complete'})}">${L('Analyse des 80 champs','80-field analysis')} ↗</a><a href="${labURL('weights',{unit:'6_4'})}">${L('Pondération dans 6_4','Weighting in 6_4')} ↗</a></div></section>`;
 const plot=$('maskPlot'),pick=$('pilotKey'),unit=$('pilotUnit'),omit=$('maskOmit');
 const axis=v=>50+v*250;
 const groupKeys=[...fields,'*'];
 const impact=()=>{
  const g=fieldsOf(pick.value),rest=g.filter(r=>r.id!==omit.value),byPair=unit.value==='pair';
  const base=calc(g,byPair),post=calc(rest,byPair),r=g.find(z=>z.id===omit.value);
  const proportion=byPair?r.n/base.count:1/g.length;
  $('maskImpact').innerHTML=`${L('Poids de la zone','Region weight')} <strong>${pct(proportion)}</strong> · ${L('Écart après retrait d’ACTA2','Gap after ACTA2 removal')} &nbsp;${mark(base.post)} → ${mark(post.post)} pt<br><span class="hint">${rest.length} ${L('zones restantes','remaining regions')} · ${post.count} ${L('paires','pairs')}</span>`;
 };
 function render(){
  const key=pick.value,g=fieldsOf(key),byPair=unit.value==='pair',v=calc(g,byPair);
  const h=calc(g,!byPair);
  $('pilotState').innerHTML=`<b>${keys[key]}</b> · ${g.length} ${L('zones','regions')} · ${v.count} ${L('paires','pairs')} · ${L('Écart avant puis après retrait','Gap before and after removal')} &nbsp;${mark(v.pre)} → ${mark(v.post)} pt`;
  plot.innerHTML=`<div><span>${field}</span><span class="maskScale"><span>−20</span><span>0</span><span>+20</span></span><span>${before}</span><span>${after}</span></div>`+
   groupKeys.map(k=>{
    const f=calc(fieldsOf(k),byPair),a=axis(f.pre),b=axis(f.post);
    return `<button type="button" data-pilot="${k}" aria-pressed="${key===k}"><b>${k==='*'?L('Total','All'):k}</b>
     <span aria-hidden="true" class="maskTrack"><i style="left:${Math.min(a,b)}%;width:${Math.abs(a-b)}%"></i><i style="left:${a}%"></i><i style="left:${b}%"></i></span>
     <span>${delta(f.pre)}</span><strong>${delta(f.post)}</strong></button>`
   }).join('');
  for(const btn of plot.querySelectorAll('button'))btn.onclick=()=>{pick.value=btn.dataset.pilot;render();plot.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
  $('maskHeading').textContent=keys[key]+L(' · classements corrects',' · correct rankings');
  $('maskRates').innerHTML=tab([L('Modèle','Model'),before,after,change],[
   [rgb,pct(v.a),pct(v.c),mark(v.c-v.a)+' pt'],[vector,pct(v.b),pct(v.d),mark(v.d-v.b)+' pt'],
   [L('Écart','Gap'),mark(v.pre)+' pt',mark(v.post)+' pt',mark(v.shift)+' pt']]);
  const counts=m=>sum(g.map(r=>({n:+r[m]})),'n');
  $('maskCount').textContent=L('Paires corrigées / nouvelles erreurs après retrait','Pairs fixed / new errors after removal')+' · '+vector+' '+counts('V_better')+' / '+counts('V_worse')+' · '+rgb+' '+counts('R_better')+' / '+counts('R_worse')+'.';
  $('maskBalance').innerHTML=`${byPair?L('À poids égal par zone','With equal region weights'):L('À poids égal par paire','With equal pair weights')} · ${mark(h.pre)} → ${mark(h.post)} pt`;
  const keep=omit.dataset.group===key&&g.some(r=>r.id===omit.value)?omit.value:g.find(r=>r.id==='6_4/C01')?.id||g[0].id;omit.dataset.group=key;
  omit.innerHTML=options(Object.fromEntries(g.map(r=>[r.id,r.key+' · '+r.zone+' · '+r.n+L(' paires',' pairs')])),keep);impact();
  $('pilotRows').innerHTML=tab([field,zone,pairs,rgb+' · '+before,vector+' · '+before,'Δ '+before,rgb+' · '+after,vector+' · '+after,'Δ '+after,change],
   g.map(r=>[`<a href="${link(r)}">${r.key} ↗</a>`,r.zone,r.n,pct(r.a),pct(r.b),mark(r.b-r.a),pct(r.c),pct(r.d),mark(r.d-r.c),mark(r.d-r.c-r.b+r.a)]));
  history.replaceState(null,'',labURL('pilot',{pilot:key,weight:unit.value}));
 }
 $('pilotExport').onclick=()=>{
  const out=[];
  for(const k of groupKeys)for(const mode of ['region','pair']){
   const v=calc(fieldsOf(k),mode==='pair');
   out.push([k==='*'?'all':k,mode,v.regions,v.count,...['a','b','pre','c','d','post','shift'].map(t=>+(v[t]*100).toFixed(8))]);
  }
  downloadData('CosMx_ACTA2_pilote',['field','weight','regions','pairs','rgb_before_pct','vec_before_pct','gap_before_pp','rgb_after_pct','vec_after_pct','gap_after_pp','gap_change_pp'],out)
 };
 omit.onchange=impact;pick.onchange=unit.onchange=render;render();
}


function pilotComparison(){
 const pick=k=>labURL('weights',{unit:k});
 const previous=labURL('cosmx',{model:'RV',inputs:'controls_only'});
 const visible=labURL('tables',{table:'CosMx/poids-acta2'});
 const main=L('À nombre égal de voisins, la moyenne par zone favorise les 1 024 dimensions de 1,76 point sur les 145 zones évaluables. Elle vaut +2,25 points sur les 117 zones initiales et −0,30 sur les 28 ajoutées. Retirer ACTA2 des contrôles seuls ne modifie aucun des 2 435 classements RVB ou vectoriels.','At equal neighbor counts, the average across 145 evaluable regions favors 1,024 dimensions by 1.76 points. This changes from +2.25 points in the initial 117 regions to −0.30 in the 28 added regions. Removing ACTA2 from controls alone changes none of the 2,435 RGB or vector rankings.');
 const change=L('Deux des 56 champs évaluables changent de signe selon la pondération. Dans 6_4, la zone C01 gagne 3 paires sur 4. Elle contribue pour +6,82 points à la moyenne par zone et +1,57 à la moyenne par paire. G03 perd 10 paires sur 28. Avec au moins deux centres par statut, C01 sort du calcul et le gain moyen du champ passe à −0,29 point sur 10 zones.','Two of the 56 evaluable fields change sign when weighting changes. In 6_4, region C01 gains 3 of 4 pairs. It contributes +6.82 points to the region mean and +1.57 to the pair mean. G03 loses 10 of 28 pairs. Requiring at least two centers per status excludes C01 and the field mean falls to −0.29 points across 10 regions.');
 return `<section class="pilotCheck"><div class="labIntro"><h2>${L('Avant le réencodage · analyse des 57 premiers champs','Before re-encoding · first 57 fields')}</h2><a href="${previous}">${L('Examiner les 80 champs','Explore all 80 fields')} ↗</a></div>
  <div class="pilotColumns"><div><h3>${L('1 024 dimensions contre RVB','1,024 dimensions versus RGB')}</h3><p>${main}</p></div>
  <div><h3>${L('Pourquoi la moyenne change','Why the average changes')}</h3><p>${change}</p><div class="row"><a href="${pick('6_4')}">6_4 ↗</a><a href="${pick('4_13')}">4_13 ↗</a><a href="${visible}">${L('Décomposer les écarts','Breakdown by region')} ↗</a></div></div></div>
  <p class="hint">${L('Résultats descriptifs. Une inversion selon le poids donné aux zones ne suffit pas à établir une différence biologique. La comparaison commune après retrait attend les trois champs.','Descriptive findings. A sign change under different weights cannot establish a biological difference. The pooled post-removal comparison requires all three fields.')}</p></section>`
}

async function labPilot(){
 $('labMain').innerHTML=`<div class="labIntro"><h2>${L('Réencodage sans ACTA2','Re-encoding without ACTA2')}</h2><a href="/Suivi_pilote_ACTA2.html${url('')}">${L('Suivi local','Local progress')} ↗</a></div>
 <p>${L('Trois champs entiers sélectionnés pour ce pilote exploratoire. Les modèles et les paires sont figés. On retire ACTA2 des entrées au moment de la prédiction, y compris les ARN non assignés. L’apprentissage initial conserve ACTA2.','Three whole fields selected for this exploratory pilot. Models and pairs are fixed. ACTA2 is removed at prediction time, including unassigned transcripts. Original training retains ACTA2.')}</p>
 <div class="labFields">${labSelect('pilotKey',field,{'*':L('Tous','All'),'6_11':'6_11','6_4':'6_4','1_12':'1_12'},'*')}
 <button id="pilotRefresh">${L('Actualiser','Refresh')}</button><a href="/Suivi_pilote_ACTA2.csv" download>↓ CSV</a></div>
 <p id="pilotState" role="status"></p><div class="labScroll" id="pilotRows" tabindex="0"></div>
 <p class="hint">${L('Les liens ouvrent le bilan avant retrait avec les mêmes contrôles hors ACTA2. Les tirets signalent les résultats indisponibles. L’écart mesure le classement du vecteur 1 024 D moins celui des RVB, en points de pourcentage.','Links open the before-removal map with identical controls excluding ACTA2. Dashes indicate unavailable results. The difference is 1,024 D minus RGB accuracy in percentage points.')}</p>${pilotComparison()}`;
 async function render(){
  const response=await fetch('./Suivi_pilote_ACTA2.csv',{cache:'no-store'});
  if(!response.ok)throw Error('Pilot data unavailable');
  const [header,...cells]=(await response.text()).trim().split(/\r?\n/).map(x=>x.split(';'));
  const all=cells.map(r=>Object.fromEntries(header.map((k,i)=>[k,r[i]])));
  if(!all.length||!all.every(r=>['6_11','6_4','1_12'].includes(r.key)&&/^[A-G]0[1-5]$/.test(r.zone)))throw Error('Invalid pilot');
  drawPilot(all)
 }
 let pilotRows=[];
 function drawPilot(all){
  pilotRows=all;
  const filter=$('pilotKey').value,data=all.filter(r=>filter==='*'||r.key===filter);
  const nr=rows.filter(r=>r.status==='encoded').length;
  const valid=r=>['R_after','V_after','gain_after'].every(k=>r[k]&&Number.isFinite(+r[k]));
  const completed=all.every(valid)&&new Set(all.map(r=>r.key)).size===3&&all.reduce((a,r)=>a+Number(r.pairs),0)===424;
  if(completed){clearInterval(pollPilot);viewer.refresh=()=>{};pilotCompleted(all);return}
  const format=(x,delta=false)=>x==null||x===''?'—':delta?labSigned(100*Number(x)):N(100*Number(x),2);
  const scoreText=data.every(r=>r.rgb&&r.vec)&&filter!=='*'?L(' · Écart avant retrait ',' · Difference before removal ')+format(data.reduce((s,r)=>s+Number(r.gain),0)/data.length,true)+' pt':'';
  $('pilotState').textContent='CosMx · '+nr+'/80   ·   '+data.filter(valid).length+'/'+data.length+L(' zones avec résultat après retrait',' regions with a post-removal result')+scoreText+(completed&&filter==='*'?L(' · Écart moyen avant puis après ',' · Mean difference before and after ')+['gain','gain_after'].map(k=>format(all.reduce((a,r)=>a+Number(r[k]),0)/all.length,true)+' pt').join(' → '):'');
  const heads=[field,L('Zone','Region'),L('Paires','Pairs'),L('RVB avant %','RGB before %'),L('1 024 D avant %','1,024 D before %'),L('Δ avant','Δ before'),L('RVB après %','RGB after %'),L('1 024 D après %','1,024 D after %'),L('Δ après','Δ after')];
  $('pilotRows').innerHTML=`<table><thead><tr>${heads.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${data.map(r=>`<tr><td><a href="./${url(r.key,{pred:'ACTA2',gain:'points',region:r.zone,model:'RV',inputs:'controls_only'})}">${r.key} ↗</a></td><td>${r.zone}</td><td>${N(r.pairs)}</td>${['rgb','vec','gain','R_after','V_after','gain_after'].map(k=>`<td>${format(r[k],k.startsWith('gain'))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 }
 const safe=()=>render().catch(()=>{$('pilotState').textContent=L('Suivi indisponible.','Tracking unavailable.');$('pilotRows').replaceChildren()});
 $('pilotKey').onchange=()=>drawPilot(pilotRows);$('pilotRefresh').onclick=()=>refresh().then(safe);viewer.refresh=safe;
 const pollPilot=setInterval(()=>{if(!document.hidden)safe()},60000);await safe()
}


let amas=null,amasArn=null,amasVu=null,amasRendu=new Set();
// Les amas et leurs champs vivent a cote du visualiseur : on les lit tels
// quels plutot que de les rededuire des positions.
async function loadAmas(){
 if(amas)return amas;
 const [g,rna]=await Promise.all([
  fetch('../cosmx-groupes.json').then(r=>r.ok?r.json():null).catch(()=>null),
  fetch('../rna-cosmx/index.json').then(r=>r.ok?r.json():{}).catch(()=>({}))]);
 amas=g&&g.groups?g.groups:[];
 amasArn=new Set(Object.values(rna||{}).map(v=>v.groupe));
 // Les amas dont tous les champs portent leurs couleurs Laminar ont une
 // vignette deja rendue : cinq megaoctets de cellules par amas, c'est trop
 // pour les redessiner ici.
 amasRendu=new Set(await fetch('./amas/index.json').then(r=>r.ok?r.json():[]).catch(()=>[]));
 return amas
}
function makeGallery(){
 gallery.hidden=false;stage.hidden=true;topNav();
 gallery.innerHTML=`${datasetHead()}<div class="overview collection" id="cosmx"><div><div class="groupHeading"><h2>CosMx</h2><span class="hint">GSE310352</span></div><p id="cosmxTotals"></p></div>
 <div class="catalogActions"><a href="./fields.csv" download>${L('Tableau','Table')} &darr; CSV</a><button type="button" id="detail" class="iconBtn" aria-haspopup="dialog" title="${L('Détail des champs','Field detail')}" aria-label="${L('Détail des champs','Field detail')}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11.2v4.8M12 7.7v.25"/></svg></button></div></div><div id="maps"></div><dialog id="fieldsDlg" class="sheet"></dialog>`;
 $('detail').onclick=openFields;
 drawAmas();
 if(location.hash==='#cosmx'||location.hash==='#xenium')requestAnimationFrame(()=>$(location.hash.slice(1)).scrollIntoView())
}
// Le detail par champ quitte la page pour cette feuille : il sert a verifier,
// pas a choisir.
function openFields(){
 const d=$('fieldsDlg'),done=rows.filter(r=>r.status==='encoded').length,plan=rows.filter(r=>r.selected).length;
 const ordre=['encoded','pending','other'],rang=k=>{const i=ordre.indexOf(k);return i<0?ordre.length:i};
 const liste=[...rows].sort((a,b)=>rang(a.status)-rang(b.status)||a.key.localeCompare(b.key,undefined,{numeric:true}));
 d.innerHTML=`<form method="dialog" class="sheetHead"><h3>${L('Détail des champs','Field detail')}</h3><button aria-label="${L('Fermer','Close')}">&#10005;</button></form>
 <p class="running">${done} / ${plan} ${L('champs retenus encodés','selected fields encoded')}<progress value="${done}" max="${plan||1}" aria-label="Laminar"></progress></p>
 <div class="sheetScroll"><table><thead><tr><th>${field}</th><th>${L('Statut','Status')}</th><th>${L('Cellules','Cells')}</th><th>${L('Transcrits','Transcripts')}</th></tr></thead><tbody>${liste.map(r=>`<tr><td>${r.key}</td><td>${statusNames[r.status]||r.status}</td><td>${N(r.cells)}</td><td>${N(r.rna)}</td></tr>`).join('')}</tbody></table></div>
 <p class="hint"><a href="./fields.csv" download>${L('Tableau complet','Full table')} &darr; CSV</a></p>`;
 d.showModal()
}
function amasCard(g,i){
 const fs=g.fields.map(f=>map[f.k]).filter(Boolean);
 const arn=fs.reduce((n,r)=>n+(r.rna||0),0);
 const ouvrable=!amasArn||amasArn.has(i);
 const un=g.fovs.length===1;
 const titre=slide+' '+g.slide+' &middot; '+(un?field:L('Champs','Fields'))+' '+g.fovs.join('/');
 const u='./'+url('',{coupe:'c:'+i});
 const vue=amasRendu.has(i)
  ? `<span class="amasVue"><img src="./amas/${i}.webp" alt="" loading="lazy" decoding="async"></span>`
  : `<span class="amasVue" data-fields="${g.fields.map(f=>f.k).join(',')}"></span>`;
 return `<a class="windowLink amasLink${ouvrable?'':' off'}"${ouvrable?` href="${u}"`:' aria-disabled="true"'}>
 ${vue}
 <b>${titre}${ouvrable?' <span aria-hidden="true">&#8599;</span>':''}</b>
 <small>${N(g.cells)} ${L('cellules','cells')}<br>${arn?N(arn)+' '+L('transcrits','transcripts'):L('contours seuls','outlines only')}${ouvrable?'':` &middot; <em>${L('à venir','pending')}</em>`}</small></a>`
}
// Un amas tient plusieurs champs ; c'est le visualiseur d'atlas qui sait les
// assembler, celui que champ.html sert deja. On le monte ici pour que la carte
// reste sur l'ecran des coupes au lieu d'en partir.
async function openAmas(v){
 const g=await loadAmas(),i=Number(String(v).slice(2)),a=g[i];
 if(!a){makeGallery();return}
 document.body.classList.add('view','xview');gallery.hidden=true;stage.hidden=false;
 const un=a.fovs.length===1;
 const titre=slide+' '+a.slide+' \u00b7 '+(un?field:L('Champs','Fields'))+' '+a.fovs.join('/');
 document.title=titre+' \u00b7 CosMx \u00b7 Succinylation Atlas';
 const ouvrables=g.map((_,j)=>j).filter(j=>!amasArn||amasArn.has(j)),k=ouvrables.indexOf(i);
 viewerNav('c:'+i,sectionOptions('')+optionsAmas(g,'c:'+i),'');
 $('choose').onchange=e=>allerVers(e.target.value);
 const saut=d=>{if(!ouvrables.length)return;
  allerVers('c:'+ouvrables[(k+d+ouvrables.length)%ouvrables.length])};
 $('prev').onclick=()=>saut(-1);$('next').onclick=()=>saut(1);
 const lg=html.lang==='en'?'en':'fr';
 stage.innerHTML=`<div id="amasScene"><iframe id="amasCadre" title="${titre}"`
  +` src="../atlas/vue-${lg}.html?coupe=c:${i}&lang=${lg}"></iframe></div>`;
 // Comme champ.html : la coque herite du theme de la page, sinon elle trace
 // ses empreintes en clair sur un fond sombre.
 const c=$('amasCadre');
 c.addEventListener('load',()=>{const s=c.contentDocument;if(!s)return;
  s.documentElement.dataset.theme=html.dataset.theme||'light';
  c.contentWindow.draw?.()})
}
async function drawAmas(){
 const g=await loadAmas();
 if(!g.length){$('maps').innerHTML=`<p class="hint">${L('Amas indisponibles.','Clusters unavailable.')}</p>`;return}
 const parLame=new Map();
 g.forEach((a,i)=>{if(!parLame.has(a.slide))parLame.set(a.slide,[]);parLame.get(a.slide).push([a,i])});
 $('cosmxTotals').innerHTML=`${parLame.size} ${L('lames','slides')} &middot; ${g.length} ${L('amas','clusters')} &middot; ${rows.length} ${L('champs','fields')} &middot; ${N(sum(rows,'cells'))} ${L('cellules','cells')} &middot; ${N(sum(rows,'rna'))} ${L('transcrits','transcripts')}`;
 $('maps').innerHTML=[...parLame].map(([s,list])=>`<section class="slide"><div class="groupHeading"><h2>${slide} ${s}</h2><span class="hint">${list.length} ${L('amas','clusters')} &middot; ${N(list.reduce((n,[a])=>n+a.cells,0))} ${L('cellules','cells')}</span></div><div class="windows amasGrid">${list.map(([a,i])=>amasCard(a,i)).join('')}</div></section>`).join('');
 peindreAmas()
}
// Chaque vignette d'amas est composee des vignettes de ses champs, placees
// comme le visualiseur les place : l'ordonnee se compte depuis le haut.
function peindreAmas(){
 if(amasVu)amasVu.disconnect();
 amasVu=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){amasVu.unobserve(e.target);peindreUn(e.target)}},{rootMargin:'320px'});
 for(const el of document.querySelectorAll('.amasVue[data-fields]'))amasVu.observe(el)
}
function peindreUn(el){
 if(el.dataset.fait)return;el.dataset.fait='1';
 const fs=(el.dataset.fields||'').split(',').map(k=>map[k]).filter(Boolean);
 if(!fs.length)return;
 const W=984.96,H=656.64;
 const x0=Math.min(...fs.map(f=>f.x)),y1=Math.max(...fs.map(f=>f.y));
 const w=Math.max(...fs.map(f=>f.x))-x0+W,h=y1-Math.min(...fs.map(f=>f.y))+H;
 const s=384/w,c=document.createElement('canvas');
 c.width=384;c.height=Math.max(1,Math.round(h*s));
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
 ctx.fillStyle='#0c111a';ctx.fillRect(0,0,c.width,c.height);
 el.appendChild(c);
 for(const f of fs){
  const im=new Image();im.decoding='async';
  im.onload=()=>ctx.drawImage(im,(f.x-x0)*s,(y1-f.y)*s,W*s,H*s);
  im.src='./mini/'+f.key+'.png'
 }
}
async function refresh(first=false){
 const res=await fetch('./status.json',{cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);
 const a=await res.json();if(!a.length)throw Error('CosMx');
 const version=a.map(t=>t.key+t.status).join(',');
 if(!first&&version===flag)return;
 flag=version;rows=a;map=Object.fromEntries(a.map(t=>[t.key,t]));all=a.map(t=>t.key);
 if(first){
  const inv=await fetch('./xenium/inventory.json');windows2D=await inv.json()
 }
 if(first&&Object.hasOwn(labModes,q.get('lab')))await renderStudy();
 else if(first&&Object.hasOwn(windows2D,q.get('section')))await openSection(q.get('section'));
 else if(first&&String(q.get('coupe')||'').startsWith('c:'))await openAmas(q.get('coupe'));
 else if(first&&map[q.get('field')]&&typeof startViewer==='function')startViewer(q.get('field'));
 else if(viewer)viewer.refresh();else if(first)makeGallery();else drawAmas();
}
const deep=location.hash.match(/^#([0-9]+(?:b[23])?_\d+)\/(\d+)$/);
if(deep)q.set('field',deep[1]);
else if(/^#[1-6](?:b[23])?_\d+$/.test(location.hash)){
 q.set('field',location.hash.slice(1));if(location.pathname.startsWith('/3d/'))q.set('mode','3d')
}
fetch('data/ouvrables.json').then(r=>r.ok?r.json():[]).catch(()=>[])
 .then(liste=>{ouvrables=new Set(liste)})
 .then(()=>refresh(true))
 .catch(e=>{console.error(e);toast(L('Données locales indisponibles.','Local data unavailable.'))});
setInterval(()=>{if(!document.hidden)refresh().catch(()=>toast(L('Suivi local indisponible','Local tracking offline')))},30000);
