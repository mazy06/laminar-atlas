// Orthographic section viewer. All physical positions use local micrometres.
function startViewer(initial,amas){
 const width=amas?amas.largeur:5472*.18,height=amas?amas.hauteur:3648*.18,pi=Math.PI,rad=pi/180,step=.8;
 const fnum=(k,f,a,b)=>clamp(q.has(k)&&Number.isFinite(+q.get(k))?+q.get(k):f,a,b),txt=(v,d=1)=>N(v,d);
 const selected=L('Sélection','Selection'),cmp=L('Comparer','Compare'),rna=L('Transcrits','Transcripts'),cells=L('Cellules','Cells'),slab=L('Plan de coupe','Section plane');
 const zoneName=L('Zone des transcrits nucléaires (estimation, pas un contour mesuré)','Nuclear-transcript zone (estimate, not a measured outline)');
 const tooFew=L('Trop peu de transcrits nucléaires pour estimer leur zone','Too few nuclear transcripts to estimate their zone');
 const zoneTip=n=>L('Construite à partir des '+N(n)+' transcrits que CosMx a classés "Nuclear". Les données ne contiennent ni contour de noyau ni image DAPI.','Built from the '+N(n)+' transcripts classified as "Nuclear" by CosMx. The data contain neither nuclear outlines nor DAPI images.');
 const sourceText=L('Contour XY de la cellule · segmentation CosMx. Relief 3D · estimation entre les centiles 5 et 95 des plans z de ses ARN.','Cell XY outline · CosMx segmentation. 3D relief · estimate between the 5th and 95th percentiles of its RNA z planes.');
 const zoneRule=L('Enveloppe convexe après filtrage à deux fois la distance médiane au centre médian XY. Minimum de 8 transcrits retenus.','Convex hull after filtering at twice the median distance from the median XY center. At least 8 retained transcripts required.');
 const comp=[L('Hors cellule','Unassigned'),L('ARN nucléaires','Nuclear RNA'),L('Membrane','Membrane'),L('Cytoplasme','Cytoplasm')];
 const compCol=['#3fa7a0','#5c7cfa','#ffd43b','#ff8787'],genePal=['#ffac49','#53d5ef','#e694e9','#ade775','#ff7977','#b2a1ff','#eed974','#82b2ff','#ff609c','#12ecae','#d0f439','#f09d83'];
 const cellModes={type:L('Profil estimé','Estimated profile'),rgb:'Laminar · '+L('RVB','RGB'),act:'ACTA2',n:rna,ck:'PanCK',cd45:'CD45',cd3:'CD3',dapi:'DAPI'};
 const groupModes={z:L('Plan focal z','Focal plane z'),comp:L('Compartiment','Compartment'),type:L('Profil cellulaire','Cell profile'),gene:L('Gènes choisis','Selected genes')};
 const txModes={fam:L('Familles','Families'),gene:L('Gène','Gene'),comp:groupModes.comp,z:groupModes.z,type:groupModes.type};
 const rules={main:L('Principale','Main'),strict:L('Stricte','Strict'),rna:L('ARN','RNA')};
 const cam={x:fnum('x',width/2,-width,2*width),y:fnum('y',height/2,-height,2*height),zoom:fnum('zoom',1,.4,100),yaw:fnum('yaw',0,-3600,3600),tilt:fnum('tilt',0,0,89.5),auto:q.get('auto')!=='0',three:q.get('mode')==='3d'};
 let fields=[initial],panes=[],genes=(q.get('genes')||'').split(',').filter(t=>/^[\w.-]+$/.test(t)).slice(0,8),filterSet=new Set(),solo=null;
 if(map[q.get('with')]&&q.get('with')!==initial)fields.push(q.get('with'));
 if(q.get('hidden'))filterSet=new Set(q.get('hidden').split(',').map(Number).filter(Number.isInteger));
 if(q.has('solo')&&Number.isInteger(+q.get('solo')))solo=+q.get('solo');
 let F=null,hl=-1,mask=0,pendingDeep=deep,flight=0;
 let focus=0,painted=false,raf=0,geoFrame=0,tab='view',tool='browse',picked=null,mark=[],region=null,drag=null,hover=null,commitTimer,sectionTimer;
 const cp={x:fnum('cx',width/2,0,width),y:fnum('cy',height/2,0,height),z:fnum('cz',4.5,-32,31)};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let explosion=fnum('spread',0,0,100),mix=cam.three?1:0;
 const opt=(key,o,d)=>Object.hasOwn(o,q.get(key))?q.get(key):d;
 const select=(k,label,opts,v)=>`<label class="gridlabel">${label}<select id="${k}">${options(opts,v)}</select></label>`;
 const range=(k,label,min,max,val,inc=1)=>`<label class="range">${label}<output id="v_${k}"></output><input type="range" min="${min}" max="${max}" step="${inc}" value="${val}" id="${k}"></label>`;
 const check=(id,t,v)=>`<label><input id="${id}" type="checkbox" ${v?'checked':''}>${t}</label>`;
 const btn=(id,t,label=t)=>`<button type="button" id="${id}" aria-label="${label}" title="${label}">${t}</button>`;
 const labelField=()=>Object.fromEntries(rows.map(r=>[r.key,r.key+(innerWidth>760?' · '+marks[r.status]+' '+N(r.cells):'')]));
 document.body.classList.add('view');gallery.hidden=true;stage.hidden=false;
 viewerNav(amas?amas.nom:initial,allChoices(labelField,amas?amas.nom:initial),`<select id="other" aria-label="${cmp}"><option value="">${cmp}…</option>${optionsChamp(labelField(),fields[1]||'')}</select>`);
 const tabs=tabTitles;
 const modes={XY:'XY · '+L('de dessus','top'),XZ:'XZ · '+L('de face','front'),YZ:'YZ · '+L('de côté','side'),free:L('Libre','Free')};
 stage.innerHTML=`${workspaceTools()}
 <div id="desk">${viewSurface()}
 <aside id="side"><div id="focusCard" class="panel" hidden></div>${viewerTabs()}
 <div class="panel" id="view"><h2>${L('Champ de tissu','Tissue field')}</h2>
 <canvas id="minimap" width="600" height="250" tabindex="0" aria-label="${L('Mini-carte, cliquer pour déplacer la vue','Minimap, click to navigate')}"></canvas>
 <div class="row">${check('showC',cells,q.get('cells')!=='0') }${check('showT',rna,q.get('tx')!=='0')}</div>
 <label class="zoneToggle"><input id="nuclei" type="checkbox" ${q.get('zone')==='0'?'':'checked'}><i></i><span>${zoneName}</span></label>
 <p id="nucCount"></p>
 <label class="densCheck"><input id="density" type="checkbox" checked>${dot('#3fa7a0')}${L('Espace hors cellule (ARN non attribué)','Outside cells (unassigned RNA)')}</label>
 <div id="densCount"></div><p>${L('Densité estimée à partir des ARN non attribués par carré de 4 µm, en échelle logarithmique. Noir = sans signal.','Density estimated from unassigned RNA per 4 µm square on a log scale. Black = no signal.')}</p>
 ${select('cellMode',L('Couleur des cellules','Cell color'),cellModes,opt('color',cellModes,'type'))}
 <div id="cellKey" class="legend"></div>
 ${select('rule',L('Règle de profil','Profile rule'),rules,opt('rule',rules,'main'))}<p class="hint">${relative}</p>
 <hr>${select('txMode',L('Transcrits','Transcripts'),txModes,opt('points',txModes,'fam'))}
 <div id="txKey" class="legend"></div><div id="geneUI"><label class="gridlabel" for="gene">${L('Superposer jusqu’à huit gènes','Overlay up to eight genes')}</label>
 <div id="geneBox"><input id="gene" type="search" placeholder="ACTA2, VIM, IDO1" list="geneList" autocomplete="off"><datalist id="geneList"></datalist>${btn('addGene','+',L('Ajouter un gène','Add gene'))}</div><div id="chips" class="chips"></div></div>
 <p id="lod" class="hint"></p><hr>
 ${range('relief',L('Relief vertical','Vertical scale'),1,35,fnum('relief',6,1,35))}${check('autoTilt',L('Incliner au zoom','Tilt on zoom'),cam.auto)}
 ${range('pitch',L('Inclinaison 3D','3D tilt'),0,89.5,cam.tilt,.5)}${range('heading',L('Rotation 3D','3D rotation'),-180,180,cam.yaw)}
 <p>${sourceText} ${L('Sans ARN, le contour reste plat.','Outlines without RNA remain flat.')}</p>
 ${check('motion',L('Animer les transitions','Animate transitions'),!reduced&&q.get('motion')!=='0')}
 <p>${L('← → champ · 2 / 3 vue · + / − zoom · E éclater · C couper · Échap annuler. En 3D, glisser pour tourner, Maj + glisser pour déplacer.','← → field · 2 / 3 view · + / − zoom · E explode · C slice · Esc cancel. Drag to orbit in 3D, Shift + drag to pan.')}</p></div>
 <div class="panel" id="layers" hidden><h2>${L('Vue éclatée','Exploded view')}</h2>
 ${select('group',L('Séparer par','Split by'),groupModes,opt('by',groupModes,'z'))}
 ${range('spread',L('Écartement','Spacing'),0,100,explosion)}<div class="row">${btn('expand',L('Séparer','Separate'))}${btn('collapse',L('Rassembler','Reassemble'))}${btn('showAll',L('Tout voir','Show all'))}</div>
 <p id="layerInfo"></p><div id="layerRows"></div><div id="geneSlot"></div>
 <p>${L('Les effectifs correspondent aux transcrits du champ actif. L’écartement et le relief sont visuels. Les mesures utilisent les coordonnées d’origine.','Counts refer to transcripts in the active field. Spacing and relief are visual. Measurements use the original coordinates.')}</p></div>
 <div class="panel" id="section" hidden><h2>${slab}</h2><div class="row">${check('plane',L('Afficher le plan','Show plane'),q.get('plane')==='1') }${check('clip',L('Isoler','Isolate'),q.get('clip')==='1')}</div>
 ${select('orient',L('Orientation','Orientation'),modes,opt('axis',modes,'XY'))}
 ${range('cx','X',0,width,cp.x,.1)}${range('cy','Y',0,height,cp.y,.1)}${range('cz','Z',-2,16,cp.z,.1)}
 <div id="angles">${range('az',L('Azimut','Azimuth'),0,360,fnum('az',35,0,360))}${range('el',L('Inclinaison','Inclination'),0,180,fnum('el',45,0,180))}</div>
 ${range('thick',L('Épaisseur','Thickness'),.2,100,fnum('thick',.8,.2,100),.2)}
 <div id="views"></div><p id="sectionHint"></p><p>${L('Les plans focaux mesurent plusieurs profondeurs d’une même coupe. Le pas z de 0,8 µm est approximatif. Cliquer sur une section pour déplacer les trois axes.','Focal planes measure depths in one section. The 0.8 µm z spacing is approximate. Click any section to reposition all three axes.')}</p></div>
 <div class="panel" id="cell" hidden><h2>${L('Inspecteur','Inspector')}</h2><div id="inspect"></div>
 ${range('radius',L('Rayon du voisinage','Neighborhood radius'),5,100,20)}<div id="near"></div><div id="selection"></div></div></aside>
 </div><div id="tip" hidden></div>`;
 $('choose').value=initial;$('other').value=fields[1]||'';
 const on=(id,fn)=>$(id).onclick=fn,num=id=>+$(id).value,toggle=(id,b)=>$(id).setAttribute('aria-pressed',String(b)),current=()=>panes[focus]?.data;
 const compNames=()=>[...names,L('Sans cellule','Unassigned')];
 const genColor=(g,i)=>{
  if(genes.includes(g))return genePal[genes.indexOf(g)];
  return Fam.resolve(g).base
 };
 const zColor=z=>['#827fe7','#7689ea','#638ee9','#559ff4','#59b8ec','#6ccce1','#94dbdd','#bfe0d3','#e2dcc0','#f1cb94','#ffb46f','#f59659','#f28167','#f57b80','#e77e9c','#d591c2','#cb9fe6','#ccb4f1','#e2cdf8'][z+2]||'#e3ddeb';
 const statusText=r=>marks[r.status]+' '+statusNames[r.status];
 function persist(){
  clearTimeout(commitTimer);commitTimer=setTimeout(()=>{
   if(F||pendingDeep)return;
   const params={...forecasts.params(),split:+splitOn,divider:fraction.toFixed(3),zone:+$('nuclei').checked,mode:cam.three?'3d':'2d',x:cam.x.toFixed(2),y:cam.y.toFixed(2),zoom:cam.zoom.toFixed(4),yaw:cam.yaw.toFixed(2),tilt:cam.tilt.toFixed(2),auto:+cam.auto,with:fields[1],color:$('cellMode').value,rule:$('rule').value,points:$('txMode').value,genes:genes.join(','),spread:num('spread'),by:$('group').value,plane:+$('plane').checked,clip:+$('clip').checked,axis:$('orient').value,tx:+$('showT').checked,cells:+$('showC').checked,motion:+$('motion').checked};
   if(solo!==null)params.solo=solo;if(filterSet.size)params.hidden=[...filterSet].join(',');
   for(const k of ['cx','cy','cz','relief','az','el','thick'])params[k]=num(k);
   if(amas)chargerTranscrits();
   history.replaceState(null,'','./'+(amas?url('',{...params,coupe:amas.nom}):url(fields[0],params)));$('back').href='./'+url('')+'#cosmx';
  },140)
 }
 function updateLabels(){
  for(const i of stage.querySelectorAll('input[type=range]'))$('v_'+i.id).textContent=txt(+i.value)+(i.id==='relief'?'×':i.id==='spread'?' %':i.id==='cz'?' · '+txt(+i.value*step)+' µm':['pitch','heading','el','az'].includes(i.id)?'°':' µm');
  $('angles').hidden=$('orient').value!=='free';
  toggle('d3',cam.three);toggle('d2',!cam.three);toggle('explode',num('spread')>0);toggle('slice',$('plane').checked);
  toggle('measure',tool==='measure');toggle('lasso',tool==='lasso');
  $('hint').textContent=tool==='measure'?L('Choisir deux points dans le plan XY.','Choose two points in XY.'):tool==='lasso'?L('Entourer des centres cellulaires.','Outline cell centers.'):forecasts.on()?forecasts.cellHint():cam.three?L('Glisser pour tourner · Maj + glisser pour déplacer','Drag to rotate · Shift + drag to pan'):L('Molette pour zoomer · cliquer sur une cellule','Wheel to zoom · click a cell');
 }
 function showTab(t){
  tab=t;
  for(const id of Object.keys(tabs)){toggle('tab_'+id,id===t);$(id).hidden=id!==t}
  $('side').scrollTop=0;
  if(t==='layers')layers();
  if(t==='view'){$('lod').before($('geneUI'));mini()}
  if(t==='cell')inspect();
  if(t==='section')sections();
 }
 for(const id of Object.keys(tabs))on('tab_'+id,()=>showTab(id));
 const zValues=d=>[...new Set([...Array.from({length:10},(_,i)=>i),...Object.keys(d.zcounts).map(Number)])].sort((a,b)=>a-b);
 function layers(){
  const d=current();if(!d)return;
  const g=$('group').value;let opts=[];
  if(g==='z')opts=zValues(d).map(z=>[z,'z '+z,zColor(z),d.zcounts[z]||0]);
  if(g==='comp')opts=comp.map((v,i)=>[i,v,compCol[i],d.comp[i]]);
  if(g==='type')opts=compNames().map((v,i)=>[i,v,txTypes[i],d.types[$('rule').value][i]]);
  if(g!=='gene'&&$('geneSlot').contains($('geneUI')))$('lod').before($('geneUI'));
  if(g==='gene'){opts=genes.map((v,i)=>[i,v,genePal[i],d.counts[d.genes.indexOf(v)]||0]);if(tab==='layers')$('geneSlot').append($('geneUI'))}
  $('layerInfo').textContent=d.key+' · '+(g==='gene'&&!genes.length?L('Ajouter des gènes à séparer.','Add genes to separate.'):g==='z'?L('Les indices z du fichier sont conservés. Une ligne à zéro ne contient aucun ARN.','Original z indices are retained. A zero row contains no RNA.'):rna);
  $('layerRows').innerHTML=opts.map(([i,v,color,n])=>`<div><label><input data-layer="${i}" type="checkbox" ${visible(i)?'checked':''}>${dot(color)}${v}</label><span>${N(n)}</span><button data-solo="${i}" aria-pressed="${solo===i}" aria-label="Solo ${v}">Solo</button></div>`).join('');
  for(const e of $('layerRows').querySelectorAll('input'))e.onchange=()=>{const v=+e.dataset.layer;if(solo!==null){filterSet=new Set(opts.filter(([i])=>i!==solo).map(r=>r[0]));solo=null}if(e.checked)filterSet.delete(v);else filterSet.add(v);layers();invalidate()};
  for(const e of $('layerRows').querySelectorAll('button'))e.onclick=()=>{solo=solo===+e.dataset.solo?null:+e.dataset.solo;layers();invalidate()}
 }
 const visible=i=>solo===null?!filterSet.has(i):i===solo;
 function keys(){
  forecasts.refresh();
  const d=current();if(!d)return;
  $('nucCount').textContent=N(d.nuclei.filter(Boolean).length)+' / '+N(d.m)+L(' cellules. ',' cells. ')+zoneRule;
  $('nuclei').closest('label').title=zoneName+' · '+L('Les données ne contiennent ni contour de noyau ni image DAPI.','The data contain neither nuclear outlines nor DAPI images.');
  $('densCount').textContent=N(d.dens.n)+' '+rna.toLowerCase()+' · '+N(d.dens.p*100,2)+' %';
  const c=$('cellMode').value,m=$('txMode').value;
  $('cellKey').innerHTML=c==='type'?typeLegend:c==='rgb'?`<span>${dot('#8792a3')} ${L('Gris · encodage absent','Gray · no encoding')} (${N(d.rgb.filter(s=>!s).length)})</span><small>${L('Couleur estimée par Laminar à partir des ARN spatiaux.','Color estimated by Laminar from spatial RNA.')}</small>`:`<span class="ramp"></span> 0 → ${N(d.max[c])} · log(1+x)`;
  $('txKey').innerHTML=m==='type'?typeLegend:m==='comp'?comp.map((v,i)=>`<span>${dot(compCol[i])}${v}</span>`).join(''):m==='z'?zValues(d).map(v=>`<span>${dot(zColor(v))}${v}</span>`).join(''):'';
  $('geneList').innerHTML=[...new Set(panes.flatMap(p=>p.data?.genes||[]))].sort().map(v=>`<option value="${v}"></option>`).join('');
  $('chips').innerHTML=genes.map((g,i)=>`<button data-i="${i}" title="${L('Retirer','Remove')} ${g}">${dot(genePal[i])}${g} · ${N(d.counts[d.genes.indexOf(g)]||0)} ×</button>`).join('');
  for(const e of $('chips').children)e.onclick=()=>{genes.splice(+e.dataset.i,1);changeGenes()};
  if(m==='fam')familyLegend($('txKey'),d.familyCounts,d.n);
  if(m==='gene')geneLegend($('txKey'),d,ranking(d,d.counts));
  if(m==='type')$('txKey').innerHTML=names.map((n,k)=>dot(txTypes[k])+n).join(' ')+dot(txTypes[4])+comp[0];
  $('fieldInfo').textContent=fields.length>1?L('Caméras synchronisées','Linked cameras'):L('Pas XY 0,18 µm · z ≈ 0,8 µm','XY 0.18 µm · z ≈ 0.8 µm');
 }
 function changeGenes(){
  mask=0;hl=-1;$('txMode').value='gene';$('showT').checked=true;filterSet.clear();solo=null;keys();layers();invalidate()
 }
 function addGene(){
  const list=[...new Set(panes.flatMap(p=>p.data?.genes||[]))];let misses=[];
  for(const v of $('gene').value.trim().split(/[,; ]+/)){
   const g=list.find(n=>n.toUpperCase()===v.toUpperCase());
   if(!g)misses.push(v);else if(!genes.includes(g)&&genes.length<8)genes.push(g);else if(!genes.includes(g))toast(L('Huit gènes déjà sélectionnés.','Eight genes already selected.'))
  }
  $('gene').value='';if(misses.length)toast(L('Gène introuvable · ','Gene not found · ')+misses.join(', '));changeGenes()
 }
 on('addGene',addGene);$('gene').onkeydown=e=>{if(e.key==='Enter')addGene()};
 function load(i,k){
  const pane=panes[i];pane.worker?.terminate();pane.data=null;window.viewerReady=false;
  $('predPanel').inert=true;$('predPanel').setAttribute('aria-busy','true');
  pane.busy.textContent=(amas?L('Chargement de l\u2019amas ','Loading cluster ')+amas.titre:L('Chargement du champ ','Loading field ')+k)+'\u2026';pane.cap.textContent=amas?amas.titre:k;pane.key=k;
  const run=pane.worker=new Worker('decode.js');
  const fail=m=>{pane.busy.textContent=L('Données indisponibles · ','Data unavailable · ')+m;console.error(m)};
  run.onerror=e=>fail(e.message);
  run.onmessage=({data:d})=>{
   run.terminate();if(d.error)return fail(d.error);
   if(pane.worker!==run)return;
   pane.data=d;d.fams=d.genes.map(Fam.resolve);d.familyCounts=new Array(14).fill(0);
   d.fams.forEach((f,i)=>{f.color=parseInt(f.c.slice(1),16);d.familyCounts[f.k]+=d.counts[i]});pane.density=densityPlane(d);d.max={};for(const col of ['act','n','ck','cd3','cd45','dapi'])d.max[col]=Math.max(1,...d.c[col]);
   if(amas){if(d.m!==amas.cellules)return fail('inventory');
    pane.cap.innerHTML=amas.titre+' \u00b7 '+N(d.m)+' '+cells;}
   else{const r=map[k];if(d.n!==r.rna||d.m!==r.cells)return fail('inventory');
    pane.cap.innerHTML=capText(k,d.m,d.n,statusText(r));}
   pane.busy.textContent='';pane.thumb=new Image();pane.thumb.onload=()=>mini();pane.thumb.src=amas?('amas/'+amas.indice+'.webp'):('mini/'+k+($('density').checked?'.map':'')+'.png');
   d.xlo=Math.min(...d.c.x);d.xhi=Math.max(...d.c.x);d.zs=zValues(d);
   if(panes.every(p=>p.data)){keys();layers();inspect();if(forecasts.on())showTab('view');else if($('plane').checked)showTab('section');else if(num('spread'))showTab('layers');else showTab(tab);window.viewerReady=true;
    $('predPanel').inert=false;$('predPanel').removeAttribute('aria-busy');
    if(!pendingDeep&&forecasts.on())requestAnimationFrame(()=>{if(!F&&current())forecasts.restorePair()});
    if(pendingDeep){const id=+pendingDeep[2];pendingDeep=null;
     const j=d.ids[id];if(j>=0)requestAnimationFrame(()=>{
      isolate(panes[0],j);
      if(F&&q.has('neighbors')){
       F.openHood=true;F.requested=true;
       $('radius').value=fnum('neighbors',20,5,100);
       F.profile=opt('profile',rules,$('rule').value)
      }
     });else toast(L('Cellule introuvable','Cell not found'))}
   }invalidate()
  };run.postMessage(amas?{amas,encoded:true}:{key:k,encoded:map[k].status==='encoded'})
 }
 function open(){
  stopCamera();
  hl=-1;mask=0;focus=0;mark=[];region=null;picked=null;hover=null;$('tip').hidden=true;
  panes.forEach(p=>{p.worker?.terminate();p.spr?.destroy();p.gl?.destroy()});panes=[];
  $('panes').classList.toggle('twice',fields.length>1);
  $('panes').innerHTML=fields.map(k=>`<div class="pane"><div class="cap"></div><div class="film"><canvas class="model"></canvas><canvas class="rna" hidden aria-hidden="true"></canvas><canvas tabindex="0" class="glass" aria-label="${field} ${k}"></canvas><svg class="callouts" aria-hidden="true"></svg><div class="focusTitle"></div><div class="busy"  role="status"></div></div></div>`).join('');
  for(const el of $('panes').children){
   const p={el,cap:el.querySelector('.cap'),glass:el.querySelector('.glass'),model:el.querySelector('.model'),busy:el.querySelector('.busy')};
   p.rna=el.querySelector('.rna');p.labels=el.querySelector('.callouts');p.title=el.querySelector('.focusTitle');p.grip=splitGrip(el.querySelector('.film'),x=>{fraction=x;request();persist()});panes.push(p);events(p)
  }
  fields.forEach((k,i)=>load(i,k));forecasts.refresh(true);$('choose').value=amas?amas.nom:fields[0];$('other').value=fields[1]||'';invalidate()
 }
 function switchField(k){if(map[k].status!=='encoded'&&$('cellMode').value==='rgb'){$('cellMode').value='type';splitOn=false}fields[0]=k;if(fields[1]===k)fields.length=1;filterSet.clear();solo=null;open()}
 function go(dir){switchField(all[(all.indexOf(fields[0])+dir+all.length)%all.length])}
 $('choose').onchange=e=>{const v=e.target.value;if(windows2D[v])location.assign(sectionUrl(v,forecasts.on()?{...forecasts.params(false),pred:'fibro'}:{}));else if(String(v).startsWith('c:'))location.assign('./'+url('',{coupe:v}));else switchField(v)};
 $('other').onchange=e=>{fields=e.target.value&&e.target.value!==fields[0]?[fields[0],e.target.value]:[fields[0]];open()};
 on('prev',()=>go(-1));on('next',()=>go(1));


 function invalidate(){
  for(const p of panes)if(p.data)p.data.style=null;
  updateLabels();request();if(tab==='section'){clearTimeout(sectionTimer);sectionTimer=setTimeout(sections,125)}
  persist()
 }
 function request(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;panes.forEach(render);if(!F)mini()})}
 function style(d){
  if(d.style)return d.style;
  const r=F?.hood?.rule||$('rule').value,cc=F?.hood?.mode||$('cellMode').value,tc=$('txMode').value,g=$('group').value;
  const values=d.c[r],idx=Int16Array.from(d.genes,v=>genes.indexOf(v));
  const color=d.c.id.map((id,j)=>{
   if(cc==='type')return palette[values[j]];
   if(cc==='rgb')return d.rgb[j]||'#8792a3';
   const f=Math.log1p(d.c[cc][j])/Math.log1p(d.max[cc]),c=f<.5?[66,87,131]:[130,158,181],e=f<.5?[130,158,181]:[255,232,137];
   return '#'+c.map((a,i)=>Math.round(a+(e[i]-a)*(f<.5?2*f:2*f-1)).toString(16).padStart(2,'0')).join('')
  });
  const zs=d.zs,low=zs[0],high=zs[zs.length-1],num=g==='z'?high-low+1:g==='comp'?4:g==='type'?5:Math.max(genes.length,1);
  const cGene=d.genes.map((v,i)=>genColor(v,i)),cZ=Array.from({length:64},(_,i)=>zColor(i-32)),typeColors=txTypes;
  const layer=i=>g==='z'?(d.code[i]&63)-32:g==='comp'?(d.id[i]?d.code[i]>>6:0):g==='gene'?idx[d.gene[i]]:values[d.ids[d.id[i]]]??4;
  const pointColor=i=>tc==='fam'?d.fams[d.gene[i]].c:tc==='gene'?cGene[d.gene[i]]:tc==='comp'?compCol[d.id[i]?d.code[i]>>6:0]:tc==='z'?cZ[d.code[i]&63]:typeColors[values[d.ids[d.id[i]]]??4];
  const shift=v=>num===1?0:((v-(g==='z'?low:0))/(num-1)-.5);
  const hasDens=$('density').checked,keep=i=>!(mask&(1<<d.fams[d.gene[i]].k))&&(hasDens||d.id[i]!==0)&&(!genes.length||idx[d.gene[i]]>=0)&&visible(layer(i));
  if(!d.gIndex||d.gTag!==genes.join(',')){
   const a=[];if(genes.length)for(let i=0;i<d.n;i++)if(idx[d.gene[i]]>=0)a.push(i);
   d.gIndex=Uint32Array.from(a);d.gTag=genes.join(',')
  }
  const hex=c=>parseInt(c.slice(1),16);
  return d.style={r,cc,tc,g,values,color,pointColor,layer,keep,shift,low,high,num,parts:compCol.map(hex),types:txTypes.map(hex),zcols:cZ.map(hex),cGene}
 }
 function basis(p){
  const w=p.glass.clientWidth,h=p.glass.clientHeight,fit=.94*Math.min(w/width,h/height),sc=cam.zoom*fit;
  const tilt=mix*(cam.auto?10+Math.max(0,Math.min(1,(Math.log2(cam.zoom)-.2)/2.7))*48:cam.tilt);
  const a=cam.yaw*rad*mix,cs=Math.cos(a),sn=Math.sin(a),ct=Math.cos(tilt*rad),st=Math.sin(tilt*rad);
  const ex=explosion/100*mix*Math.min(1420,.83*h/sc),relief=F?.elevation??(step*num('relief')*mix*(cam.auto?.12+.88*clamp((cam.zoom-1)/3,0,1):1));
  const fade=F?.fade||0,ox=-fade*(1-(F?.hood?.t||0))*(innerWidth<=760?0:clamp(260-(innerWidth-w)/2,0,w*.13)),oz=fade*(F?.mid||0)*relief;
  const oy=oz*st*sc;
  const project=(x,y,z=0)=>[w/2+ox+sc*(cs*(x-cam.x)-sn*(y-cam.y)),h/2+oy-sc*(ct*(sn*(x-cam.x)+cs*(y-cam.y))+st*z)];
  const invert=(x,y,z=0)=>{const a=(x-w/2-ox)/sc,b=((h/2+oy-y)/sc-st*z)/ct;return[cam.x+cs*a+sn*b,cam.y-sn*a+cs*b]};
  return {w,h,sc,ox,oy,oz,tilt,cs,sn,ct,st,project,invert,ex,relief}
 }
 function zCell(d,j,v){
  const s=style(d),empty=d.c.n[j]===0;
  let gap=s.g==='type'?v.ex*s.shift(s.values[j]):v.ex?-.53*v.ex:0;
  if(s.g!=='type'&&v.ex>0)gap-=v.relief*(s.high-s.low)/2;
  const bottom=empty?0:d.c.z0[j]-4.5,top=empty?0:d.c.z1[j]-4.5;
  return [bottom*v.relief+gap,top*v.relief+gap]
 }
 function showCell(d,j){
  const s=style(d);
  return s.g!=='type'||visible(s.values[j])
 }
 function crop(v,pad=30){
  const pts=[];for(const x of [-pad,v.w+pad])for(const y of [-pad,v.h+pad])pts.push(v.invert(x,y));
  return [Math.min(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),Math.max(...pts.map(v=>v[1]))]
 }
 function trace(ctx,poly,close=true){
  if(!poly.length)return;ctx.beginPath();ctx.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)ctx.lineTo(...poly[i]);if(close)ctx.closePath()
 }
 function contour(d,j,v,z){
  const poly=[];for(let i=d.off[j];i<d.off[j+1];i++)poly.push(v.project(d.xy[2*i],d.xy[2*i+1],z));return poly
 }
 function inside(x,y,poly){
  let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)b=!b}return b
 }
 function pointOpacity(v){
  if(!$('showT').checked)return 0;
  if(genes.length||num('spread')>0||solo!==null||filterSet.size||$('plane').checked||!$('showC').checked)return 1;
  const t=clamp((v.sc-3.2)/3.2,0,1);
  return t*t*(3-2*t)
 }
 function hasPoints(v){return pointOpacity(v)>0}
 function paint2D(ctx,p,v,wire){
  const d=p.data,s=style(d),[a,b,c,e]=crop(v,80),zoom=cam.zoom;
  const dual=!forecasts.on()&&splitOn&&availableSplit(),boundary=fraction*v.w;
  ctx.lineJoin='round';p.glass.dataset.geometry='contours';
  const alpha=pointOpacity(v);
  ctx.lineWidth=clamp(v.sc*.25,.11,.86);
  const channel=(a,b)=>Math.round(a+alpha*(b-a));
  ctx.strokeStyle='rgb('+channel(9,180)+','+channel(16,202)+','+channel(25,232)+')';
  for(let j=0;j<d.m;j++){
   const x=d.c.x[j],y=d.c.y[j];
   if(x<a||x>b||y<c||y>e||!showCell(d,j)||!cellCut(d,j))continue;
   const poly=contour(d,j,v,0);
   if(poly.length<3){const [x0,y0]=v.project(x,y);ctx.save();ctx.strokeStyle='#e8eefc';ctx.strokeRect(x0-2,y0-2,4,4);ctx.restore();continue}
   trace(ctx,poly);ctx.globalAlpha=.98-.91*alpha;
   if(!dual){ctx.fillStyle=s.color[j];ctx.fill()}
   else{
    const first=poly[0][0]<boundary;
    const left=palette[s.values[j]],right=d.rgb[j]||'#8792a3';
    if(poly.some(pt=>(pt[0]<boundary)!==first)){
     const shape=new Path2D();shape.rect(0,0,boundary,v.h);
     ctx.save();ctx.clip(shape);ctx.fillStyle=left;ctx.fill();ctx.restore();
     const side=new Path2D();side.rect(boundary,0,v.w-boundary,v.h);ctx.save();ctx.clip(side);ctx.fillStyle=right;ctx.fill();ctx.restore()
    }else{ctx.fillStyle=first?left:right;ctx.fill()}
   }
   ctx.globalAlpha=1;ctx.stroke()
  }
 }
 function paintPoints(ctx,p,v){
  const d=p.data,s=style(d),extra=(v.ex*.52+v.relief*18)*v.st*v.sc;
  const [a,b,c,e]=crop(v,extra+3),bounds=(x,n)=>clamp(Math.floor(x/32),0,n-1),use=genes.length>0;
  const nmax=drag?28000:v.ex?65000:120000,portion=clamp((b-a)*(e-c)/(width*height),.0001,1);
  const stride=use||$('clip').checked&&$('plane').checked||solo!==null?1:Math.max(1,Math.ceil(d.n*portion/nmax)),ids=[],sw=clamp(.65+v.sc*.044,.74,2.1);
  const cut=planeData();
  let cnt=0;
  function point(i){
   if(!s.keep(i))return;
   const x=d.x[i],y=d.y[i],z=(d.code[i]&63)-32;
   if(cut.isolate&&Math.abs(cut.distance(x,y,z))>cut.half+1e-8)return;
   const Z=v.relief*(z-4.5)+v.ex*s.shift(s.layer(i));
   const u=v.w/2+v.sc*(v.cs*(x-cam.x)-v.sn*(y-cam.y));if(u<0||u>v.w)return;
   const w=v.h/2-v.sc*(v.ct*(v.sn*(x-cam.x)+v.cs*(y-cam.y))+v.st*Z);if(w<0||w>v.h)return;
   ids.push(i);cnt++
  }
  if(use){for(const i of d.gIndex)point(i)}
  else {const tw=d.tw||32,th=d.th||22;
   for(let j=bounds(c,th);j<=bounds(e,th);j++)for(let i=bounds(a,tw);i<=bounds(b,tw);i++){
   const t=i+tw*j;for(let k=d.tiles[t];k<d.tiles[t+1];k+=stride)point(d.order[k])
  }}
  const r=use?clamp(v.sc*.07+1.6,1.85,3.8):sw;
  let cols=s.cGene;
  if(s.tc==='gene'){
   const rank=ranking(d,null,ids);cols=geneColors(d,rank);s.cGene.splice(0,s.cGene.length,...cols);
   if(p===panes[focus])geneLegend($('txKey'),d,rank)
  }
  if(p.spr===undefined)p.spr=spriteRenderer(p.rna);
  if(p.spr){
   p.spr.upload(d,ids,s,cols,false);p.spr.draw(v,cam,s.tc,null,hl,mask,s.tc==='fam'?clamp(2+v.sc*.17,2,9):r*2);
   if(!mix)ctx.drawImage(p.rna,0,0,v.w,v.h)
  }else pointFallback(ctx,p,v,ids,r);
  return [cnt,stride]
 }
 function render(p){
  if(!p.data||p.el.hidden)return;
  const v=p.v=basis(p),ctx=p.glass.getContext('2d'),d=p.data;
  if(!v.w||!v.h)return;
  const dpi=Math.min(devicePixelRatio,2);
  if(p.glass.width!==Math.round(v.w*dpi)||p.glass.height!==Math.round(v.h*dpi)){
   for(const a of [p.model,p.glass,p.rna]){a.width=Math.round(v.w*dpi);a.height=Math.round(v.h*dpi)}
  }
  ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,v.w,v.h);
  p.grip(!forecasts.on()&&splitOn&&availableSplit()&&!mix,fraction);
  if(!F&&p===panes[focus])syncScale(p,v);
  const points=!!F||hasPoints(v);
  p.rna.hidden=!points||!mix;
  p.model.hidden=!$('showC').checked||mix===0;
  if(!mix||!$('showC').checked||p.gl===null)showDensity(ctx,p,v);
  if($('showC').checked){
   if(mix&&typeof paint3D==='function')paint3D(ctx,p,v,points);else paint2D(ctx,p,v,points)
  }
  if(!F?.hood&&$('showC').checked&&(F?$('fNucleus').checked:$('nuclei').checked))drawNuclei(ctx,p,v,points);
  ctx.save();
  if(!F){
   ctx.globalAlpha=pointOpacity(v);
   p.rna.style.opacity=String(ctx.globalAlpha)
  }
  let stat=F?focusPoints(ctx,p,v):points?paintPoints(ctx,p,v):[0,0];
  ctx.restore();
  if(v.ex&&v.st>.01)drawLayers(ctx,p,v);
  if($('plane').checked)drawPlane(ctx,p,v);
  if(!F&&forecasts.zonal())forecasts.paintZones(ctx,p.key,v.w,v.h,v.sc,v.project);
  else if(!F&&forecasts.on())forecasts.paint(ctx,p.key,v.w,v.h,v.sc,(id,edge)=>{
   const j=d.ids[id];if(!(j>=0)||!showCell(d,j)||!cellCut(d,j))return null;
   const top=zCell(d,j,v)[1], [x,y]=v.project(d.c.x[j],d.c.y[j],top),pad=v.sc*60;
   if(!edge&&(x< -pad||y< -pad||x>v.w+pad||y>v.h+pad))return null;
   const shape=contour(d,j,v,top);return shape.length>=3?[x,y,shape]:null
  });
  if(p===panes[focus]){
   if(F?.hood)paintHood(ctx,p,v);else if(F)focusOverlay(p,v);else paintOverlay(ctx,p,v);
   if(!drag){
    $('pitch').value=cam.three?v.tilt:cam.tilt;
    $('heading').value=(cam.yaw%360+540)%360-180;
    $('v_pitch').textContent=txt(num('pitch'))+'°';$('v_heading').textContent=txt(num('heading'))+'°'
   }
   if(!F||F.phase!=='ready'||!F.spin)$('zoomRead').textContent='×'+N(cam.zoom,2)+' · '+N(v.sc,2)+' px/µm · '+Math.round(v.tilt)+'°';
   if(!F)$('lod').textContent=!$('showT').checked?L('Transcrits masqués.','Transcripts hidden.'):points?N(stat[0])+L(' points visibles',' visible points')+(stat[1]>1?L(' · échantillonnage 1 sur ',' · sampling 1 in ')+stat[1]:''):L('Zoomer pour voir les ARN ou sélectionner un gène.','Zoom in for RNA or select a gene.')
  }
  const length=[.2,.5,1,2,5,10,20,50,100,200,500].filter(n=>n*v.sc<=Math.min(v.w*.23,126)).at(-1)||.1;
  ctx.fillStyle='rgba(12,21,34,.88)';ctx.fillRect(8,v.h-45,Math.max(80,length*v.sc+20),38);
  ctx.fillStyle='#eef4ff';ctx.font='12px system-ui';ctx.fillText(txt(length)+' µm',17,v.h-25);ctx.fillRect(17,v.h-18,length*v.sc,2);
 }
 function mini(){
  const p=panes[focus];if(!p?.thumb?.naturalWidth||!p.v)return;
  const el=$('minimap'),c=el.getContext('2d'),v=p.v;
  c.clearRect(0,0,600,250);c.drawImage(p.thumb,112.5,0,375,250);
  if(p.data&&forecasts.on()){
   const d=p.data,sc=375/width;
   if(forecasts.zonal())forecasts.paintZones(c,p.key,600,250,sc,(x,y)=>[112.5+x*sc,250-y*sc],true);
   else forecasts.map(c,p.key,id=>{
    const j=d.ids[id],poly=[];if(!(j>=0))return null;
    for(let i=d.off[j];i<d.off[j+1];i++)poly.push([112.5+sc*d.xy[2*i],250-sc*d.xy[2*i+1]]);
    return [112.5+d.c.x[j]*sc,250-sc*d.c.y[j],poly]
   })
  }
  c.strokeStyle='#f9fbfe';c.lineWidth=3;
  trace(c,[[0,0],[v.w,0],[v.w,v.h],[0,v.h]].map(a=>{const [x,y]=v.invert(...a);return [112.5+x*375/width,250-y*250/height]}));c.stroke();
 }
 function coords(e,el){const box=el.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]}
 $('minimap').onclick=e=>{
  const [x,y]=coords(e,$('minimap'));
  cam.x=clamp((600*x/$('minimap').clientWidth-112.5)/375,0,1)*width;cam.y=(1-y/$('minimap').clientHeight)*height;request();persist()
 };
 function pick(p,x,y,all=false){
  const d=p.data,v=p.v;if(!v)return -1;
  let best=-1,dist=Infinity;
  for(let j=0;j<d.m;j++){
   if((!all&&!F&&forecasts.on()&&!forecasts.hit(p.key,d.c.id[j]))||!showCell(d,j)||!cellCut(d,j))continue;
   const [bot,top]=zCell(d,j,v),[x1,y1]=v.project(d.c.x[j],d.c.y[j],top);
   const ul=38*v.sc+4;
   if(Math.abs(x-x1)>ul||y<y1-ul||y>y1+ul+(top-bot)*v.st*v.sc)continue;
   const poly=contour(d,j,v,top);let hit=inside(x,y,poly);
   if(!hit&&v.st>0&&(all||F||!forecasts.on())){const off=(top-bot)*v.st*v.sc;
    for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if(inside(x,y,[a,b,[b[0],b[1]+off],[a[0],a[1]+off]])){hit=true;break}}
   }
   const delta=Math.hypot(x1-x,y1-y),score=hit?-1e4+delta:delta;
   if((hit||(poly.length<3&&delta<=4))&&score<dist){best=j;dist=score}
  }
  return best
 }
 function focusPane(p){
  const i=panes.indexOf(p);if(i===focus)return;
  focus=i;hl=-1;picked=null;region=null;mark=[];keys();layers();inspect();if(tab==='section')sections();request()
 }
 function paintOverlay(ctx,p,v){
  const d=p.data;
  if(!forecasts.on()&&picked!=null&&picked<d.m){
   const j=picked,zt=zCell(d,j,v)[1],poly=contour(d,j,v,zt);
   if(poly.length){trace(ctx,poly);ctx.strokeStyle='#f9fbff';ctx.lineWidth=2;ctx.stroke()}
   if(d.desc?.j===j){ctx.strokeStyle='#ffcf70';ctx.lineWidth=1.3;for(const i of d.desc.near){const [x,y]=v.project(d.c.x[i],d.c.y[i],zCell(d,i,v)[1]);ctx.beginPath();ctx.arc(x,y,3,0,2*pi);ctx.stroke()}}
   ctx.setLineDash([4,3]);ctx.lineWidth=1.3;ctx.strokeStyle='#ffcf70';const circ=[];
   for(let a=0;a<2*pi;a+=.1)circ.push(v.project(d.c.x[j]+num('radius')*Math.cos(a),d.c.y[j]+num('radius')*Math.sin(a),zt));
   trace(ctx,circ);ctx.stroke();ctx.setLineDash([])
  }
  if(mark.length){ctx.strokeStyle='#ffdc86';ctx.fillStyle='#f3cd6530';ctx.lineWidth=2;trace(ctx,mark.map(a=>v.project(...a)),tool==='lasso');ctx.stroke();if(tool==='lasso')ctx.fill();
   if(tool==='measure'&&mark.length===2){
    const dist=Math.hypot(mark[0][0]-mark[1][0],mark[0][1]-mark[1][1]);
    const [x,y]=v.project(...mark[1]);const l=clamp(x,5,v.w-124),t=clamp(y,32,v.h-5);
    ctx.fillStyle='#112037';ctx.fillRect(l,t-26,118,26);ctx.fillStyle='#ffdc86';ctx.font='bold 14px system-ui';ctx.fillText('XY · '+N(dist,2)+' µm',l+6,t-8)
   }
  }
 }


 function zoom(factor,p=panes[focus],xy){
  stopCamera();
  if(!p?.v||F&&F.phase!=='ready')return;
  const v=basis(p),a=xy||[v.w/2+v.ox,v.h/2],before=v.invert(...a);
  cam.zoom=clamp(cam.zoom*factor,.4,F?650:100);const after=basis(p).invert(...a);
  cam.x+=before[0]-after[0];cam.y+=before[1]-after[1];request();persist()
 }
 function animate(){
  cancelAnimationFrame(geoFrame);const a=mix,b=explosion,t=performance.now(),dest=+cam.three,val=num('spread');
  const stepFrame=now=>{const f=1-(1-(motionOK()?clamp((now-t)/320,0,1):1))**4;mix=a+(dest-a)*f;explosion=b+(val-b)*f;request();if(f<1)geoFrame=requestAnimationFrame(stepFrame)};
  stepFrame(t);updateLabels();persist()
 }
 function dimension(three){
  cam.three=three;if(three&&(tool==='measure'||tool==='lasso'))use('browse');
  animate()
 }
 function separate(amount){
  if($('group').value==='gene'&&!genes.length&&amount>0){showTab('layers');toast(L('Choisir un gène.','Select a gene.'));return}
  $('spread').value=amount;
  if(!amount&&explosion&&cam.tilt>75){cam.tilt=45}if(amount){
   $('showT').checked=true;
   if(!explosion||cam.auto||cam.tilt<15){
    cam.tilt=({z:88,comp:84,type:84,gene:80})[$('group').value];cam.auto=false;$('autoTilt').checked=false;
    $('txMode').value=$('group').value;keys()
   }
   dimension(true)
  }
  animate();invalidate()
 }
 function use(t){
  tool=t;mark=[];region=null;if(t!=='browse'){dimension(false);picked=null}inspect();updateLabels();request()
 }
 function events(p){
  const el=p.glass;
  el.oncontextmenu=e=>e.preventDefault();
  el.onwheel=e=>{e.preventDefault();if(F&&F.phase!=='ready')return;zoom(Math.exp(clamp(-e.deltaY*.0025,-.4,.4)),p,coords(e,el))};
  const fingers=new Map();
  el.onpointerdown=e=>{
  stopCamera();
   if(!window.viewerReady||!p.data||!p.v||F&&F.phase!=='ready')return;
   focusPane(p);el.setPointerCapture(e.pointerId);const pos=coords(e,el);fingers.set(e.pointerId,pos);
   const kind=e.shiftKey||e.button===2||F?.hood?.flat?'pan':tool!=='browse'?tool:cam.three?'rotate':'pan';
   drag={p,start:pos,pos,moved:false,kind};$('tip').hidden=true;
   if(kind==='lasso')mark=[p.v.invert(...pos)]
  };
  el.onpointermove=e=>{
   if(!p.data||!p.v)return;
   const a=coords(e,el);
   if(drag?.p===p){
    if(fingers.size>1){
     const dist=()=>{const [u,v]=[...fingers.values()];return Math.hypot(u[0]-v[0],u[1]-v[1])};
     const orig=dist();fingers.set(e.pointerId,a);if(orig)zoom(dist()/orig,p,a);drag.moved=true;drag.pos=a;return
    }
    fingers.set(e.pointerId,a);
    const dx=a[0]-drag.pos[0],dy=a[1]-drag.pos[1],v=p.v;
    drag.moved||=Math.hypot(a[0]-drag.start[0],a[1]-drag.start[1])>=(cam.three?5:4);if(!drag.moved)return;
    if(drag.kind==='rotate'){
     cam.yaw=(cam.yaw+dx*.42)%360;cam.tilt=clamp((cam.auto?v.tilt:cam.tilt)+dy*.38,0,89.5);cam.auto=false;$('autoTilt').checked=false
    }else if(drag.kind==='pan'){
     const u=v.invert(...drag.pos),w=v.invert(...a);cam.x+=u[0]-w[0];cam.y+=u[1]-w[1]
    }else if(drag.kind==='lasso')mark.push(v.invert(...a));
    else if(drag.kind==='measure'&&drag.moved)mark=[v.invert(...drag.start),v.invert(...a)];
    drag.pos=a;request();persist();return
   }
   if(e.pointerType==='touch'||tool!=='browse'||drag)return;
   if(F?.hood){hoodHover(p,a,e);return}
   if(F){hoverPoint(p,a,e);return}
   if(forecasts.zonal()){$('tip').hidden=true;forecasts.zoneHover(p.key,...p.v.invert(...a));return}
   if(!p.data)return;const j=pick(p,...a);$('tip').hidden=j<0;
   if(forecasts.on()){
    forecasts.previewChange(p.key,j<0?null:p.data.c.id[j]);
    if(forecasts.currentPair(p.key)){
     forecasts.hoverPeer(j<0?null:p.data.c.id[j]);$('tip').hidden=true;return
    }
    if(j<0)return;
    const id=p.data.c.id[j],item=forecasts.hit(p.key,id),tip=$('tip');
    tip.textContent=p.key+' · #'+id+' · '+forecasts.summary(item);
    tip.style.left=clamp(e.clientX+16,3,innerWidth-tip.offsetWidth-5)+'px';
    tip.style.top=clamp(e.clientY+18,3,innerHeight-tip.offsetHeight-5)+'px';return
   }
   if(j>=0){
    const c=p.data.c;$('tip').textContent=p.key+' · #'+c.id[j]+L(' · Profil estimé · ',' · Estimated profile · ')+names[c[$('rule').value][j]]+' · '+N(c.n[j])+' '+rna.toLowerCase()+L(' · Clic : isoler cette cellule',' · Click to isolate this cell');
    if($('nuclei').checked&&p.data.nuclei[j]&&zoneHit(p,j,a))$('tip').textContent+=' · '+zoneName+' · '+zoneTip(p.data.nuclearN[j]);
    $('tip').style.left=clamp(e.clientX+16,3,innerWidth-242)+'px';$('tip').style.top=clamp(e.clientY+18,3,innerHeight-$('tip').offsetHeight-5)+'px'
   }
  };
  el.onpointerleave=()=>{$('tip').hidden=true;if(!F){forecasts.zoneHover(p.key);forecasts.previewChange(p.key,null);forecasts.hoverPeer(null)}if(F?.hood)hoodMark(-1)};
  el.onpointercancel=()=>{drag=null;fingers.clear();request()};
  el.onpointerup=e=>{
   fingers.delete(e.pointerId);if(!drag||drag.p!==p)return;
   const {kind,start}=drag,a=coords(e,el),moved=drag.moved||Math.hypot(a[0]-start[0],a[1]-start[1])>=(cam.three?5:4);drag=null;
   if(kind==='lasso'&&mark.length>=3){lasso();showTab('cell')}
   else if(kind==='measure'&&!moved){if(mark.length===2)mark=[];mark.push(p.v.invert(...a))}
   else if(!moved){
    if(F?.hood){const j=pick(p,...a);if(j>=0&&F.hood.position[j]<=1)pinNeighbor(j);else backToCell()}
    else if(F){if(!cellHit(p,a)&&nearestPoint(p,a)<0)leaveCell()}
    else if(forecasts.cellClick()){
     const j=pick(p,...a,!forecasts.only());if(j>=0)isolate(p,j)
    }
    else if(forecasts.zonal())forecasts.zoneClick(p.key,...p.v.invert(...a));
    else {const j=pick(p,...a);if(forecasts.on()){if(j>=0)forecasts.select(p.data.c.id[j])}else if(j>=0)isolate(p,j);else {picked=null;region=null;showTab('cell')}}
   }
   request();persist()
  }
 }
 on('plus',()=>zoom(1.5));on('minus',()=>zoom(1/1.5));on('fit',()=>{stopCamera();Object.assign(cam,{zoom:1,x:width/2,y:height/2,yaw:0,tilt:0,auto:true});$('autoTilt').checked=true;separate(0);mark=[];request()});
 on('d2',()=>dimension(false));on('d3',()=>dimension(true));
 for(const t of ['measure','lasso'])on(t,()=>use(t===tool?'browse':t));
 on('explode',()=>{showTab('layers');separate(num('spread')?0:72)});
 on('expand',()=>separate(75));on('collapse',()=>separate(0));
 on('slice',()=>{showTab('section');$('plane').checked=!$('plane').checked;if(!$('plane').checked)$('clip').checked=false;invalidate()});
 on('showAll',()=>{solo=null;filterSet.clear();layers();invalidate()});
 for(const id of ['nuclei','density','rule','txMode','cellMode','group','clip','plane','orient','showC','showT','autoTilt','motion','relief','pitch','heading','az','el','cx','cy','cz','spread','radius','thick']){
  $(id).oninput=()=>{
   if(id==='cellMode')splitOn=false;
   if(id==='txMode'||id==='group'||id==='rule'){mask=0;hl=-1}
   if(id==='group'){if(num('spread'))cam.tilt=({z:88,comp:84,type:84,gene:80})[$('group').value];filterSet.clear();solo=null;$('txMode').value=$('group').value;layers();keys();if($('group').value==='gene'&&!genes.length)separate(0)}
   if(id==='density')for(const p of panes)if(p.thumb)p.thumb.src='mini/'+p.key+($('density').checked?'.map':'')+'.png';
   if(id==='spread'){separate(num(id));return}
   if(id==='autoTilt'){cam.auto=$('autoTilt').checked;if(!cam.auto)cam.tilt=panes[focus]?.v?.tilt||0}
   if(id==='pitch'||id==='heading'){
    if(id==='pitch'){cam.auto=false;$('autoTilt').checked=false;cam.tilt=num(id)}else cam.yaw=num(id);
    if(!cam.three)dimension(true)
   }
   if(id==='orient'&&mix===0&&$('orient').value!=='XY'){cam.tilt=42;cam.yaw=21;cam.auto=false;$('autoTilt').checked=false;dimension(true)}
   if(id==='orient'||id==='thick'||['cx','cy','cz','el','az'].includes(id)||id==='clip'&&$('clip').checked)$('plane').checked=true;
   if(id==='plane'&&!$('plane').checked)$('clip').checked=false;
   if(['rule','txMode','cellMode'].includes(id)){keys();layers()}
   if(id==='rule'&&region)lasso();if(id==='radius'||id==='rule')inspect();
   invalidate()
  }
 }
 window.addEventListener('keydown',e=>{
  if(F&&e.key==='Escape'){e.preventDefault();if(F.hood)backToCell();else leaveCell();return}
  if(F?.hood&&['INPUT','SELECT'].includes(e.target.tagName))return;
  if(F){if(['ArrowRight','ArrowLeft'].includes(e.key)&&e.target.tagName!=='SELECT'){e.preventDefault();F.touched=true;F.spin=false;if(F.phase==='ready'){cam.yaw+=e.key==='ArrowRight'?6:-6;request()}}else if(['+','=','-'].includes(e.key)&&F.phase==='ready'){F.spin=false;zoom(e.key==='-'?1/1.4:1.4)}return}
  if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
  const k=e.key.toLowerCase();
  if(e.shiftKey&&k.startsWith('arrow')){cam.x+=(k==='arrowright'?1:k==='arrowleft'?-1:0)*45/cam.zoom;cam.y+=(k==='arrowup'?1:k==='arrowdown'?-1:0)*45/cam.zoom;request();persist()}
  else if(k==='arrowleft'||k==='arrowright')go(k==='arrowright'?1:-1);
  else if(k==='2'||k==='3')$('d'+k).click();else if(k==='+'||k==='=')zoom(1.4);else if(k==='-')zoom(1/1.4);
  else if(k==='e')$('explode').click();else if(k==='c')$('slice').click();else if(k==='escape'){if(!forecasts.backFromPairs())use('browse')}
  else if(k==='enter'&&e.target.classList.contains('glass')&&current()&&picked!=null)isolate(panes[focus],picked);
  else if(k==='i'&&current()){const d=current();let b=Infinity;d.c.x.forEach((x,i)=>{const u=(x-cam.x)**2+(d.c.y[i]-cam.y)**2;if(u<b){b=u;picked=i}});showTab('cell');request()}
  else return;
  e.preventDefault()
 });
 function planeData(){
  const o=$('orient').value,az=num('az')*rad,el=num('el')*rad;
  const n=o==='XY'?[0,0,1]:o==='XZ'?[0,1,0]:o==='YZ'?[1,0,0]:[Math.sin(el)*Math.cos(az),Math.sin(el)*Math.sin(az),Math.cos(el)];
  const x=num('cx'),y=num('cy'),z=num('cz');
  return {x,y,z,o,n,half:num('thick')/2,isolate:$('plane').checked&&$('clip').checked,distance:(a,b,c)=>(a-x)*n[0]+(b-y)*n[1]+(c-z)*step*n[2]}
 }
 function cellCut(d,j){
  if(!$('plane').checked||!$('clip').checked)return true;
  const t=planeData(),c=d.c;if(!c.n[j])return false;
  const a=t.distance(c.x[j],c.y[j],c.z0[j]),b=t.distance(c.x[j],c.y[j],c.z1[j]);
  const m=(Math.abs(t.n[0])*c.Width[j]+Math.abs(t.n[1])*c.Height[j])*.09;
  return Math.min(a,b)<=t.half+m&&Math.max(a,b)>=-t.half-m
 }
 function inspect(){
  const d=current();if(!d)return;
  $('near').innerHTML='';$('selection').innerHTML=region||'';
  if(picked==null){$('radius').closest('label').hidden=true;$('inspect').innerHTML='<p>'+L('Cliquer pour isoler une cellule. I inspecte la plus proche du centre et Entrée ouvre sa fiche 3D.','Click to isolate a cell. I inspects the nearest cell to the center and Enter opens its 3D card.')+'</p>';return}
  $('radius').closest('label').hidden=false;const j=picked,c=d.c;
  $('inspect').innerHTML=`<b>${d.key} · #${c.id[j]}</b><p>${L('Profil estimé','Estimated profile')} · ${names[c[$('rule').value][j]]} · ${N(c.n[j])} ${rna.toLowerCase()}</p>`;
  if(typeof details==='function')details(d,j)
 }
 
 // WebGL2 adaptation of the prototype's cell mesh, with an orthographic shared camera.
 function mesh(p){
  const gl=p.model.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true});
  if(!gl)return null;
  const floor=floorGL(gl,p);
  const program=gl.createProgram();
  function shader(kind,src){const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);gl.deleteShader(s)}
  shader(gl.VERTEX_SHADER,`#version 300 es
   precision highp float;
   layout(location=0) in vec4 a;
   layout(location=1) in float cid;
   uniform float focus,fade,nucleus;
   flat out float selected,nearby; uniform float localMix;
   uniform highp sampler2D styles;
   uniform vec4 axes, screen, camera;
   uniform vec4 slice;
   uniform float edge;
   out vec3 world; out float dst; flat out vec3 col;
   void main(){
    selected=abs(cid-focus)<.5?1.:0.;
    int j=int(a.w);
    vec4 meta=texelFetch(styles,ivec2(j%256,j/256),0);
    col=meta.rgb;dst=dot(slice,vec4(a.xy,a.z*.8,1.));
    nearby=meta.w;
    float z=(a.z-4.5)*camera.z+(localMix<0.?meta.w:0.);
    world=vec3(a.xy,z);
    vec2 d=a.xy-camera.xy;
    float x=dot(d,vec2(axes.x,-axes.y)),y=dot(d,axes.yx);
    gl_Position=vec4(screen.x*x+screen.z,screen.y*(y*axes.z+z*axes.w)+screen.w,(y*axes.w-z*axes.z)/8000.-edge*.00008,1.);
    if(meta.x<0.)gl_Position=vec4(3.,3.,3.,1.);
   }`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;
   in vec3 world;in float dst;flat in vec3 col;
   uniform float edge,alpha,thick,fade,nucleus; flat in float selected,nearby; uniform float localMix;uniform vec3 profile;uniform float showRNA;
   out vec4 color;
   void main(){
    if(abs(dst)>thick)discard;
    if(nucleus>.5){color=vec4(vec3(92.,124.,250.)/255.,1.)*(nucleus>1.5?(nucleus>2.5?.08:.14)*(1.-fade):.12*fade*(1.-max(0.,localMix)));return;}
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float light=.48+.58*abs(dot(n,normalize(vec3(-.4,.33,.89))));
    color=edge>.5?vec4(mix(col,vec3(.84,.9,1.),.61),alpha):vec4(col*light,alpha);
    color.a=selected>.5?mix(alpha,edge>.5?.77:.32,fade):alpha*(1.-fade);
    if(localMix>=0.){
     bool anchor=selected>.5,member=nearby<=1.;
     float wave=anchor?localMix:smoothstep(.04,.44,localMix-.46*min(1.,nearby));
     vec3 tone=anchor?mix(profile,col,localMix):col;
     vec3 paint=member?tone:mix(vec3(.32,.39,.49),tone,.25);
     if(edge>.5){
      color=vec4(anchor?mix(col,vec3(1.,.84,.44),localMix):mix(paint,vec3(.8,.87,1.),.43),
        anchor?.82:wave*(member?.77:.17));
     }else{
      float opacity=anchor?mix(.32,1.-.49*showRNA,localMix):wave*(member?.96-.5*showRNA:.17);
      color=vec4(paint*mix(light,1.,.20),opacity);
     }
    }
    color.rgb*=color.a;
   }`);
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const u=name=>gl.getUniformLocation(program,name),d=p.data,n=d.xy.length/2,verts=new Float32Array(n*8),faces=[],edges=[];
  const storage=new Float32Array(256*Math.ceil(d.m/256)*4),texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  const vertexId=new Float32Array(2*n),fr=[],er=[];
  const X=j=>d.xy[2*j],Y=j=>d.xy[2*j+1],orient=(a,b,c)=>(X(b)-X(a))*(Y(c)-Y(a))-(Y(b)-Y(a))*(X(c)-X(a));
  for(let j=0;j<d.m;j++){
   fr.push(faces.length);er.push(edges.length);
   const first=d.off[j],end=d.off[j+1],pts=[];vertexId.fill(d.c.id[j],first*2,end*2);let area=0;
   for(let i=first;i<end;i++){
    const x=X(i),y=Y(i),b=i+1===end?first:i+1;
    verts.set([x,y,d.c.n[j]?d.c.z0[j]:4.5,j,x,y,d.c.n[j]?d.c.z1[j]:4.5,j],i*8);
    if(x===X(b)&&y===Y(b))continue;
    pts.push(i);area+=x*Y(b)-y*X(b);
    edges.push(2*i+1,2*b+1);
    if(end-first>=3&&d.c.n[j]&&d.c.z1[j]!==d.c.z0[j])faces.push(i*2,b*2,i*2+1,b*2,b*2+1,i*2+1)
   }
   if(!d.c.n[j]||pts.length<3)continue;
   if(area<0)pts.reverse();
   while(pts.length>2){
    let clipped=false;
    for(let i=0;i<pts.length;i++){
     const a=pts[(i+pts.length-1)%pts.length],b=pts[i],c=pts[(i+1)%pts.length],o=orient(a,b,c);
     if(o<0)continue;
     if(o>0&&pts.some(t=>t!==a&&t!==b&&t!==c&&orient(a,b,t)>=0&&orient(b,c,t)>=0&&orient(c,a,t)>=0))continue;
     if(o>0)faces.push(2*a+1,2*b+1,2*c+1,2*c,2*b,2*a);
     pts.splice(i,1);clipped=true;break
    }
    if(!clipped)break
   }
  }
  const buffers=[];
  function buffer(kind,data){const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(kind,b);gl.bufferData(kind,data,gl.STATIC_DRAW);return b}
  fr.push(faces.length);er.push(edges.length);
  buffer(gl.ARRAY_BUFFER,vertexId);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,1,gl.FLOAT,false,0,0);
  buffer(gl.ARRAY_BUFFER,verts);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  const fill=buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(faces)),line=buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(edges)),fc=faces.length,lc=edges.length;
  faces.length=0;edges.length=0;
  let lastStyle,lastEx,lastZ;
  const fieldNucVAO=gl.createVertexArray();gl.bindVertexArray(fieldNucVAO);
  const nuclearVertices=prisms(d);
  buffer(gl.ARRAY_BUFFER,nuclearVertices);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  const nucVAO=gl.createVertexArray();gl.bindVertexArray(nucVAO);
  const nucBuffer=buffer(gl.ARRAY_BUFFER,new Float32Array(0));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  return {prepare(f){gl.bindBuffer(gl.ARRAY_BUFFER,nucBuffer);gl.bufferData(gl.ARRAY_BUFFER,f.prism,gl.STATIC_DRAW)},
  destroy(){gl.deleteVertexArray(fieldNucVAO);gl.deleteVertexArray(nucVAO);for(const b of buffers)gl.deleteBuffer(b);gl.deleteTexture(texture);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()},
  draw(v,wire){
   const s=style(d),pl=planeData(),fade=F?.fade||0,hood=F?.hood;
   if(lastStyle!==s||lastEx!==v.ex||v.ex&&lastZ!==v.relief){
   lastStyle=s;lastEx=v.ex;lastZ=v.relief;
   for(let j=0;j<d.m;j++){
    const c=parseInt(s.color[j].slice(1),16),i=4*j;
    storage[i]=showCell(d,j)?(c>>16)/255:-1;storage[i+1]=((c>>8)&255)/255;storage[i+2]=(c&255)/255;
    storage[i+3]=hood?hood.position[j]:s.g==='type'?v.ex*s.shift(s.values[j]):v.ex?-.53*v.ex-v.relief*(s.high-s.low)/2:0
   }
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,256,storage.length/1024,0,gl.RGBA,gl.FLOAT,storage);}
   gl.viewport(0,0,p.model.width,p.model.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);floor(v,fade);gl.useProgram(program);
   gl.uniform1f(u('localMix'),hood?.t??-1);gl.uniform1f(u('showRNA'),hood?.rna?1:0);
   if(hood){const clr=parseInt(palette[F.type].slice(1),16);gl.uniform3f(u('profile'),(clr>>16)/255,((clr>>8)&255)/255,(clr&255)/255)}
   gl.uniform1f(u('focus'),F?.id??-1);gl.uniform1f(u('fade'),fade);gl.uniform1f(u('nucleus'),0);
   gl.uniform4f(u('axes'),v.cs,v.sn,v.ct,v.st);gl.uniform4f(u('screen'),2*v.sc/v.w,2*v.sc/v.h,2*v.ox/v.w,-2*v.oy/v.h);
   gl.uniform4f(u('camera'),cam.x,cam.y,v.relief,0);
   gl.uniform4f(u('slice'),...pl.n,-pl.x*pl.n[0]-pl.y*pl.n[1]-pl.z*step*pl.n[2]);
   gl.uniform1f(u('thick'),pl.isolate?pl.half:1e6);
   gl.uniform1f(u('edge'),0);gl.uniform1f(u('alpha'),F?.21:.99-pointOpacity(v)*(v.ex?.9:.78));
   if(fade>0&&(!hood||hood.t<1)&&F.prism.length&&$('fNucleus').checked){
    gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.uniform1f(u('nucleus'),1);
    gl.bindVertexArray(nucVAO);gl.drawArrays(gl.TRIANGLES,0,F.prism.length/4);gl.bindVertexArray(null);
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.uniform1f(u('nucleus'),0)
   }
   const range=(mode,b,offsets,total)=>{
    const j=!hood&&fade>=1?F.j:-1;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);
    gl.drawElements(mode,j<0?total:offsets[j+1]-offsets[j],gl.UNSIGNED_INT,j<0?0:4*offsets[j])
   };
   if(fade>0){
    gl.colorMask(false,false,false,false);range(gl.TRIANGLES,fill,fr,fc);gl.colorMask(true,true,true,true);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
   }
   range(gl.TRIANGLES,fill,fr,fc);
   gl.uniform1f(u('edge'),1);gl.uniform1f(u('alpha'),v.ex&&s.g!=='type'?.26:F?.69:clamp(v.sc*.27,.10,.52)+.17*pointOpacity(v));
   range(gl.LINES,line,er,lc);gl.disable(gl.BLEND);gl.depthMask(true);
   if(fade<1&&$('nuclei').checked&&v.sc>1.1&&nuclearVertices.length){
    gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.uniform1f(u('edge'),0);gl.uniform1f(u('nucleus'),wire?3:2);
    gl.enable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(fieldNucVAO);gl.drawArrays(gl.TRIANGLES,0,nuclearVertices.length/4);gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST)
   }
  }}
 }
 function paint3D(ctx,p,v,wire){
  if(p.gl===undefined)p.gl=mesh(p);
  if(p.gl)p.gl.draw(v,wire);
  else{
   // Canvas fallback when WebGL2 is disabled.
   const d=p.data,s=style(d),a=d.c.id.map((_,j)=>j).sort((a,b)=>v.sn*(d.c.x[b]-d.c.x[a])+v.cs*(d.c.y[b]-d.c.y[a]));
   for(const j of a){
    if(!showCell(d,j)||!cellCut(d,j))continue;
    const opacity=!F||F.j===j?1:F.hood?F.hood.t*(F.hood.position[j]<=1?1:.13):1-F.fade;if(!opacity)continue;
    const [zb,zt]=zCell(d,j,v),bottom=contour(d,j,v,zb),top=contour(d,j,v,zt);
    ctx.fillStyle=s.color[j];ctx.strokeStyle='#bdc9df';ctx.lineWidth=.6;
    if(d.c.n[j]&&top.length>2){
     ctx.globalAlpha=opacity*(wire?.055:.55);
     for(let i=0;i<top.length;i++){const b=(i+1)%top.length;trace(ctx,[bottom[i],bottom[b],top[b],top[i]]);ctx.fill()}
     ctx.globalAlpha=opacity*(F?.hood?.t>.5?.95:F?.j===j?.32:wire?.16:.98);trace(ctx,top);ctx.fill()
    }
    trace(ctx,top);ctx.globalAlpha=opacity*(v.ex?.19:.52);ctx.stroke()
   }
   ctx.globalAlpha=1
  }
  
 }
 function drawLayers(ctx,p,v){
  const d=p.data,s=style(d),map=s.g==='z'?d.zs.filter(z=>d.zcounts[z]):s.g==='comp'?comp.map((_,i)=>i):s.g==='type'?[0,1,2,3,4]:genes.map((_,i)=>i);
  ctx.lineWidth=.75;ctx.font='11px system-ui';let last=-999;
  for(const k of [...map].reverse()){
   if(!visible(k))continue;
   const z=v.ex*s.shift(k)+(s.g==='z'?(k-4.5)*v.relief:0),poly=[[0,0],[width,0],[width,height],[0,height]].map(([x,y])=>v.project(x,y,z));
   ctx.strokeStyle='#a5bedd68';trace(ctx,poly);ctx.stroke();
   const pos=v.project(cam.x,cam.y,z)[1];
   if(pos<13||pos>v.h-30||pos-last<16)continue;
   const t=s.g==='z'?'z '+k:s.g==='gene'?genes[k]:s.g==='type'?compNames()[k]:comp[k];last=pos;
   ctx.fillStyle='#101926ec';ctx.fillRect(6,pos-11,ctx.measureText(t).width+14,16);ctx.fillStyle='#dfecff';ctx.fillText(t,12,pos+1)
  }
 }


 
 function drawPlane(ctx,p,v){
  const pl=planeData(),d=p.data,s=style(d);
  const corners=[];
  for(let k=0;k<8;k++)corners.push([k&1?width:0,k&2?height:0,k&4?s.high:s.low]);
  const vertices=[];
  for(let j=0;j<8;j++)for(const bit of [1,2,4]){
   if(j&bit)continue;
   const a=corners[j],b=corners[j|bit],da=pl.distance(...a),db=pl.distance(...b);
   if(da===0)vertices.push(a);if(db===0)vertices.push(b);
   if(da*db<0)vertices.push(a.map((x,i)=>x+(b[i]-x)*da/(da-db)))
  }
  const screen=vertices.map(([x,y,z])=>v.project(x,y,(z-4.5)*v.relief));
  if(!screen.length)return;
  const x=screen.reduce((a,b)=>a+b[0],0)/screen.length,y=screen.reduce((a,b)=>a+b[1],0)/screen.length;
  screen.sort((a,b)=>Math.atan2(a[1]-y,a[0]-x)-Math.atan2(b[1]-y,b[0]-x));
  trace(ctx,screen);ctx.fillStyle='#ffcb661b';ctx.fill();ctx.strokeStyle='#ffce79';ctx.lineWidth=1.6;ctx.stroke();
  const [u,w]=v.project(pl.x,pl.y,(pl.z-4.5)*v.relief);
  ctx.strokeStyle='#ffe9bb';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(u-10,w);ctx.lineTo(u+10,w);ctx.moveTo(u,w-10);ctx.lineTo(u,w+10);ctx.stroke()
 }
 function sections(){
  const p=panes[focus],d=p?.data;if(!d||tab!=='section')return;
  const s=style(d),pl=planeData(),zlo=s.low*step,zhi=s.high*step,center=[pl.x,pl.y,pl.z*step];
  const options={XY:[[1,0,0],[0,1,0],[0,0,1]],XZ:[[1,0,0],[0,0,1],[0,1,0]],YZ:[[0,1,0],[0,0,1],[1,0,0]]};
  const az=num('az')*rad,el=num('el')*rad;
  options.free=[[-Math.sin(az),Math.cos(az),0],[-Math.cos(el)*Math.cos(az),-Math.cos(el)*Math.sin(az),Math.sin(el)],pl.n];
  const dot=(v,r)=>v[0]*r[0]+v[1]*r[1]+v[2]*r[2],axes=[pl.o,'XY','XZ','YZ'];
  const domain=[[0,width],[0,height],[zlo,zhi]];
  const bounds=v=>[0,1].map(side=>domain.reduce((a,r,i)=>a+v[i]*r[v[i]<0?1-side:side],0));
  $('views').innerHTML=axes.map((o,i)=>`<div class="cross" id="cross${i}"><strong>${i?o:L('Section','Section')+' · '+(o==='free'?L('libre','free'):o)}</strong><canvas tabindex="0" aria-label="${slab} ${o}" width="${i?360:640}" height="${i?215:355}"></canvas><span></span></div>`).join('');
  const cuts=axes.map((o,i)=>{
   const [u,v,n]=options[o],x=bounds(u),y=bounds(v),el=$('cross'+i),can=el.querySelector('canvas'),ctx=can.getContext('2d');
   const w=can.width,h=can.height,sx=(w-8)/(x[1]-x[0]),sy=(h-8)/(y[1]-y[0]);
   const scale=o==='XY'?Math.min(sx,sy):sx,sv=o==='XY'?scale:sy;
   return {o,el,can,ctx,u,v,n,w,h,x0:w/2-scale*(x[0]+x[1])/2,y0:h/2+sv*(y[0]+y[1])/2,sx:scale,sy:sv,dot:dot(n,center),count:0,sample:new Int32Array(43000)}
  });
  const special=mask||!$('density').checked||genes.length||filterSet.size||solo!=null;
  const add=(c,i)=>{const a=c.count++;if(a<c.sample.length)c.sample[a]=i;else{const j=Math.floor((((Math.imul(i,2654435761)>>>0)/4294967296))*c.count);if(j<c.sample.length)c.sample[j]=i}};
  for(let j=0,N=genes.length?d.gIndex.length:d.n;j<N;j++){
   const i=genes.length?d.gIndex[j]:j;if(special&&!s.keep(i))continue;
   const x=d.x[i],y=d.y[i],z=((d.code[i]&63)-32)*step;
   if(Math.abs(x*pl.n[0]+y*pl.n[1]+z*pl.n[2]-cuts[0].dot)<=pl.half+1e-8)add(cuts[0],i);
   if(Math.abs(z-center[2])<=pl.half+1e-8)add(cuts[1],i);
   if(Math.abs(y-pl.y)<=pl.half+1e-8)add(cuts[2],i);
   if(Math.abs(x-pl.x)<=pl.half+1e-8)add(cuts[3],i)
  }
  for(const a of cuts){
   const {el,can,ctx,u,v,w,h,x0,sx,count,sample}=a;
   let {y0,sy}=a;
   if(a.o==='free'&&count){
    // Use the physical depth and slab thickness, not the height of the whole specimen.
    const si=Math.abs(Math.sin(num('el')*rad)),co=Math.abs(Math.cos(num('el')*rad));
    if(si>1e-4){
     const ext=(zhi-zlo+pl.half*2*co)/si;
     if((h-10)/ext>sy){
      sy=(h-10)/ext;
      y0=h/2+sy*(dot(v,center)+((zhi+zlo)/2-center[2])/si)
     }
    }
   }
   const xx=r=>x0+dot(u,r)*sx,yy=r=>y0-dot(v,r)*sy;
   const n=Math.min(count,sample.length),r=count<1500?3.5:2.1;
   for(let j=0;j<n;j++){
    const i=sample[j],pos=[d.x[i],d.y[i],((d.code[i]&63)-32)*step];
    ctx.fillStyle=s.pointColor(i);ctx.fillRect(xx(pos)-r/2,yy(pos)-r/2,r,r)
   }
   ctx.lineWidth=1.9;ctx.strokeStyle='#f9d99a';ctx.setLineDash([9,5]);ctx.beginPath();
   ctx.moveTo(xx(center),0);ctx.lineTo(xx(center),h);ctx.moveTo(0,yy(center));ctx.lineTo(w,yy(center));ctx.stroke();
   el.querySelector('span').textContent=N(count)+' '+L('ARN','RNA')+(count>n?' · '+L('échantillon','sample'):'');
   const shift=(x,y)=>{
    const dx=(x-xx(center))/sx,dy=(yy(center)-y)/sy;
    ['cx','cy','cz'].forEach((id,j)=>$(id).value=clamp(center[j]+dx*u[j]+dy*v[j],domain[j][0],domain[j][1])/(j===2?step:1));
    $('plane').checked=true;invalidate()
   };
   can.onclick=e=>{const [x,y]=coords(e,can);shift(x*w/can.clientWidth,y*h/can.clientHeight)};
   can.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();e.stopPropagation();shift(xx(center)+({'ArrowLeft':-6,'ArrowRight':6}[e.key]||0),yy(center)+({'ArrowUp':-6,'ArrowDown':6}[e.key]||0));setTimeout(()=>$('cross'+cuts.indexOf(a)).querySelector('canvas').focus({preventScroll:true}),240)}
  }
  $('sectionHint').textContent=d.key+' · '+L('Plans en coordonnées physiques avant écartement. Les axes sont ajustés à chaque vignette.','Physical sections before separation. Axes are fitted to each preview.')
 }


 
 function dl(pairs){return '<dl>'+pairs.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')+'</dl>'}
 function hist(pairs,gene=false){
  const max=Math.max(1,...pairs.map(r=>r[1]));
  return `<div class="${gene?'gHist':'hist'}">${pairs.map(([name,v,col])=>`<div class="col" title="${name} · ${N(v)}"><span>${v}</span><i style="height:${64*v/max}px;${col?'background:'+col:''}"></i>${gene?'<label>'+name+'</label>':'<b>'+name+'</b>'}</div>`).join('')}</div>`
 }
 function details(d,j){
  const id=d.c.id[j],c=d.c;
  if(!d.desc||d.desc.j!==j){
   const perGene=new Uint32Array(d.genes.length),perZ={},perComp=[0,0,0,0];
   for(let i=0;i<d.n;i++)if(d.id[i]===id){
    const z=(d.code[i]&63)-32;perZ[z]=(perZ[z]||0)+1;perComp[d.code[i]>>6]++;perGene[d.gene[i]]++
   }
   const best=d.genes.map((g,i)=>[g,perGene[i],genColor(g,i)]).filter(a=>a[1]).sort((a,b)=>b[1]-a[1]).slice(0,9);
   d.desc={j,best,perZ,perComp}
  }
  const {best,perZ,perComp}=d.desc,r=num('radius'),near=[];
  const dist=[];
  for(let i=0;i<d.m;i++)if(i!==j){
   const u=Math.hypot(c.x[i]-c.x[j],c.y[i]-c.y[j]);if(u<=r+1e-8){near.push(i);dist[i]=u}
  }
  near.sort((a,b)=>dist[a]-dist[b]);d.desc.near=near;
  const counts=names.map((n,k)=>[n,near.filter(i=>c[$('rule').value][i]===k).length]);
  $('near').innerHTML=`<h3>${N(near.length)} ${L('voisins','neighbors')} · ${rules[$('rule').value]}</h3>${dl(counts)}<p class="hint">${L('Distance entre centres en XY. Le centre sélectionné est exclu.','Center distance in XY. The selected cell is excluded.')+' '+relative}</p>`;
  $('inspect').innerHTML+=dl([
    ['X / Y',N(c.x[j],2)+' / '+N(c.y[j],2)+' µm'],[L('Surface','Area'),N(c.Area[j]*.18*.18,2)+' µm²'],[L('Rapport d’aspect','Aspect ratio'),N(c.AspectRatio[j],3)],['ACTA2',N(c.act[j])],['Laminar',d.rgb[j]||L('Non encodée','Not encoded')],
    ...Object.keys(rules).map(k=>[rules[k],names[c[k][j]]])
   ])+'<p class="hint">'+(d.off[j+1]-d.off[j]<3?L('Contour incomplet, aucune surface reconstruite. ','Incomplete outline, no surface reconstructed. '):'')+(c.n[j]?L('Relief estimé · centiles 5 et 95 des plans z des ARN · ','Estimated relief · RNA z planes at percentiles 5 and 95 · ')+N(c.z0[j],2)+' / '+N(c.z1[j],2):L('Aucun ARN détecté. Profondeur inconnue.','No RNA detected. Depth unknown.'))+'</p>'+
   '<h3>'+L('Intensité moyenne / maximale','Mean / maximum intensity')+'</h3>'+dl([['PanCK','ck'],['CD45','cd45'],['CD3','cd3'],['DAPI','dapi'],['MembraneStain','Mean.MembraneStain']].map(([n,k])=>[n,N(c[k][j],2)+' / '+N(c['Max.'+n][j],2)]))+
   '<h3>'+L('ARN par compartiment','RNA by compartment')+'</h3>'+dl(comp.map((name,i)=>[name,N(perComp[i])]))+
   '<h3>'+L('ARN par plan focal','RNA by focal plane')+'</h3>'+hist(d.zs.map(z=>[z,perZ[z]||0,zColor(z)]))+(best.length?'<h3>'+L('Principaux gènes','Top genes')+'</h3>'+hist(best,true):'');
  $('inspect').after($('radius').closest('label'),$('near'));
  $('inspect').insertAdjacentHTML('afterbegin',`<button type="button" id="inspectHood">${L('Cadrer le voisinage','Focus on neighbors')}</button>`);
  on('inspectHood',()=>{isolate(panes[focus],j);if(F)F.openHood=true});
  $('inspect').insertAdjacentHTML('afterbegin',`<button type="button" class="recenter" id="recenter">${L('Centrer','Center')}</button>`);
  on('recenter',()=>{cam.x=c.x[j];cam.y=c.y[j];cam.zoom=Math.max(7,cam.zoom);request();persist()})
 }
 function lasso(){
  const d=current(),c=d.c,group=$('rule').value;
  let n=0,tx=0,act=0,area=0,assigned=0;const types=[0,0,0,0];
  const a=Math.min(...mark.map(p=>p[0])),b=Math.max(...mark.map(p=>p[0])),h=Math.min(...mark.map(p=>p[1])),k=Math.max(...mark.map(p=>p[1]));
  for(let j=0;j<mark.length;j++){
   const [x,y]=mark[j],[x1,y1]=mark[(j+1)%mark.length];area+=x*y1-y*x1
  }
  for(let j=0;j<d.m;j++){
   const x=c.x[j],y=c.y[j];
   if(x<a||x>b||y<h||y>k||!inside(x,y,mark))continue;
   n++;types[c[group][j]]++;assigned+=c.n[j];act+=c.act[j]
  }
  // Integrate an even-odd polygon on each transcript's exact horizontal line.
  const scan=new Map();
  for(let i=0;i<d.n;i++){
   const x=d.x[i],y=d.y[i];if(x<a||x>b||y<h||y>k)continue;
   let xs=scan.get(y);
   if(!xs){
    xs=[];for(let j=0;j<mark.length;j++){const v=mark[j],w=mark[(j+1)%mark.length];if((v[1]>y)!==(w[1]>y))xs.push(v[0]+(w[0]-v[0])*(y-v[1])/(w[1]-v[1]))}
    if(scan.size<50000)scan.set(y,xs)
   }
   let hit=false;for(let j=0;j<xs.length;j++)if(x<xs[j])hit=!hit;if(hit)tx++
  }
  region=`<h3>${selected} · ${d.key}</h3>${dl([[L('Surface XY estimée du tracé','Estimated XY area of selection'),N(Math.abs(area)/2,1)+' µm²'],[L('Centres inclus','Centers inside'),N(n)],[L('ARN dans le tracé','RNA inside outline'),N(tx)],[L('ARN des cellules','Cell-assigned RNA'),N(assigned)],[L('ACTA2 des cellules','Cell ACTA2'),N(act)],...names.map((v,i)=>[v,N(types[i])])])}<p>${L('Tous les plans et tous les gènes. Le comptage des ARN dans le tracé utilise leurs positions. Les profils et ACTA2 utilisent les cellules dont le centre est inclus.','All planes and genes. RNA inside the outline uses transcript positions. Profiles and ACTA2 use cells whose centers are included.')}</p>`;
  picked=null
 }
 on('png',()=>{
  if(!window.viewerReady)return;
  const shown=panes.filter(p=>!p.el.hidden),w=shown.reduce((s,p)=>s+p.glass.width,0),h=Math.max(...shown.map(p=>p.glass.height)),dpr=Math.min(devicePixelRatio,2);
  const zone=(!F&&forecasts.on())||F?.hood?false:F?$('fNucleus').checked:$('nuclei').checked&&$('showC').checked;
  const lines=[...(!F&&forecasts.on()?shown.map(p=>p.key+' · '+forecasts.caption(p.key)):[]),...(zone?[zoneName,zoneRule]:[]),...(F?.hood?[hoodCaption(F),L('Rayon XY entre centres. La cellule centrale est exclue du décompte.','XY distance between centers. Center excluded from counts.')]:F?[Array.from($('zoneStats').children,b=>b.textContent).join(' · '),...(!F.prism.length?[$('nucleusNote').textContent]:[])]:[]),
    ...(!forecasts.on()&&splitOn&&availableSplit()?[L('Gauche · profils estimés. Droite · champ Laminar par cellule.','Left · estimated profiles. Right · cell-level Laminar field.'),relative]:(F?.hood?.mode||$('cellMode').value)==='type'?[relative]:[]),
    ...((F||!forecasts.on())&&!F?.hood&&$('showT').checked&&$('txMode').value==='fam'?[L('Familles · estimation d’après le nom des gènes.','Families · estimate based on gene names.')]:[]),
    ...(!F&&!forecasts.on()&&$('density').checked?[L('Densité estimée à partir des ARN non attribués, par carrés de 4 µm.','Density estimated from unassigned RNA per 4 µm square.')]:[]),
    ...($('showC').checked?[mix?sourceText:L('Contours XY de segmentation CosMx à toutes les échelles.','CosMx XY segmentation outlines at all scales.')]:[])];
  const info=document.createElement('canvas').getContext('2d');info.font='12px system-ui';
  const foot=[];for(const t of lines){let ln='';for(const word of t.split(' ')){if(info.measureText(ln+' '+word).width>w/dpr-20){foot.push(ln);ln=''}ln+=(ln?' ':'')+word}foot.push(ln)}
  const a=document.createElement('canvas');a.width=w;a.height=h+(64+foot.length*18)*dpr;
  const ctx=a.getContext('2d');ctx.fillStyle='#070c12';ctx.fillRect(0,0,a.width,a.height);
  let x=0;
  shown.forEach(p=>{
   render(p);
   if(!p.model.hidden&&p.gl)ctx.drawImage(p.model,x,32*dpr);
   if(!p.rna.hidden&&p.spr){ctx.save();ctx.globalAlpha=Number(p.rna.style.opacity||1);ctx.drawImage(p.rna,x,32*dpr);ctx.restore()}
   ctx.drawImage(p.glass,x,32*dpr);
   if(!forecasts.on()&&splitOn&&availableSplit()&&!mix){ctx.fillStyle='#fff';ctx.fillRect(x+p.glass.width*fraction,32*dpr,dpr,p.glass.height)}
   if(F&&!F.hood&&F.fade>.5){
    ctx.save();ctx.translate(x,32*dpr);ctx.scale(dpr,dpr);ctx.textBaseline='middle';
    for(const g of p.labels.children){
     const [path,circle,label]=g.children,ink=g.getAttribute('fill');
     const opacity=+g.style.opacity;
     ctx.lineWidth=1;ctx.strokeStyle=ink;ctx.globalAlpha=.72*opacity;ctx.stroke(new Path2D(path.getAttribute('d')));
     ctx.fillStyle=ink;ctx.globalAlpha=opacity;ctx.beginPath();ctx.arc(+circle.getAttribute('cx'),+circle.getAttribute('cy'),3,0,2*pi);ctx.fill();
     ctx.textAlign=label.getAttribute('text-anchor');ctx.font='600 '+label.getAttribute('font-size')+'px monospace';
     const args=[label.textContent,+label.getAttribute('x'),+label.getAttribute('y')];
     ctx.lineWidth=3;ctx.strokeStyle='#070c12';ctx.strokeText(...args);ctx.fillText(...args)
    }
    ctx.restore()
   }
   ctx.fillStyle='#eef4ff';ctx.font=(13*dpr)+'px system-ui';
   ctx.fillText('CosMx · '+p.key+' · '+(cam.three&&!F?.hood?.flat?'3D':'2D')+' · '+(F?.hood?L('Voisinage de ','Neighborhood of ')+F.id:F?L('Cellule ','Cell ')+F.id+' · '+F.indexes.length+' '+rna.toLowerCase():N(p.data.m)+' '+cells.toLowerCase()),x+10*dpr,22*dpr,p.glass.width-22*dpr);
   if(!F&&forecasts.on()){
    ctx.save();ctx.scale(dpr,dpr);forecasts.legend(ctx,x/dpr+10,h/dpr+48,p.glass.width/dpr-20,p.key);ctx.restore()
   }else ctx.fillText([F?.hood?hoodModes(F)[F.hood.mode]:F?F.p.title.textContent:cellModes[$('cellMode').value],F?.hood?'':genes.length?genes.join(' + '):txModes[$('txMode').value],$('plane').checked?$('orient').value+' · '+num('thick')+' µm':'',!F&&num('spread')?groupModes[$('group').value]+' · '+num('spread')+'%':''].filter(Boolean).join(' · '),x+10*dpr,h+53*dpr,p.glass.width-22*dpr);
   x+=p.glass.width;
  });
  ctx.font=(12*dpr)+'px system-ui';foot.forEach((s,i)=>ctx.fillText(s,10*dpr,h+(70+i*18)*dpr,w-20*dpr));
  a.toBlob(blob=>{const link=document.createElement('a');link.download='CosMx_'+(F?F.p.key+'_'+F.id+(F.hood?'_r'+F.hood.r+'um':''):fields.join('_vs_'))+'.png';link.href=URL.createObjectURL(blob);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)},'image/png')
 });


 
 const densityRGB='#3fa7a0';
 function densityPlane(d){
  const grid=d.dens,c=document.createElement('canvas');c.width=grid.w;c.height=grid.h;
  const g=c.getContext('2d'),im=g.createImageData(c.width,c.height);
  for(let i=0;i<grid.un.length;i++){const j=i*4;im.data[j]=63;im.data[j+1]=167;im.data[j+2]=160;im.data[j+3]=grid.un[i]}
  g.putImageData(im,0,0);return c
 }
 function showDensity(ctx,p,v){
  if(!$('density').checked)return;
  const c=p.density,origin=v.project(0,0,-.15),a=v.project(4,0,-.15),b=v.project(0,4,-.15);
  ctx.save();ctx.globalAlpha=(1-(F?.fade||0))*(v.sc>1.2?.45:.60);ctx.imageSmoothingEnabled=true;
  ctx.transform(a[0]-origin[0],a[1]-origin[1],b[0]-origin[0],b[1]-origin[1],...origin);ctx.drawImage(c,0,0);ctx.restore()
 }
 function floorGL(gl,p){
  const a=gl.createProgram();
  function add(t,src){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(a,s);gl.deleteShader(s)}
  add(gl.VERTEX_SHADER,`#version 300 es
   precision highp float;uniform vec2 origin,dx,dy;out vec2 uv;
   void main(){uv=vec2(gl_VertexID%2,gl_VertexID/2);gl_Position=vec4(origin+dx*uv.x+dy*uv.y,.99,1.);}`);
  add(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;in vec2 uv;uniform sampler2D img;uniform float alpha;out vec4 col;
   void main(){col=vec4(vec3(63.,167.,160.)/255.,1.)*texture(img,uv).a*alpha;}`);
  gl.linkProgram(a);if(!gl.getProgramParameter(a,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(a));
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,p.density);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  return (v,fade)=>{
   if(!$('density').checked||fade>=1)return;
   const o=v.project(0,0,-.15),x=v.project(p.density.width*4,0,-.15),y=v.project(0,p.density.height*4,-.15);
   const u=n=>gl.getUniformLocation(a,n);
   gl.useProgram(a);gl.uniform1i(u('img'),1);gl.uniform1f(u('alpha'),(1-fade)*(v.sc>1.2?.45:.6));
   gl.uniform2f(u('origin'),o[0]*2/v.w-1,1-o[1]*2/v.h);
   gl.uniform2f(u('dx'),(x[0]-o[0])*2/v.w,(o[1]-x[1])*2/v.h);gl.uniform2f(u('dy'),(y[0]-o[0])*2/v.w,(o[1]-y[1])*2/v.h);
   gl.depthMask(false);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true)
  }
 }


  // A single, reversible inspection state. Only the local URL changes.
 const focusFields=['showC','showT','plane','clip','autoTilt'],lockIds=['other','choose','prev','next','d2','d3','measure','lasso','fit','slice','explode'];
 const motionOK=()=>$('motion').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 const pct=(n,total)=>N(100*n/Math.max(1,total),1)+' %';
 function characterize(p,j){
  const d=p.data,c=d.c,id=c.id[j],indexes=[],zCounts={},groups=new Map(),parts=[0,0,0,0],families=new Array(14).fill(0);
  for(let i=0;i<d.n;i++)if(d.id[i]===id){
   const g=d.gene[i],z=(d.code[i]&63)-32,k=d.code[i]>>6;
   indexes.push(i);parts[k]++;families[d.fams[g].k]++;zCounts[z]=(zCounts[z]||0)+1;
   if(!groups.has(g))groups.set(g,{g,n:0,x:0,y:0,z:0});
   const a=groups.get(g);a.n++;a.x+=d.x[i];a.y+=d.y[i];a.z+=z
  }
  const rank=[...groups.values()].sort((a,b)=>b.n-a.n||d.genes[a.g].localeCompare(d.genes[b.g]));
  for(const a of rank){a.x/=a.n;a.y/=a.n;a.z/=a.n}
  const xs=[],ys=[];for(let i=d.off[j];i<d.off[j+1];i++){xs.push(d.xy[2*i]);ys.push(d.xy[2*i+1])}
  const valid=xs.length>=3,range=a=>Math.max(...a)-Math.min(...a),w=valid?range(xs):0,h=valid?range(ys):0;
  const mid=indexes.length?(c.z0[j]+c.z1[j])/2-4.5:0,depth=indexes.length?(c.z1[j]-c.z0[j])*step:0;
  const size=Math.max(w,h,depth*num('relief'),6),type=c[$('rule').value][j];
  return {p,j,id,w,h,mid,depth,type,size,indexes,parts,families,rank,zCounts,prism:new Float32Array(),fade:0,spin:false,phase:'enter'}
 }
 function isolate(p,j){
  stopCamera();
  if(F||!p.data||j<0||j>=p.data.m)return;
  focusPane(p);clearTimeout(commitTimer);clearTimeout(sectionTimer);cancelAnimationFrame(geoFrame);
  const c=p.data.c,v=p.v||basis(p);
  F=characterize(p,j);const f=F;
  f.saved={cam:{...cam},tab,mix,explosion,genes,filterSet,solo,mask,tool,scroll:$('side').scrollTop,
   toggles:focusFields.map(i=>$(i).checked),color:$('cellMode').value,tx:$('txMode').value};
  f.start={...cam,tilt:v.tilt,yaw:cam.yaw*mix,relief:v.relief};
  hl=-1;mask=0;tool='browse';genes=[];filterSet=new Set();solo=null;picked=j;region=null;mark=[];
  $('showC').checked=$('showT').checked=true;$('plane').checked=$('clip').checked=$('autoTilt').checked=false;
  $('cellMode').value='type';$('tip').hidden=true;cam.auto=false;cam.three=true;mix=1;explosion=0;
  for(const i of lockIds)$(i).disabled=true;
  document.body.classList.add('isolated');$('focusCard').hidden=false;
  panes.forEach(x=>x.el.hidden=x!==p);$('panes').classList.remove('twice');p.data.style=null;
  const title=L('Cellule ','Cell ')+f.id+L(' · Profil estimé · ',' · Estimated profile · ')+names[f.type];
  p.title.textContent=title;p.title.style.color=palette[f.type];p.title.style.opacity=0;
  $('hint').textContent=L('Glisser pour tourner · Échap pour revenir','Drag to rotate · Esc to return');
  $('fieldInfo').textContent=p.key+' / '+f.id;
  history.replaceState(null,'','/3d/index.html'+url('',{...forecasts.params(),color:f.saved.color,motion:+$('motion').checked,rule:$('rule').value,relief:num('relief'),points:$('txMode').value})+'#'+p.key+'/'+f.id);
  focusSheet(f);$('side').scrollTop=0;p.glass.focus({preventScroll:true});
  if(p.gl===undefined)p.gl=mesh(p);
  prepareFocus(f);p.gl?.prepare(f);
  const b=basis(p),FOV=35*rad,dist=f.size/.42/(2*Math.tan(FOV/2)),scale=Math.min(b.h/(2*dist*Math.tan(FOV/2)),.49*b.w/f.size);
  f.target={x:c.x[j],y:c.y[j],yaw:f.start.yaw+.9/rad,tilt:90-.72/rad,zoom:scale/(b.sc/cam.zoom),relief:num('relief')*step};
  fly(false)
 }
 function fly(back){
  cancelAnimationFrame(flight);const f=F,start=performance.now(),animated=motionOK(),duration=animated?(back?1300:1600):145;
  const a=back?{...cam,relief:f.elevation}:f.start,b=back?f.start:f.target,initial=f.fade;
  f.phase=back?'exit':'enter';f.spin=false;f.p.el.dataset.phase=f.phase;
  const tick=now=>{
   if(f!==F)return;
   const t=clamp((now-start)/duration,0,1),k=t<.5?4*t**3:1-(-2*t+2)**3/2,u=animated?k:back?0:1;
   f.fade=initial+((back?0:1)-initial)*k;
   for(const key of ['x','y','yaw','tilt'])cam[key]=a[key]+(b[key]-a[key])*u;
   cam.zoom=a.zoom*(b.zoom/a.zoom)**u;f.elevation=a.relief+(b.relief-a.relief)*u;
   if(t<1){request();flight=requestAnimationFrame(tick)}
   else if(back)restoreView(f);
   else {
    f.fade=1;f.phase='ready';f.p.el.dataset.phase='ready';f.spin=animated&&!f.touched;
    const spin=()=>{if(F!==f||!f.spin||!motionOK())return;cam.yaw+=.0035/rad;request();flight=requestAnimationFrame(spin)};
    request();if(f.openHood){f.openHood=false;enterHood(f)}else if(f.spin)flight=requestAnimationFrame(spin)
   }
  };tick(start)
 }
 function leaveCell(){
  if(!F||F.phase==='exit')return;$('tip').hidden=true;drag=null;
  if(F.hood){backToCell(true);return}
  fly(true)
 }
 function restoreView(f){
  const o=f.saved;f.p.rna.style.opacity='1';F=null;hl=-1;mask=o.mask;Object.assign(cam,o.cam);mix=o.mix;explosion=o.explosion;
  genes=o.genes;solo=o.solo;tool=o.tool;filterSet=o.filterSet;
  focusFields.forEach((id,i)=>$(id).checked=o.toggles[i]);$('cellMode').value=o.color;$('txMode').value=o.tx;
  for(const i of lockIds)$(i).disabled=false;
  $('focusCard').hidden=true;$('focusCard').replaceChildren();document.body.classList.remove('isolated');
  panes.forEach(p=>{p.el.hidden=false;p.labels.replaceChildren();p.title.textContent='';p.data.style=null;p.el.removeAttribute('data-phase')});
  $('panes').classList.toggle('twice',panes.length>1);
  history.replaceState(null,'','./'+url(fields[0]));keys();layers();showTab(o.tab);$('side').scrollTop=o.scroll;
  f.p.glass.focus({preventScroll:true});invalidate();if(f.nextCell!=null){isolate(f.p,f.nextCell);return}if(f.readResult)forecasts.select(f.id);if(map[f.p.key].status==='encoded'&&!f.p.data.rgb.some(Boolean))viewer.refresh()
 }
 on('returnCell',leaveCell);
 for(const name of ['pointermove','pointerdown','wheel'])document.addEventListener(name,()=>{if(F){F.touched=true;F.spin=false}},{passive:true,capture:true});
 function cellHit(p,a){
  const [b,t]=zCell(p.data,F.j,p.v),q=contour(p.data,F.j,p.v,t),r=contour(p.data,F.j,p.v,b);
  return inside(...a,q)||inside(...a,r)||q.some((pt,i)=>{const j=(i+1)%q.length;return inside(...a,[pt,q[j],r[j],r[i]])})
 }
 function nearestPoint(p,[x,y]){
  const d=p.data,v=p.v;let hit=-1,dist=100;
  for(const i of F.indexes){
   if(mask&(1<<d.fams[d.gene[i]].k))continue;
   const [u,w]=v.project(d.x[i],d.y[i],((d.code[i]&63)-36.5)*v.relief),r=(u-x)**2+(w-y)**2;
   if(r<dist){dist=r;hit=i}
  }return hit
 }
 function hoverPoint(p,a,e){
  if(F.phase!=='ready')return;const i=nearestPoint(p,a),d=p.data,t=$('tip');t.hidden=i<0;
  if(i<0&&$('fNucleus').checked&&zoneHit(p,F.j,a)){
   t.textContent=zoneName+' · '+zoneTip(d.nuclearN[F.j]);t.hidden=false;
   t.style.left=clamp(e.clientX+15,4,innerWidth-246)+'px';t.style.top=clamp(e.clientY+18,4,innerHeight-t.offsetHeight-8)+'px'
  }
  if(i>=0){t.textContent=[d.genes[d.gene[i]],Fam.label(d.fams[d.gene[i]]),comp[d.code[i]>>6],'z '+((d.code[i]&63)-32)].join(' · ');
   t.style.left=clamp(e.clientX+15,4,innerWidth-246)+'px';t.style.top=clamp(e.clientY+18,4,innerHeight-t.offsetHeight-8)+'px'}
 }
 const stack=(data,colors,total)=>`<div class="stack" aria-hidden="true">${data.map((v,k)=>`<i style="background:${colors[k]};width:${100*v/Math.max(1,total)}%"></i>`).join('')}</div>`;
 function focusSheet(f){
  const d=f.p.data,n=f.indexes.length,c=d.c,j=f.j,z=Object.keys(f.zCounts).map(Number).sort((a,b)=>a-b),outside=z.filter(i=>i<0||i>9);
  const bins=Array.from({length:10},(_,i)=>f.zCounts[i]||0),max=Math.max(...bins,1);
  $('focusCard').innerHTML=`<div class="ident">${dot(palette[f.type])}${L('Profil estimé','Estimated profile')} · ${names[f.type]} · ${rules[$('rule').value]}</div>
  <h2>${L('Cellule','Cell')} ${f.id} · 3D</h2>
  ${['4_13/3917','4_13/3951','1_5/4795','1_21/1519'].includes(f.p.key+'/'+f.id)?`<a href="${labURL('case3917',{center:f.id})}">${L('ACTA2 · analyser les classements','ACTA2 · inspect the rankings')} ↳</a>`:''}
  ${forecasts.canRead(f.p.key,f.id)?`<button id="cResult">${L('Voir le résultat','View result')} →</button>`:''}
  <button type="button" id="toInspect">${L('Voir les intensités et le voisinage','View intensities and neighbors')} <span>→</span></button>
  ${dl([[rna,N(n)],[L('Gènes distincts','Distinct genes'),N(f.rank.length)],['ACTA2',N(c.act[j])],[L('Contour XY · CosMx','XY outline · CosMx'),f.w?N(f.w,2)+' × '+N(f.h,2)+' µm':'—'],[L('Plans occupés','Occupied planes'),z.join(', ')||'—'],[L('Épaisseur estimée','Estimated thickness'),n?'≈ '+N(f.depth,2)+' µm':'—']])}
  <p>${L('Pas z ≈ 0,8 µm · relief ×','z step ≈ 0.8 µm · relief ×')}${num('relief')}</p>
  <p>${sourceText}</p>
  <div id="zoneBox">
   <label class="zoneToggle"><input id="fNucleus" aria-describedby="nucleusNote zoneStats" type="checkbox"><i></i><span>${zoneName}</span></label>
   <div id="zoneStats"></div>
   <p id="nucleusNote"></p>
   <p id="zoneOrigin"></p>
  </div>
  ${select('fMode',rna,txModes,$('txMode').value)}<div id="fKey" class="legend"></div>
  <h3>${L('Compartiments CosMx','CosMx compartments')}</h3>
  ${stack(f.parts,compCol,n)}
  <div class="cParts">${comp.map((v,i)=>!i&&!f.parts[0]?'':`<span>${dot(compCol[i])}${v}</span><b>${N(f.parts[i])}</b><span>${pct(f.parts[i],n)}</span>`).join('')}</div>
  
  <h3>${L('Profondeur','Depth')} · z</h3>
  <div class="zBars">${bins.map((v,i)=>`<div><span>${v}</span><i style="height:${v/max*58}px;background:${zColor(i)}"></i><b>${i}</b></div>`).join('')}</div>
  ${outside.length?`<p>${L('Autres plans','Additional planes')} · ${outside.map(i=>'z '+i+' ('+f.zCounts[i]+')').join(' · ')}</p>`:''}
  <p>${relative}</p>
  <div id="familyBox"></div><div id="allGenes"></div>`;
  if($('cResult'))on('cResult',()=>{f.readResult=true;leaveCell()});
  on('toInspect',()=>enterHood(f));
  $('fMode').onchange=e=>{$('txMode').value=e.target.value;f.p.data.style=null;focusKey();request()}
 }
 function prepareFocus(f){
  const h=f.p.data.nuclei[f.j];f.prism=prisms(f.p.data,f.j);
  const total=f.p.data.nuclearN[f.j],kept=f.p.data.keptN[f.j],drop=total-kept;
  $('fNucleus').disabled=!h;$('fNucleus').checked=!!h&&$('nuclei').checked;$('fNucleus').onchange=request;
  const tip=zoneName+' · '+zoneTip(total);
  $('fNucleus').closest('label').title=h?tip:tooFew;$('fNucleus').title=h?tip:tooFew;
  $('zoneStats').innerHTML=[[total,'Nuclear'],[kept,L('retenus','retained')],[drop,L('écartés','excluded')]].map(([v,name])=>`<span><b>${N(v)}</b> ${name}</span>`).join('');
  $('zoneStats').title=h?zoneTip(total):tooFew;
  $('nucleusNote').textContent=h?zoneRule+' '+L('Profondeur estimée P10–P90, un plan minimum.','Estimated P10–P90 depth, at least one plane.'):kept<8?tooFew:L('Positions distinctes insuffisantes pour tracer une surface','Too few distinct positions to outline an area');
  $('zoneOrigin').textContent=L('Aucun contour de noyau ni image DAPI. Le filtrage concerne uniquement la forme.','No nuclear outline or DAPI image. Filtering affects only the shape.');
  $('zoneBox').classList.toggle('noZone',!h);
  $('zoneBox').dataset.retained=kept;$('zoneBox').dataset.total=total;
  const d=f.p.data,p=f.p;
  if(p.spr===undefined)p.spr=spriteRenderer(p.rna);
  const a=f.indexes.slice(),s=style(d);
  if(hasPoints(vForStart(f))){
   const stride=Math.ceil(d.n/40000);
   for(let i=0;i<d.n;i+=stride)if(d.id[i]!==f.id&&s.keep(i))a.push(i)
  }
  f.cols=geneColors(d,f.rank);p.spr?.upload(d,a,s,f.cols,true);
  familyLegend($('familyBox'),f.families,f.indexes.length);
  $('allGenes').innerHTML=`<h3>${L('Tous les gènes','All genes')} · ${f.rank.length}</h3>`+f.rank.map(({g,n})=>geneButton(d,g,n,d.fams[g].c,true)).join('');
  bindGenes($('allGenes'),d);focusKey();buildLabels(f)
  function vForStart(f){return {sc:f.p.v?.sc||0}}
 }
 function prisms(d,only){
  const first=only??0,end=only==null?d.m:only+1;
  let length=0;for(let j=first;j<end;j++)if(d.nuclei[j])length+=48*(d.nuclei[j].xy.length-1);
  const a=new Float32Array(length);let off=0;
  for(let j=first;j<end;j++){
   const h=d.nuclei[j];if(!h)continue;
   const {xy:q,z0:b,z1:t}=h;
   const point=(i,z)=>{a[off++]=q[i][0];a[off++]=q[i][1];a[off++]=z;a[off++]=j};
   for(let i=0;i<q.length;i++){
    const k=(i+1)%q.length;
    point(i,b);point(k,b);point(i,t);point(i,t);point(k,b);point(k,t);
    if(i>0&&k>0){point(0,t);point(i,t);point(k,t);point(0,b);point(k,b);point(i,b)}
   }
  }
  return a
 }
 const txTypes=['#bf96f6','#ff875b','#41c4ff','#ffd058','#3fa7a0'];
 function ranking(d,counts,ids){
  if(!counts){counts=new Uint32Array(d.genes.length);for(const i of ids)counts[d.gene[i]]++}
  return d.genes.map((g,i)=>({n:counts[i],g:i})).filter(a=>a.n).sort((a,b)=>b.n-a.n||d.genes[a.g].localeCompare(d.genes[b.g]))
 }
 function geneColors(d,rank){
  const cols=d.fams.map(f=>f.base);rank.slice(0,12).forEach(({g},k)=>cols[g]=genePal[!F&&genes.length?genes.indexOf(d.genes[g]):k]||d.fams[g].base);return cols
 }
 function symbol(color,glyph){return `<span class="sym" style="color:${color}" aria-hidden="true">${glyph}</span>`}
 function familyLegend(el,counts,n){
  const list=Fam.list.filter(f=>counts[f.k]).sort((a,b)=>counts[b.k]-counts[a.k]);
  el.innerHTML=`<div class="families"><h3>${L('Familles de gènes','Gene families')}</h3>
   <p>${L('Cliquer pour masquer ou rétablir une famille.','Click to hide or restore a family.')}</p>
   ${stack(list.map(f=>counts[f.k]),list.map(f=>f.c),n)}
   ${list.map(f=>`<button class="bioRow" data-fam="${f.k}" aria-pressed="${!(mask&(1<<f.k))}">${symbol(f.c,f.g)}<span>${Fam.label(f)}</span><b>${N(counts[f.k])}</b><small>${pct(counts[f.k],n)}</small></button>`).join('')}
   <p>${L('Familles · estimation d’après le nom des gènes, sans validation fonctionnelle.','Families · estimate based on gene names, without functional validation.')}</p>
   <p>${L('Le panel CosMx ne contient ni les gènes SDH ni SIRT5. La famille métabolique ne mesure donc pas directement la succinylation.','This CosMx panel contains neither SDH genes nor SIRT5. The metabolic family does not directly measure succinylation.')}</p></div>`;
  for(const b of el.querySelectorAll('[data-fam]'))b.onclick=()=>{
   const k=+b.dataset.fam;mask^=1<<k;b.setAttribute('aria-pressed',!(mask&(1<<k)));
   if(hl>=0&&current().fams.some(f=>f.index===hl&&f.k===k))hl=-1;
   updateActive();request()
  }
 }
 function geneButton(d,g,n,color,shape=false){
  const f=d.fams[g];return `<button type="button" class="bioRow geneRow" data-gid="${f.index}" aria-pressed="${f.index===hl}" title="${Fam.label(f)}">${symbol(color,shape?f.g:'●')}<span>${d.genes[g]}</span><b>${N(n)}</b></button>`
 }
 function bindGenes(el,d){
  for(const b of el.querySelectorAll('[data-gid]'))b.onclick=()=>{
   const id=+b.dataset.gid;hl=hl===id?-1:id;
   if(hl>=0){const k=d.fams.find(f=>f.index===id).k;mask&=~(1<<k)}
   updateActive();request()
  }
 }
 function updateActive(){
  const root=F?$('focusCard'):$('view');
  for(const b of root.querySelectorAll('[data-gid]'))b.setAttribute('aria-pressed',+b.dataset.gid===hl);
  for(const b of root.querySelectorAll('[data-fam]'))b.setAttribute('aria-pressed',!(mask&(1<<+b.dataset.fam)));
  if(!F&&tab==='section')sections()
 }
 function geneLegend(el,d,rank){
  const top=rank.slice(0,12),sig=d.key+'-'+top.map(a=>[a.g,a.n]).join('/')+':'+hl;
  if(el.firstElementChild?.dataset.sig===sig)return;
  el.innerHTML=`<div class="genes" data-sig="${sig}"><p>${F?L('Gènes de la cellule','Genes in this cell'):L('Gènes affichés · effectifs dans la vue','Displayed genes · counts in view')}</p>
   ${top.map(({g,n},i)=>geneButton(d,g,n,!F&&genes.length?genColor(d.genes[g],g):genePal[i])).join('')}
   <p>${L('Autres gènes (une couleur chacun)','Other genes (one color each)')}</p></div>`;
  bindGenes(el,d)
 }
 function focusKey(){
  const d=F.p.data,m=$('fMode').value,el=$('fKey');
  if(m==='gene')geneLegend(el,d,F.rank);
  else el.innerHTML=m==='comp'?comp.map((v,i)=>dot(compCol[i])+v).join(' '):m==='type'?dot(txTypes[F.type])+names[F.type]:m==='z'?Object.keys(F.zCounts).map(k=>dot(zColor(+k))+k).join(' '):'';
  if(F.phase!=='exit'){const u=new URL(location);u.searchParams.set('points',m);history.replaceState(null,'',u)}
 }
 function pointFallback(ctx,p,v,ids,r){
  const d=p.data,s=style(d);ctx.save();
  for(const i of ids){
   const f=d.fams[d.gene[i]];if(mask&(1<<f.k))continue;
   const lit=hl===f.index,z=((d.code[i]&63)-36.5)*v.relief+v.ex*s.shift(s.layer(i));
   const [x,y]=v.project(d.x[i],d.y[i],z);
   ctx.globalAlpha=hl<0||lit?1:.1;ctx.fillStyle=F&&s.tc==='gene'?F.cols[d.gene[i]]:s.pointColor(i);
   const size=r*(lit?1.6:hl<0?1:.45);
   if(s.tc==='fam'&&size>3){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(size*2)+'px sans-serif';ctx.fillText(f.g,x,y)}
   else {ctx.beginPath();ctx.arc(x,y,size,0,2*pi);ctx.fill()}
  }ctx.restore()
 }
 function focusPoints(ctx,p,v){
  if(F.hood?.t===1){
   p.rna.hidden=true;
   if(F.hood.rna)hoodRNA(ctx,p,v);
   return [0,1]
  }
  p.rna.style.opacity=F.hood?String(clamp(1-F.hood.t*2,0,1)):'1';
  if(p.spr)p.spr.draw(v,cam,$('txMode').value,F,hl,mask,2);
  else pointFallback(ctx,p,v,F.indexes,2+F.fade*5);
  return [F.indexes.length,1]
 }
 function buildLabels(f){
  f.labels=f.rank.slice(0,7);const d=f.p.data;
  f.p.labels.innerHTML=f.labels.map(({g,n})=>{
   const a=d.fams[g];return `<g data-g="${d.genes[g]}" fill="${a.c}"><path stroke="${a.c}" fill="none" stroke-width="1"/><circle r="3" stroke="#101926"/><text>${a.g} ${d.genes[g]} ${n}</text></g>`
  }).join('')
 }
 function focusOverlay(p,v){
  const f=F,d=p.data,alpha=clamp(2*f.fade-1,0,1)*(1-clamp((f.hood?.t||0)*2,0,1));
  p.title.style.opacity=alpha;p.labels.style.opacity=alpha;
  if(!alpha)return;
  const arr=f.labels.map(({x,y,z,g},i)=>{
   const [u,w]=v.project(x,y,(z-4.5)*v.relief);return {u,w,g,e:p.labels.children[i]}
  }).sort((a,b)=>a.u-b.u);
  const mid=Math.ceil(arr.length/2),small=v.w<590;
  for(let i=0;i<2;i++){
   const group=(i?arr.slice(mid):arr.slice(0,mid)).sort((a,b)=>a.w-b.w);
   const top=small?40:55,bottom=v.h-(i?15:55),gap=22;
   let last=top-gap;
   for(const [k,{u,w,g,e}] of group.entries()){
    const [path,circle,label]=e.children,fa=d.fams[g],shade=hl<0||hl===fa.index?1:.16;
    e.style.opacity=mask&(1<<fa.k)?0:shade;
    const ty=clamp(w,last+gap,bottom-gap*(group.length-k-1));last=ty;
    const span=Math.min(v.w*(small?.295:.27),155),edge=i?v.w-span:span;
    label.setAttribute('x',edge);label.setAttribute('y',ty);label.setAttribute('text-anchor',i?'start':'end');
    label.setAttribute('font-size',Math.min(14,(span-8)/(.62*label.textContent.length)));
    circle.setAttribute('cx',u);circle.setAttribute('cy',w);
    path.setAttribute('d',`M${u},${w} L${edge+(i?-18:18)},${ty} H${edge+(i?-5:5)}`)
   }
  }
 }

  function zoneCaps(p,j,v){
  const d=p.data,h=d.nuclei[j],gap=zCell(d,j,v)[0]-(d.c.z0[j]-4.5)*v.relief;
  const cap=z=>h.xy.map(([x,y])=>v.project(x,y,(z-4.5)*v.relief+gap));
  return [cap(h.z0),cap(h.z1)]
 }
 function zoneHit(p,j,a){
  if(!p.data.nuclei[j])return false;
  const [b,t]=zoneCaps(p,j,p.v);
  return inside(...a,b)||inside(...a,t)||b.some((pt,i)=>{const k=(i+1)%b.length;return inside(...a,[pt,b[k],t[k],t[i]])})
 }
 function drawNuclei(ctx,p,v,wire){
  const visibility=F?1:clamp((v.sc-1.1)/1.9,0,1);
  if(!visibility)return;
  const d=p.data,pl=planeData(),first=F?F.j:0,end=F?F.j+1:d.m;
  ctx.save();ctx.fillStyle='#5c7cfa';ctx.strokeStyle='#a8c9ff';
  ctx.lineCap='round';ctx.lineWidth=F?1.8:clamp(v.sc*.26,.6,1.35);
  ctx.setLineDash(F?[.7,5]:[.45,clamp(v.sc,2.1,4)]);
  for(let j=first;j<end;j++){
   const h=d.nuclei[j];if(!h||!showCell(d,j)||!cellCut(d,j))continue;
   if(pl.isolate&&$('orient').value==='XY'&&Math.min(Math.abs(pl.distance(0,0,h.z0)),Math.abs(pl.distance(0,0,h.z1)))>pl.half&&(pl.z<h.z0||pl.z>h.z1))continue;
   const [x,y]=v.project(d.c.x[j],d.c.y[j]);if(x<-60*v.sc||x>v.w+60*v.sc||!v.st&&(y<-60*v.sc||y>v.h+60*v.sc))continue;
   const [bottom,top]=zoneCaps(p,j,v);
   if(pl.isolate&&mix&&pl.o!=='XY')continue;
   trace(ctx,top);
   if(!mix||!p.gl){ctx.globalAlpha=(wire?.08:.14)*(F?.fade??1)*visibility;ctx.fill()}
   ctx.globalAlpha=visibility*(F?.fade*.94||(F?0:wire?.6:.8));ctx.stroke();
   if(v.st*v.relief*v.sc>1){
    ctx.globalAlpha=F?F.fade*.63:.36*visibility;trace(ctx,bottom);ctx.stroke();
    if(F||v.sc>2){
     for(let i=0;i<top.length;i+=Math.ceil(top.length/4)){
      trace(ctx,[bottom[i],top[i]],false);ctx.stroke()
     }
    }
   }
  }
  ctx.restore()
 }

  // Multi-scale inspection in the original XY coordinate system.
 const proteins=[['ck','PanCK'],['cd45','CD45'],['cd3','CD3'],['dapi','DAPI'],['Mean.MembraneStain','MembraneStain']];
 const markerName=s=>s==='MembraneStain'?L('Membrane','Membrane'):s;
 function hoodModes(f){
  const out={...cellModes,IGFBP7:'IGFBP7',CALD1:'CALD1','Mean.MembraneStain':'Membrane'};
  for(const [,s]of proteins)out['Max.'+s]=markerName(s)+' · max';
  if(f.hood.gene)out.geneLocal=f.hood.gene+' · '+rna;
  return out
 }
 function hoodCaption(f){
  const b=f.hood;
  return '#'+f.id+'  ·  '+N(b.members.length)+' '+L(b.members.length===1?'voisin':'voisins',b.members.length===1?'neighbor':'neighbors')+'  ·  '+b.r+' µm'
 }
 function enterHood(f){
  if(F!==f||f.hood)return;
  if(f.phase!=='ready'){if(f.phase==='enter')f.openHood=true;return}
  cancelAnimationFrame(flight);f.spin=false;f.touched=true;drag=null;$('tip').hidden=true;
  const p=f.p,d=p.data,c=d.c,selectedGene=f.requested&&q.has('target')?q.get('target'):hl<0?f.saved.genes[0]:d.genes[d.fams.findIndex(a=>a.index===hl)];
  const g=selectedGene?d.genes.indexOf(selectedGene):-1;
  const b=f.hood={mode:f.param||((g>=0&&hl>=0)?'geneLocal':f.saved.color),gene:g>=0?selectedGene:null,rule:f.profile||$('rule').value,
   t:0,flat:!f.saved.cam.three,r:num('radius'),pin:-1,hover:-1,rna:false,
   saved:{...cam,elevation:f.elevation},scroll:$('side').scrollTop,dist:new Float64Array(d.m),position:new Float32Array(d.m)};
  if(f.requested){
   b.mode=opt('metric',hoodModes(f),b.mode);b.flat=q.get('flat')!=='0';f.requested=false
  }
  for(let i=0;i<d.m;i++)b.dist[i]=Math.hypot(c.x[i]-c.x[f.j],c.y[i]-c.y[f.j]);
  if(g>=0){
   c.geneLocal=new Uint32Array(d.m);
   for(let i=0;i<d.n;i++)if(d.gene[i]===g&&d.id[i])c.geneLocal[d.ids[d.id[i]]]++;
   d.max.geneLocal=Math.max(1,...c.geneLocal)
  }else if(b.mode==='geneLocal')b.mode=f.saved.color;
  for(const gene of ['IGFBP7','CALD1'])d.max[gene]=Math.max(1,...c[gene]);
  for(const [key,name]of proteins)for(const col of [key,'Max.'+name])if(!d.max[col])d.max[col]=Math.max(1,...c[col]);
  const card=document.createElement('section');card.id='nearCard';card.className='panel';$('side').prepend(card);
  document.body.classList.add('inHood');$('focusCard').hidden=true;
  card.innerHTML=`<div class="hoodHead"><h2>${L('Voisinage','Neighborhood')}</h2>${btn('nearReturn','← '+L('Cellule 3D','3D cell')+' '+f.id)}</div>
   <div class="hoodView"><span>${L('Projection','Projection')}</span>${btn('nearFlat','2D') }${btn('nearVolume','3D') }${btn('nearFit',L('Recadrer','Fit'))}</div>
   ${range('nearRadius',L('Rayon entre centres','Center-to-center radius'),5,100,b.r)}
   ${select('nearMode',L('Couleur des cellules','Cell color'),hoodModes(f),b.mode)}
   <div id="nearKey"></div>
   <div id="nearTotal" role="status"></div>
   <div id="nearReadout"></div><button id="openPinned" hidden></button>
   <section id="studyResult"></section>\n   <h3>${L("Mesures par cellule","Cell measurements")}</h3><div id="nearMeasures"></div>
   <p class="hint">${L('Les boutons colorent la coupe. La médiane exclut la cellule centrale. Intensités en unités du fichier CosMx.','Select a row to color the tissue. The median excludes the center cell. Intensities use CosMx file units.')}</p>
   ${select('nearRule',L('Règle de profil','Profile rule'),rules,b.rule)}
   <div id="nearTypes"></div><section id="localSources"></section>
   <p class="hint">${relative}</p>
   ${check('nearDots',L('ARN des cellules sélectionnées','RNA of selected cells'),false)}
   <div id="nearDotsKey" class="legend" hidden>${comp.map((n,i)=>`<span>${dot(compCol[i])} ${n}</span>`).join('')}</div>
   <div class="nearListHead"><h3>${L('Par distance XY','By XY distance')}</h3></div><div id="nearRows"></div>
   <p class="hint">${L('Les distances sont calculées entre centres dans le plan de la coupe, indépendamment de la perspective. Le cercle ne prouve aucun contact physique.','Distances use cell centers in the original XY plane, regardless of perspective. The circle does not imply physical contact.')}</p>
   <p id="hoodZ"></p>`;
  $('side').scrollTop=0;on('nearReturn',()=>backToCell());
  on('openPinned',()=>{
   if(b.pin<0||b.pin===f.j||!b.members.includes(b.pin))return;
   f.nextCell=b.pin;backToCell(true)
  });
  $('nearRadius').oninput=e=>{b.r=+e.target.value;$('radius').value=b.r;updateHood(f);frameHood(f,'fit',160)};
  $('nearMode').onchange=e=>hoodMode(f,e.target.value);
  $('nearRule').onchange=e=>{b.rule=e.target.value;f.profile=b.rule;updateHood(f);request()};
  $('nearDots').onchange=e=>{b.rna=e.target.checked;$('nearDotsKey').hidden=!b.rna;request()};
  on('nearFlat',()=>{b.flat=true;frameHood(f,'orient',480)});
  on('nearVolume',()=>{b.flat=false;frameHood(f,'orient',480)});
  on('nearFit',()=>frameHood(f,'orient',420));
  p.glass.focus({preventScroll:true});
  updateHood(f);frameHood(f,'in',1150)
 }
 function hoodMode(f,mode){
  const b=f.hood;b.mode=mode;f.param=mode;$('nearMode').value=mode;
  updateHood(f);request()
 }
 function nearValue(f,i,mode=f.hood.mode){
  const d=f.p.data;
  if(i<0)return '—';
  if(mode==='type')return names[d.c[f.hood.rule][i]];
  if(mode==='rgb')return d.rgb[i]?.toUpperCase()||L('Non encodée','No encoding');
  return N(d.c[mode][i],2)
 }
 function middle(xs){
  if(!xs.length)return '—';
  xs.sort((a,b)=>a-b);return N((xs[Math.floor(xs.length/2)]+xs[Math.floor((xs.length-1)/2)])/2,2)
 }
 function updateHood(f){
  const b=f.hood,d=f.p.data,c=d.c,j=f.j,r=b.r;
  d.style=null;const s=style(d);
  b.bins=null;b.members=[];
  for(let i=0;i<d.m;i++){
   const include=b.dist[i]<=r+1e-8;
   b.position[i]=include?Math.min(1,b.dist[i]/r):2;
   if(include&&i!==j)b.members.push(i)
  }
  b.members.sort((a,k)=>b.dist[a]-b.dist[k]);if(b.position[b.pin]!==undefined&&b.position[b.pin]>1)b.pin=-1;
  b.hover=-1;b.ordered=[j,...b.members];b.extent=r;
  for(const i of b.ordered)for(let k=d.off[i];k<d.off[i+1];k++)b.extent=Math.max(b.extent,Math.hypot(d.xy[2*k]-c.x[j],d.xy[2*k+1]-c.y[j]));
  const total=b.members.length,edge=c.x[j]<r||c.y[j]<r||width-c.x[j]<r||height-c.y[j]<r;
  $('v_nearRadius').textContent=r+' µm';$('v_radius').textContent=r+' µm';
  $('nearTotal').innerHTML=`<strong>${hoodCaption(f)}</strong>${edge?`<p>${L('Rayon au-delà du champ. Seules les cellules observées ici sont comptées.','Radius extends outside this field. Counts include only cells observed here.')}</p>`:''}`;
  const kinds=names.map((n,k)=>`<span>${dot(palette[k])}${n}</span><b>${N(b.members.filter(i=>s.values[i]===k).length)}</b>`).join('');
  $('nearTypes').innerHTML=kinds;
  const blank=b.ordered.filter(i=>!d.rgb[i]).length;
  $('nearKey').innerHTML=b.mode==='rgb'?`<p>${L('Projection Laminar des ARN spatiaux.','Laminar projection of spatial RNA.')} ${blank?dot('#8792a3')+' '+N(blank)+' / '+N(total+1)+' '+L('sans encodage','unencoded'):L('Toutes ces cellules sont encodées.','All selected cells are encoded.')}</p>`:
    b.mode==='type'?typeLegend:`<span>0</span><span class="ramp"></span><span>${N(Math.max(...c[b.mode]),2)}</span><small>${L('Échelle du champ · log(1 + valeur)','Field scale · log(1 + value)')}</small>`;
  $('nearKey').className=b.mode==='type'?'legend':b.mode==='rgb'?'':'nearScale';
  let q=`<div class="nmLabels"><span>${L('Mesure','Metric')}</span><span>${L('Centre','Center')}</span><span>${L('Médiane','Median')}</span></div>`;
  const metrics=[['n',rna],['act','ACTA2'],...proteins.map(([k,n])=>[k,markerName(n)])];
  if(b.gene&&b.gene!=='ACTA2')metrics.push(['geneLocal',b.gene]);
  if(b.mode.startsWith('Max.'))metrics.push([b.mode,hoodModes(f)[b.mode]]);
  q+=metrics.map(([key,n])=>`<button data-metric="${key}" aria-pressed="${b.mode===key}"><span>${n}</span><span>${nearValue(f,j,key)}</span><span>${middle(b.members.map(i=>c[key][i]))}</span></button>`).join('');
  $('nearMeasures').innerHTML=q;
  for(const el of $('nearMeasures').querySelectorAll('button'))el.onclick=()=>{
   hoodMode(f,el.dataset.metric);$('nearMeasures').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
  };
  $('nearRows').innerHTML=b.members.map(i=>`<button data-peer="${i}" aria-pressed="${i===b.pin}">${dot(s.color[i])}<span>#${c.id[i]}</span><span>${N(b.dist[i],1)} µm</span><b>${nearValue(f,i)}</b></button>`).join('')||`<p>${L('Aucun autre centre dans ce rayon.','No other centers within this radius.')}</p>`;
  for(const el of $('nearRows').children)if(el.matches('button')){
   const i=+el.dataset.peer;el.onclick=()=>pinNeighbor(i);el.onpointerenter=el.onfocus=()=>hoodMark(i);el.onpointerleave=el.onblur=()=>hoodMark(-1)
  }
  showStudy(f);hoodRead(f);$('fieldInfo').textContent=hoodModes(f)[b.mode];$('tip').hidden=true;
  f.p.el.dataset.neighbors=total;f.p.el.dataset.radius=r;f.p.el.dataset.metric=b.mode;
  const u=new URL(location);u.searchParams.set('neighbors',r);u.searchParams.set('metric',b.mode);u.searchParams.set('profile',b.rule);if(b.gene)u.searchParams.set('target',b.gene);history.replaceState(null,'',u)
 }
 function hoodRead(f){
  const b=f.hood,d=f.p.data,c=d.c,s=style(d),j=b.hover>=0?b.hover:b.pin;
  const row=(i,t)=>`<div>${dot(s.color[i])}<span>${t} #${c.id[i]}</span><strong>${nearValue(f,i)}</strong></div>`;
  $('openPinned').hidden=b.pin<0||b.pin===f.j||!b.members.includes(b.pin);
  if(!$('openPinned').hidden)$('openPinned').textContent=L('Isoler la cellule #','Isolate cell #')+c.id[b.pin]+L(' en 3D',' in 3D');
  $('nearReadout').innerHTML=row(f.j,L('Centre','Center'))+(j>=0&&j!==f.j?row(j,N(b.dist[j],1)+' µm ·'):`<p>${L('Survoler une voisine ou cliquer pour la repérer.','Hover over a neighbor or click to pin it.')}</p>`)
 }
 function hoodMark(i){
  if(!F?.hood)return;
  const b=F.hood;if(i===b.hover)return;
  $('nearRows').querySelector('.linked')?.classList.remove('linked');b.hover=i;
  $('nearRows').querySelector('[data-peer="'+i+'"]')?.classList.add('linked');hoodRead(F);request()
 }
 function pinNeighbor(i){
  const f=F,b=f.hood;
  b.pin=(b.pin===i||i===f.j)?-1:i;
  for(const el of $('nearRows').querySelectorAll('[data-peer]'))el.setAttribute('aria-pressed',+el.dataset.peer===b.pin);
  hoodRead(f);request()
 }
 function hoodHover(p,a,e){
  if(F.phase!=='ready')return;
  const b=F.hood,d=p.data,i=pick(p,...a),t=$('tip');
  if(i<0||b.position[i]>1){hoodMark(-1);t.hidden=true;return}
  hoodMark(i);
  t.textContent='#'+d.c.id[i]+' · '+(i===F.j?L('Centre','Center'):N(b.dist[i],2)+' µm')+' · '+hoodModes(F)[b.mode]+' · '+nearValue(F,i);
  t.hidden=false;t.style.left=clamp(e.clientX+15,4,innerWidth-246)+'px';t.style.top=clamp(e.clientY+18,4,innerHeight-t.offsetHeight-8)+'px'
 }
 function frameHood(f,kind,duration,all=false){
  if(F!==f||!f.hood)return;
  const b=f.hood,p=f.p,v=basis(p),c=p.data.c,back=kind==='out',t0=b.t,enter=kind==='in';
  cancelAnimationFrame(flight);f.spin=false;drag=null;
  const from={...cam,elevation:f.elevation},fit=.94*Math.min(v.w/width,v.h/height);
  const target=back?b.saved:{
   x:c.x[f.j],y:c.y[f.j],yaw:kind==='fit'?cam.yaw:b.flat?0:18,
   tilt:kind==='fit'?cam.tilt:b.flat?0:28,
   elevation:step,zoom:Math.min(v.w*.422,Math.max(28,v.h/2-61))/(fit*(b.extent+(b.flat?1:4)))
  };
  if(!back&&kind!=='fit')target.yaw+=360*Math.round((cam.yaw-target.yaw)/360);
  if(back)target.yaw+=360*Math.round((cam.yaw-target.yaw)/360);
  const animated=motionOK(),time=animated?duration:enter||back?130:0,start=performance.now();
  f.phase='neighborhood';p.el.dataset.phase=f.phase;
  if(!back){const u=new URL(location);u.searchParams.set('flat',+b.flat);history.replaceState(null,'',u)}
  toggle('nearFlat',b.flat);toggle('nearVolume',!b.flat);
  $('hoodZ').textContent=b.flat?L('Projection XY des contours de segmentation CosMx.','XY projection of CosMx segmentation outlines.'):sourceText+L(' Pas z ≈ 0,8 µm, sans exagération.',' z step ≈ 0.8 µm, no exaggeration.');
  $('hint').textContent=b.flat?L('Glisser pour déplacer · Échap pour revenir','Drag to pan · Esc to return'):L('Glisser pour tourner · Maj pour déplacer','Drag to rotate · Shift to pan');
  const tick=now=>{
   if(f!==F||b!==f.hood)return;
   const t=time?clamp((now-start)/time,0,1):1,curve=t*t*(3-2*t),u=animated?curve:t<1&&back?0:1;
   b.t=t0+((back?0:1)-t0)*curve;
   for(const k of ['x','y','tilt','yaw'])cam[k]=from[k]+(target[k]-from[k])*u;
   cam.zoom=from.zoom*(target.zoom/from.zoom)**u;f.elevation=from.elevation+(target.elevation-from.elevation)*u;
   if(t<1){request();flight=requestAnimationFrame(tick);return}
   f.phase='ready';p.el.dataset.phase=f.phase;b.t=back?0:1;
   if(back){
    f.hood=null;p.data.style=null;
    $('nearCard').remove();document.body.classList.remove('inHood');$('focusCard').hidden=false;
    $('side').scrollTop=b.scroll;$('tip').hidden=true;p.rna.style.opacity=1;
    delete p.el.dataset.neighbors;delete p.el.dataset.radius;delete p.el.dataset.metric;
    $('hint').textContent=L('Glisser pour tourner · Échap pour revenir','Drag to rotate · Esc to return');
    $('fieldInfo').textContent=p.key+' / '+f.id;
    const url=new URL(location);for(const k of ['metric','neighbors','profile','flat','target'])url.searchParams.delete(k);history.replaceState(null,'',url);
    p.glass.focus({preventScroll:true});if(all){leaveCell();return}
   }
   request()
  };
  tick(start)
 }
 function backToCell(all=false){
  if(!F?.hood)return;
  $('tip').hidden=true;frameHood(F,'out',all?410:940,all)
 }
 function hoodRNA(ctx,p,v){
  const d=p.data,b=F.hood;
  if(!b.bins){
   b.bins=[[],[],[],[]];
   for(let i=0;i<d.n;i++)if(d.id[i]&&b.position[d.ids[d.id[i]]]<=1)b.bins[d.code[i]>>6].push(i)
  }
  ctx.save();ctx.globalAlpha=.91;
  const r=clamp(v.sc*.086,.78,2.1);
  b.bins.forEach((ids,k)=>{
   ctx.fillStyle=compCol[k];ctx.beginPath();
   for(const i of ids){
    const [x,y]=v.project(d.x[i],d.y[i],((d.code[i]&63)-36.5)*v.relief);
    ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,2*pi)
   }
   ctx.fill()
  });
  ctx.restore()
 }
 function paintHood(ctx,p,v){
  const f=F,b=f.hood,d=p.data,c=d.c,t=b.t,j=f.j;
  if(t<.51)focusOverlay(p,v);else{p.labels.style.opacity=0;p.title.style.opacity=0}
  const a=clamp((t-.05)/.55,0,1);if(!a)return;
  ctx.save();
  const linked=b.hover>=0?b.hover:b.pin;
  const at=i=>v.project(c.x[i],c.y[i],zCell(d,i,v)[1]);
  const [x,y]=at(j),zref=f.mid*v.relief,mid=v.project(c.x[j],c.y[j],zref);
  // Project a physical XY disk in the center plane, independent of z and exaggeration.
  const circle=b.r*v.sc*(.16+.84*t);
  ctx.strokeStyle='#c2d9fe';ctx.lineWidth=1.35;ctx.globalAlpha=.84*a;
  ctx.setLineDash([6,5]);ctx.beginPath();ctx.ellipse(...mid,circle,Math.max(.01,circle*v.ct),0,0,pi*2);ctx.stroke();ctx.setLineDash([]);
  const outline=(i,ink,w)=>{
   const poly=contour(d,i,v,zCell(d,i,v)[1]);
   if(poly.length<3){const pt=at(i);ctx.beginPath();ctx.arc(...pt,5,0,pi*2)}
   else trace(ctx,poly);
   ctx.lineJoin='round';ctx.strokeStyle='#061325';ctx.lineWidth=w+2.6;ctx.stroke();ctx.lineWidth=w;ctx.strokeStyle=ink;ctx.stroke()
  };
  const dotAt=(u,w,r,ink)=>{
   ctx.beginPath();ctx.arc(u,w,r,0,pi*2);ctx.fillStyle=ink;ctx.fill();ctx.strokeStyle='#0a1626';ctx.lineWidth=1.4;ctx.stroke()
  };
  for(const i of b.members){
   const strength=clamp((t-.08-.42*b.position[i])/.34,0,1);if(!strength)continue;
   ctx.globalAlpha=strength*.9;
   const [u,w]=at(i);dotAt(u,w,clamp(1.35+v.sc*.12,1.5,3.2),'#f8fbff')
  }
  ctx.globalAlpha=a;outline(j,'#ffda78',3);
  if(linked>=0&&linked!==j){
   const [u,w]=at(linked);outline(linked,'#75edff',2.4);
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,w);ctx.lineWidth=1.7;ctx.strokeStyle='#bcf7ff';ctx.stroke();
   dotAt(u,w,4,'#9df4ff')
  }
  dotAt(x,y,4.7,'#ffda78');
  const chip=(text,u,w,ink,primary=false)=>{
   ctx.font=(primary?'600 ':'500 ')+(v.w<480?'12':'13')+'px system-ui';
   const len=ctx.measureText(text).width+18,left=clamp(u-len/2,6,v.w-len-6),top=clamp(w,5,v.h-32);
   ctx.fillStyle='rgba(8,16,28,.94)';ctx.beginPath();ctx.roundRect(left,top,len,26,5);ctx.fill();
   ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=ink;ctx.textBaseline='middle';ctx.fillText(text,left+9,top+13)
  };
  chip(hoodCaption(f),v.w/2,11,'#ffda78',true);
  if(linked>=0&&linked!==j)chip('#'+c.id[linked]+' · '+N(b.dist[linked],2)+' µm · '+nearValue(f,linked),v.w/2,v.h-37,'#a4f3ff');
  ctx.restore()
 }

 // Frozen study scores, keyed by field and original cell ID. Never infer missing scores.
