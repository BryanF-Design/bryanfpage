/* Montaje aislado del teléfono. No toca el scroll, el foco ni los enlaces de la página. */
const scope = globalThis;
const clamp=x=>Math.max(-1,Math.min(1,x));
const queue=new Map();
function load(src){
 if(!queue.has(src))queue.set(src,new Promise((ok,no)=>{
   const tag=document.createElement('script');
   tag.async=true;tag.src=src;tag.onload=ok;tag.onerror=()=>{queue.delete(src);no(Error('Sin módulo local'))};
   document.head.appendChild(tag);
 }));
 return queue.get(src);
}
export function mount(root,opts={}){
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const dom=document.documentElement, glass=root.querySelector('.bf3-glass'), plate=root.querySelector('.bf3-plate');
 const aborter=new AbortController(), events={passive:true,signal:aborter.signal};
 const scriptBase=opts.base||'motor/', key=opts.key||'bfd-intro-seen';
 const uri=new URLSearchParams(location.search);
 const nav=performance.getEntriesByType?.('navigation')?.[0];
 const saving=()=>!!navigator.connection?.saveData;
 const limited=()=>motion.matches||dom.classList.contains('a11y-reduce-motion')||saving();
 let canvas=root.querySelector('canvas'),mode=root.dataset.mode||'a';
 let visible=true,paused=!!opts.still,dead=false,broken=false,reduced=false;
 let gpu=null,warming=false,job=0,raf=0,epoch=0,last=0,finishTimer=0,open=false,openSince=0;
 let goalX=0,goalY=0,x=0,y=0,shifted=0,dir=1,slows=0,budget=1;
 let blocked=dom.classList.contains('menu-open');
 const available=()=>!dead&&!reduced&&visible&&!document.hidden&&!blocked;
 function report(){
   opts.onState?.({mode,reduced,locked:limited(),open,engine:root.dataset.render||'plate',failed:broken});
 }
 function poseCSS(p){
   let [rx,ry,rz,X,Y,Z]=p;
   return 'perspective(175.595238cqw) translate3d('+[X,-Y,Z].map(v=>(v*100/6.72).toFixed(6)+'cqw').join(',')+') rotateZ('+(-rz)+'rad) rotateY('+ry+'rad) rotateX('+(-rx)+'rad) translateZ(1.994048cqw)';
 }
 function fit(){
   if(!gpu)return;
   const width=root.clientWidth,narrow=matchMedia('(max-width:820px)').matches;
   const target=Math.round(Math.min(narrow?748:1216,width*Math.min(narrow?1.8:1.68,Math.max(1.36,devicePixelRatio)))*budget/6)*6;
   if(target>5 && target!==canvas.width){canvas.width=target; canvas.height=target*5/6}
 }
 function request(){if(!raf&&gpu&&!warming&&available())raf=requestAnimationFrame(frame)}
 function stop(){
   cancelAnimationFrame(raf);raf=0;last=0;x=0;y=0;goalX=0;goalY=0;shifted=0;
   delete root.dataset.render;glass.style.removeProperty('transform');
 }
 function off(){
   stop();job++;warming=false;
   if(gpu){gpu.dispose();gpu=null}
 }
 function fallback(){
   off();broken=true;report();
 }
 function frame(now){
   raf=0;
   if(!available()||!gpu)return;
   // Tras un cuadro tardío, el resorte vuelve a la pose actual sin prolongar la cola del gesto.
   const d=last?Math.max(1,Math.min(620,now-last)):16.67;
   if(last && d>36)slows++;else slows=Math.max(0,slows-1);
   if(slows>=6){
     if(budget<.75){fallback();return}
     budget=.72;slows=0;fit();
   }
   last=now;
   const a=1-Math.exp(-d/67);
   x+=(goalX-x)*a;y+=(goalY-y)*a;
   if(Math.abs(x-goalX)<.0009)x=goalX;if(Math.abs(y-goalY)<.0009)y=goalY;
   const duration=mode==='b'?1020:880;
   const t=open?Math.min(1,Math.max(0,(now-openSince)/duration)):1;
   const p=shifted?Math.min(1,Math.max(0,(now-shifted)/680)):1;
   const intro=1-(1-t)**3;
   try{
     const matrix=gpu.draw(x,y,intro,dir*Math.sin(p*Math.PI)**2,p<1?p:t);
     if(!matrix){fallback();return}
     glass.style.transform=poseCSS(matrix);
     if(root.dataset.render!=='gl'){root.dataset.render='gl';report()}
   }catch(e){fallback();return}
   if(x!==goalX||y!==goalY||t<1||p<1)request();else last=0;
 }
 function warm(){
   if(!available()||warming||broken||gpu)return;
   if(!window.WebGL2RenderingContext||!window.CSS?.supports('width','1cqw')){fallback();return}
   warming=true;const my=++job;
   const ok=()=>my===job&&available();
   const scripts=(scope.BFGeometry&&scope.BFStudio)?Promise.resolve():Promise.all([load(scriptBase+'modelo.js'),load(scriptBase+'estudio.js')]);
   scripts.then(()=>{
     if(!ok()){if(my===job)warming=false;return}
     gpu=scope.BFStudio.create(canvas,mode);
     fit();epoch=performance.now();
     function waitForShader(){
       if(!ok()){if(my===job)off();return}
       try{
         if(gpu.isReady()){warming=false;request();return}
         if(performance.now()-epoch>1500){fallback();return}
         requestAnimationFrame(waitForShader);
       }catch(e){fallback()}
     }
     waitForShader();
   }).catch(()=>{if(my===job)fallback()});
 }
 function finish(){
   if(!open)return;
   clearTimeout(finishTimer);open=false;root.removeAttribute('data-open');request();report();
 }
 function deactive(){finish();off();report()}
 function preferences(){
   const next=limited()||mode==='c'||paused;
   const menu=dom.classList.contains('menu-open');
   const changed=next!==reduced||menu!==blocked;
   reduced=next;blocked=menu;
   root.toggleAttribute('data-still',reduced);
   if(changed&&(!available()))deactive();else report();
 }
 function play(replay=false){
   if(!available())return false;
   finish();
   if(replay){warm();root.getBoundingClientRect()}
   openSince=performance.now();open=true;root.setAttribute('data-open','');
   finishTimer=setTimeout(finish,mode==='b'?1020:880);
   request();report();return true;
 }
 function enter(){
   if(dead||!available()||location.hash||uri.has('plan')||uri.get('intro')==='0'||nav?.type==='back_forward')return;
   const replay=uri.get('intro')==='1';
   if(!replay){
     if(performance.now()>1400)return;
     try{if(sessionStorage.getItem(key))return}catch{}
   }
   if(play(replay)){try{sessionStorage.setItem(key,'1')}catch{}}
 }
 function aim(u=0,v=0){
   if(!available())return;
   goalX=clamp(u);goalY=clamp(v);
   if(!goalX&&!goalY&&!gpu)return;
   if(!gpu)warm();if(!warming)request();
 }
 function advance(n,manual=true){
   // El carrusel automático solo cambia la imagen. No reactiva la cámara tras una interacción.
   if(!available()||!manual)return;
   finish();dir=Math.sign(n)||1;shifted=performance.now();
   if(!gpu)warm();if(!warming)request();
 }
 function modeChange(id){
   if(!['a','b','c'].includes(id)||id===mode)return;
   deactive();mode=id;broken=false;budget=1;slows=0;
   root.dataset.mode=mode;preferences();
 }
 function bindCanvas(){
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{signal:events.signal});
   canvas.addEventListener('webglcontextrestored',()=>{broken=false;report() },events);
 }
 bindCanvas();
 const observer=new MutationObserver(preferences);
 observer.observe(dom,{attributes:true,attributeFilter:['class']});
 const io='IntersectionObserver' in scope?new IntersectionObserver(([e])=>{
   visible=e.isIntersecting;if(!visible)deactive();
 },{threshold:0}):null;
 io?.observe(root);
 const size='ResizeObserver' in scope?new ResizeObserver(()=>{fit();if(!warming)request()}):null;
 size?.observe(root);
 motion.addEventListener?.('change',preferences,events);navigator.connection?.addEventListener?.('change',preferences,events);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)deactive()},events);
 for(const name of ['wheel','touchmove','keydown','pointerdown','hashchange','scroll'])scope.addEventListener(name,finish,{...events,capture:true});
 scope.addEventListener('pagehide',deactive,events);
 plate.addEventListener('error',()=>root.setAttribute('data-bare',''),events);
 plate.addEventListener('load',()=>root.removeAttribute('data-bare'),events);
 if(plate.complete&&!plate.naturalWidth)root.setAttribute('data-bare','');
 preferences();
 return {
   enter,aim,advance,warm,finish,play:()=>play(true),mode:modeChange,
   still(enabled){paused=!!enabled;preferences()},
   dispose(){dead=true;aborter.abort();io?.disconnect();size?.disconnect();observer.disconnect();finish();off()},
 };
}
