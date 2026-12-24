window.startPeople = function(){
 const strip=document.getElementById('people-strip');
 if(!strip)return;
 const view=strip.querySelector('#people-view'),track=strip.querySelector('#people-track');
 const cards=Array.from(track.children),N=cards.length;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const mod=x=>((x%N)+N)%N;
 let position=0,frame=0,last=0,shown=2,width=1,visible=false,drag=null,blockClick=false,keyboard=false,slide=null;
 function draw(x){
   position=mod(x);
   const first=Math.floor(position),fraction=position-first;
   // Recycle a card only when it has completely crossed the edge.
   if(track.firstElementChild!==cards[first]){
     if(track.lastElementChild===cards[first])track.prepend(cards[first]);
     else track.append(track.firstElementChild);
   }
   for(let j=0;j<N;j++){
     const card=cards[(first+j)%N];
     card.style.transform='translate3d('+(-100*fraction)+'%,0,0)';
     const outside=j-fraction>=shown;
     if(card.inert!==outside)card.inert=outside;
   }
 }
 function update(){
   cancelAnimationFrame(frame);frame=0;last=0;
   if(visible&&!document.hidden&&!drag&&(slide||(!motion.matches&&!keyboard)))frame=requestAnimationFrame(tick);
 }
 function tick(t){
   frame=0;
   if(slide){
     const u=Math.min(1,Math.max(0,(t-slide.t)/420));
     draw(slide.from+slide.delta*(1-(1-u)**3));
     if(u===1)slide=null;
   }else{
     // Constant speed in CSS pixels. A background tab never catches up in one jump.
     const dt=last?Math.min(64,t-last):0;
     draw(position+dt*Math.min(30,width/17)/(1000*width));
   }
   last=t;
   if(slide||(!keyboard&&!motion.matches))frame=requestAnimationFrame(tick);
 }
 function go(to){
   if(motion.matches){slide=null;draw(to)}
   else slide={from:position,delta:to-position,t:performance.now()};
   update();
 }
 strip.addEventListener('keydown',e=>{
   if(drag||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   keyboard=true;
   strip.focus({preventScroll:true});
   const from=slide?slide.from+slide.delta:position;
   if(e.key==='Home'||e.key==='End')go(e.key==='Home'?0:N-1);
   else go(Math.round(from)+(e.key==='ArrowRight'?1:-1));
 });
 strip.addEventListener('focusin',e=>{
   if(drag||!e.target.matches(':focus-visible'))return;
   if(keyboard)return;
   keyboard=true;slide=null;
   const card=e.target.closest('[data-person]');
   draw(card?cards.indexOf(card):Math.round(position));
   update();
 });
 strip.addEventListener('focusout',()=>requestAnimationFrame(()=>{
   if(!strip.contains(document.activeElement)){keyboard=false;update()}
 }));
 view.addEventListener('dragstart',e=>e.preventDefault());
 view.addEventListener('pointerdown',e=>{
   if(drag||!e.isPrimary||e.button!==0)return;
   keyboard=false;slide=null;blockClick=false;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:position,active:false};
   update();
 });
 view.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.active){
     if(Math.abs(dx)<5||Math.abs(dx)<Math.abs(dy))return;
     drag.active=true;view.dataset.moving='';
     view.setPointerCapture(e.pointerId);
   }
   e.preventDefault();
   draw(drag.origin-dx/width);
 });
 function release(e){
   if(!drag||drag.id!==e.pointerId)return;
   const d=drag;drag=null;delete view.dataset.moving;
   if(d.active){
     blockClick=true;
     if(view.hasPointerCapture(e.pointerId))view.releasePointerCapture(e.pointerId);
     if(view.contains(document.activeElement))document.activeElement.blur();
   }
   update();
 }
 window.addEventListener('pointerup',release);
 window.addEventListener('pointercancel',release);
 view.addEventListener('lostpointercapture',e=>{if(e.target===view)release(e)});
 window.addEventListener('blur',()=>{if(drag)release({pointerId:drag.id})});
 view.addEventListener('click',e=>{
   if(blockClick&&e.detail){blockClick=false;e.preventDefault();e.stopImmediatePropagation()}
 },true);
 view.addEventListener('wheel',e=>{
   if(e.ctrlKey||drag||(!e.shiftKey&&Math.abs(e.deltaX)<=Math.abs(e.deltaY)))return;
   const dx=e.deltaX||e.deltaY;
   if(!dx)return;
   e.preventDefault();
   slide=null;keyboard=false;
   draw(position+dx*(e.deltaMode===1?16:e.deltaMode===2?width:1)/width);
   update();
 },{passive:false});
 document.addEventListener('visibilitychange',update);
 motion.addEventListener('change',()=>{slide=null;update()});
 function measure(){
   width=Math.max(1,cards[0].getBoundingClientRect().width);
   shown=Number(getComputedStyle(strip).getPropertyValue('--shown'));
   draw(position);
 }
 new ResizeObserver(measure).observe(view);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(view);
 measure();
};