function showStudy(f){
 const d=f.p.data,c=d.c,b=f.hood,j=f.j,id=f.id,k=f.p.key,r=b.r;
 const archive=forecasts.actView(k),result=archive?.scores[id],z=result?.zone;
 const eligibleRule=b.rule==='main'&&r===20;
 const fib=b.members.filter(i=>c[b.rule][i]===3);
 const pos=fib.filter(i=>c.act[i]>0);
 const obs=L('Observation','Observation'),title=L('Prédiction ACTA2','ACTA2 prediction');
 const model=[L('Contrôles','Controls'),L('+ RVB','+ RGB'),'+ 1 024 D'];
 const visit=(who,metric)=>'/3d/index.html'+url('',{...forecasts.params(false),color:f.saved.color,neighbors:20,metric,profile:'main',flat:+b.flat,relief:num('relief'),motion:+$('motion').checked})+'#'+k+'/'+who;
 const selected=b.mode==='geneLocal'?b.gene:b.mode;
 let body=`<div class="readHead"><h3>${title}</h3><a href="../etude-v1.html${url('')}#cxRestricted" target="_blank" rel="noopener" title="${L('Analyse de sensibilité, 57 champs','Sensitivity analysis, 57 fields')}">15C.8g ↳</a></div>
 <p class="observation"><b>${obs} · ${r} µm</b><br>${fib.length?L('Voisins de profil fibroblastique avec au moins un ARN ACTA2','Fibroblast-like neighbors with at least one ACTA2 transcript')+' <strong>'+pos.length+' / '+fib.length+'</strong>':L('Aucun voisin de profil fibroblastique.','No fibroblast-like neighbor.')}</p>`;
 const matching=eligibleRule&&result&&fib.length===result.nf&&pos.length===result.pos;
 if(!eligibleRule){
  body+=`<p>${L('Les scores de l’étude utilisent un rayon de 20 µm et la règle principale.','Study scores use a 20 µm radius and the main profile rule.')}</p><button id="protocol">${L('Revenir aux paramètres de l’étude','Restore study settings')}</button>`
 }else if(!result){
  const msg=!archive?L('Champ absent de l’analyse à 80 champs.','Field outside the 80-field analysis.'):
    c.main[j]!==1?L('Profil estimé « '+names[c.main[j]]+' ». Seuls les centres PanCK élevés ont été évalués.','Estimated profile “'+names[c.main[j]]+'”. Only PanCK-high centers were tested.'):
    !c.n[j]?L('Aucun ARN attribué au centre.','No RNA assigned to the center.'):
    L('Centre hors des régions de test retenues.','Center outside the retained test regions.');
  body+=`<p class="unscored"><strong>${L('Aucun score pour #','No score for #')}${id}.</strong> ${msg}</p>`
 }else if(!matching){
  body+=`<p>${L('Comptages différents des données de test. Scores masqués.','Counts differ from test data. Scores withheld.')}</p>`
 }else{
  const area=archive.zones[z],isPaired=result.pairs>0;
  body+=`<div class="studyMeta">${L('Zone','Region')} ${z} · ${L('fichier exclu','held-out file')} ${k.split('_')[0]}</div>
  <p class="hint">${runTitle(archive.config)}</p>
  <div class="forecast"><div><span>${L('Modèle','Model')}</span><span>${L('Score','Score')} #${id}</span><span>${L('Zone','Region')} ${z}</span></div>
  ${model.map((m,i)=>`<div><span>${m}</span><b>${(result.scores[i]>0?'+':'')+N(result.scores[i],3)}</b><span>${area.pairs?N(area.rates[i],1)+' %':'—'}</span></div>`).join('')}</div>
  <p>${L('Score de classement brut. Un score plus élevé indique une présence plus probable d’ACTA2 chez les voisins ciblés. Ces scores ne sont pas des probabilités.','Raw ranking score. Higher values favor ACTA2 presence among the target neighbors. Scores are not probabilities.')}</p>
  <p>${area.pairs?L('Pour la zone, part des paires bien classées sur '+area.pairs+(area.pairs===1?' paire':' paires')+'.','For this region, fraction ranked correctly out of '+area.pairs+(area.pairs===1?' pair':' pairs')+'.'):L('Aucune paire comparable dans cette zone.','No comparable pairs in this region.')}
  ${isPaired?L('Paires qui incluent ce centre — '+result.pairs+'.','Pairs including this center — '+result.pairs+'.'):L('Centre sans paire comparable.','Center has no matching pair.')}</p>`;
  body+=`<a class="visitCenter" href="${labField(true,k,z,archive.config)}">${L('Gain net de la zone','Regional net gain')} · ${z} ↳</a>`;
  if(!fib.length&&archive.config.fit==='restricted')body+=`<p class="unscored">${L('Hors du domaine d’apprentissage restreint. Aucun voisin de profil fibroblastique.','Outside the restricted training population. No fibroblast-like neighbors.')}</p>`;
  body+=`<p class="hint">${L('ACTA2 était présent dans les entrées de Laminar. Les résultats du contrôle masqué ne sont pas inclus.','Laminar inputs included ACTA2. Masked-control results are not included.')}</p>`
 }
 if(archive&&eligibleRule&&!result?.pairs){
  const ids=Object.keys(archive.scores).filter(i=>archive.scores[i].pairs).sort((a,e)=>b.dist[d.ids[a]]-b.dist[d.ids[e]]);
  const who=ids[0];
  if(who)body+=`<a class="visitCenter" href="${visit(who,'act')}">${L('Centre apparié le plus proche','Nearest matched center')} · #${who} ↳<small>${L('Zone','Region')} ${archive.scores[who].zone} · ${N(b.dist[d.ids[who]],1)} µm</small></a>`
 }
 $('studyResult').innerHTML=body;
 if($('protocol'))on('protocol',()=>{
  b.r=20;b.rule=f.profile='main';$('nearRule').value=b.rule;$('nearRadius').value=$('radius').value='20';
  updateHood(f);frameHood(f,'fit',420)
 });
 const data=['IGFBP7','CALD1'].map(g=>{
  const count=[0,0,0,0];
  for(const i of b.members)count[c[b.rule][i]]+=c[g][i];
  const pred=eligibleRule?window.neighborStudy?.[k]?.sources?.[id]?.[g]:null;
  const valid=pred&&pred[0].every((v,h)=>v===count[h]);
  return {g,count,pred:valid?pred:null}
 });
 $('localSources').innerHTML=`<h3>${L('Origine des ARN voisins','Neighbor RNA sources')}</h3>
 <p>${L('Transcrits attribués aux voisines, par profil estimé. Centre exclu.','Transcripts assigned to neighbors by estimated profile. Center excluded.')}</p>
 <div class="forecast sourceTable"><div><span>${L('Profil','Profile')}</span>${data.map(({g})=>`<button data-from="${g}" aria-pressed="${g===selected}">${g}</button>`).join('')}</div>
 ${names.map((name,i)=>`<div><span>${dot(palette[i])}${name}</span>${data.map(row=>`<b>${N(row.count[i])}</b>`).join('')}</div>`).join('')}</div>
 ${data.map(({g,pred})=>pred?`<p><b>${g}</b> · ${L('Profil dominant estimé par comptage','Leading profile estimated from counts')} — ${names[pred[1]]}. ${L('Centre et voisins ×10','Center and neighbors ×10')} — ${names[pred[3]]}. ${L('Centre seul ×10','Center only ×10')} — ${names[pred[4]]}. ${L('Centre seul ×1','Center only ×1')} — ${names[pred[2]]}.</p>`:'').join('')}
 <p class="hint">${L('À 20 µm, les vecteurs voisins sont pondérés par les transcrits observés du gène. ×1 et ×10 indiquent les multiplicateurs de régularisation.','At 20 µm, neighbor vectors are weighted by observed gene counts. ×1 and ×10 are regularization multipliers.')}</p>`;
 for(const el of $('localSources').querySelectorAll('[data-from]'))el.onclick=()=>hoodMode(f,el.dataset.from)
}


 // Camera presets use micrometres per viewport, not model resolutions.
 let travelling=0,splitOn=q.has('split')?q.get('split')==='1':(!q.has('color')&&map[initial].status==='encoded'),fraction=fnum('divider',.5,.03,.97);
 const availableSplit=()=>!F&&!cam.three&&!!$('showC').checked&&panes.every(p=>p.data?.rgb.some(Boolean));
 function stops(v){
  const fit=v.sc/cam.zoom;
  const full=fit,part=Math.min(1.95,full*1.72),niche=Math.min(2.6,part*1.6),cell=Math.max(3,Math.min(3.35,Math.min(v.w,v.h)/174)),tx=Math.max(10,Math.min(v.w,v.h)/53);
  return [full,Math.max(full*1.2,part),Math.max(full*1.4,niche),Math.max(full*1.7,cell),Math.max(full*2.7,tx)]
 }
 function syncScale(p,v){
  const st=stops(v);
  markLevel(st.slice(1).filter((s,i)=>v.sc>=Math.sqrt(s*st[i])).length);
  $('splitField').disabled=!availableSplit();
  toggle('splitField',splitOn&&availableSplit());
  const note=$('splitNote');
  note.hidden=availableSplit()&&!splitOn;
  const label=!availableSplit()?cam.three?L('Comparaison en 2D.','Comparison available in 2D.'):!$('showC').checked?L('Activer les cellules.','Turn on cells.'):L('Encodage Laminar indisponible pour ce champ.','No Laminar encoding for this field.'):L('À gauche, profils estimés. À droite, couleurs Laminar. Les ARN sont superposés à fort zoom.','Estimated profiles on the left. Laminar colors on the right. RNA appears at high zoom.');
  if(note.textContent!==label)note.textContent=label
 }
 function stopCamera(){cancelAnimationFrame(travelling);travelling=0}
 // Dans un amas, les transcrits se chargent champ par champ : celui que la
 // camera regarde. Les charger tous tiendrait plus de trois cents
 // megaoctets en tableaux types.
 let txEnCours=null;
 const CW=5472*.18,CH=3648*.18;
 function champRegarde(){
  if(!amas)return null;
  const dedans=amas.champs.find(f=>cam.x>=f.ox&&cam.x<f.ox+CW&&cam.y>=f.oy&&cam.y<f.oy+CH);
  if(dedans)return {f:dedans,dedans:true};
  // Les champs d'un amas laissent des vides : au centre de l'amas la camera
  // peut n'etre sur aucun. On la mene alors au plus proche.
  let best=amas.champs[0],d0=Infinity;
  for(const f of amas.champs){
   const d=(f.ox+CW/2-cam.x)**2+(f.oy+CH/2-cam.y)**2;
   if(d<d0){d0=d;best=f}
  }
  return {f:best,dedans:false}
 }
 // Appele a chaque fois que la camera se pose, et non au seul bouton : on
 // zoome a la molette aussi. Sans champ impose, on ne charge qu'une fois la
 // vue tenant dans la largeur d'un champ.
 function chargerTranscrits(impose){
  const p=panes[focus]||panes[0],d=p?.data;
  if(!amas||!d||!d.bases||!p.glass)return;
  if(!impose&&p.glass.clientWidth/basis(p).sc>CW)return;
  const f=impose||champRegarde()?.f;
  if(!f||txEnCours===f.key||d.txChamp===f.key)return;
  txEnCours=f.key;
  p.busy.textContent=L('Chargement des transcrits du champ ','Loading transcripts of field ')+f.key+'\u2026';
  const w=new Worker('decode.js');
  w.onerror=e=>{txEnCours=null;p.busy.textContent=L('Transcrits indisponibles','Transcripts unavailable')};
  w.onmessage=({data:r})=>{
   w.terminate();txEnCours=null;p.busy.textContent='';
   if(r.error||p.data!==d)return;
   Object.assign(d,{n:r.n,x:r.x,y:r.y,id:r.id,gene:r.gene,code:r.code,genes:r.genes,
    counts:r.counts,comp:r.comp,zcounts:r.zcounts,tiles:r.tiles,order:r.order,
    ids:r.ids,txChamp:r.txChamp});
   d.fams=d.genes.map(Fam.resolve);d.familyCounts=new Array(14).fill(0);
   d.fams.forEach((g,i)=>{g.color=parseInt(g.c.slice(1),16);d.familyCounts[g.k]+=d.counts[i]});
   d.zs=zValues(d);keys();layers();invalidate()
  };
  w.postMessage({txChamp:{key:f.key,ox:f.ox,oy:f.oy,tw:d.tw,th:d.th,base:d.bases[f.key]}})
 }
 function travelTo(i,target){
  if(F||!panes[focus]?.v)return;
  stopCamera();const p=panes[focus],v=basis(p),from={...cam};
  const scale=clamp((target?.scale??stops(v)[i])*cam.zoom/v.sc,.4,100),now=performance.now(),duration=motionOK()?Math.min(1100,380+190*Math.abs(Math.log(scale/cam.zoom))):0;
  const vise=i===4&&amas&&!target?champRegarde():null;
  if(i===4&&amas)chargerTranscrits(vise?vise.f:champRegarde()?.f);
  const x=i?clamp(vise&&!vise.dedans?vise.f.ox+CW/2:target?.x??cam.x,0,width):width/2,y=i?clamp(vise&&!vise.dedans?vise.f.oy+CH/2:target?.y??cam.y,0,height):height/2;
  if(i===4){$('showT').checked=true;if(!$('showC').checked)$('showC').checked=true}
  else if(i===3){$('showC').checked=true}
  const tick=t=>{
   const u=duration?clamp((t-now)/duration,0,1):1,curve=u*u*(3-2*u);
   cam.zoom=from.zoom*(scale/from.zoom)**curve;
   cam.x=from.x+(x-from.x)*curve;cam.y=from.y+(y-from.y)*curve;
   request();
   if(u<1)travelling=requestAnimationFrame(tick);
   else{travelling=0;persist()}
  };
  tick(now)
 }
 for(const button of stage.querySelectorAll('[data-level]'))button.onclick=()=>travelTo(+button.dataset.level);
 if(splitOn&&map[initial].status==='encoded')$('cellMode').value='rgb';
 prepareSide();
 const forecasts=predictionPanel({
  key:()=>panes[focus]?.key||fields[0],
  update:()=>{updateLabels();request();persist()},repaint:request,
  frameRegion:z=>{
   const p=panes[focus];if(!p?.v)return;
   if(!z){travelTo(0);return}
   const v=basis(p);
   travelTo(3,{x:(z.x+z.x1)/2,y:(z.y+z.y1)/2,scale:Math.min(v.w,v.h)/(cam.three?235:198)})
  },
  activate:reset=>{
   if(tool!=='browse')use('browse');
   picked=null;$('tip').hidden=true;
   if(reset||tab!=='view')showTab('view')
  },
  locate:item=>{
   const d=current(),j=d?.ids[item.id];if(!(j>=0))return;
   travelTo(3,{x:d.c.x[j],y:d.c.y[j]})
  },
  neighborhoodSource:()=>{
   const d=current(),c=d.c;
   return {xenium:false,x:c.x,y:c.y,width,height,sign:-1,idAt:j=>c.id[j],index:id=>d.ids[id],
    profile:j=>names[c.main[j]],isFib:j=>c.main[j]===3,activity:j=>c.act[j],transcripts:j=>c.n[j],
    colors:j=>({profile:palette[c.main[j]],rgb:d.rgb[j]}),
    vertices:j=>{
     const path=[];for(let i=d.off[j];i<d.off[j+1];i++)path.push([d.xy[i*2],d.xy[i*2+1]]);
     return path
    }}
  },
  saveCamera:()=>({...cam}),
  restoreCamera:state=>{
   stopCamera();Object.assign(cam,state);$('autoTilt').checked=cam.auto;
   if(!F)animate()
  },
  framePairs:ids=>{
   const p=panes[focus],d=p.data;if(!d)return;
   const v=basis(p),extent=pairExtent(ids,(id,add)=>{
    const j=d.ids[id];if(!(j>=0))return;
    for(let i=d.off[j];i<d.off[j+1];i++)add(d.xy[2*i],d.xy[2*i+1])
   },v.w,v.h);
   if(!extent)return;
   if(cam.three){
    // Use a conservative span to keep the full comparison visible after rotation.
    const dist=Math.max(...ids.map(id=>Math.hypot(d.c.x[d.ids[id]]-extent.x,d.c.y[d.ids[id]]-extent.y)));
    extent.scale=Math.min(extent.scale,Math.max(28,Math.min(v.w,v.h)-90)/(2*dist+48))
   }
   travelTo(3,extent)
  },
  inspect:(item,near=false)=>{
   const p=panes[focus],j=p.data?.ids[item.id];if(!(j>=0))return;
   isolate(p,j);
   if(F&&near){F.openHood=true;F.profile='main';$('radius').value='20';F.param=item.topic==='ACTA2'?'act':item.topic}
  }
 });
 on('splitField',()=>{
  if(!availableSplit())return;
  splitOn=!splitOn;
  if(splitOn){$('cellMode').value='rgb';keys()}
  invalidate()
 });
 function prepareSide(){
  const view=$('view'),n=$('minimap'),c=$('cellMode').closest('label'),rule=$('rule').closest('label'),note=rule.nextElementSibling;
  n.after(c,$('cellKey'));
  $('cellKey').insertAdjacentHTML('afterend',splitButton());
  $('splitNote').after(rule,note);
  const target=$('txMode').closest('label');
  target.after($('geneUI'),$('lod'),$('txKey'));
  barIcons()
 }


 // EXTENSIONS
 const ro=new ResizeObserver(()=>request());ro.observe($('panes'));
 viewer={redraw:request,refresh:()=>{panes.forEach((p,i)=>{if(!F&&p.data&&map[p.key].status==='encoded'&&!p.data.rgb.some(Boolean))load(i,p.key)});$('choose').innerHTML=allChoices(labelField,amas?amas.nom:fields[0]);$('other').innerHTML=`<option value="">${cmp}…</option>`+optionsChamp(labelField(),fields[1]||'')}};
 open();showTab('view');updateLabels();
}

