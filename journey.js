'use strict';
(() => {
 const data=window.SELIGER_HOUSES;
 if(!Array.isArray(data)||!data.length)return;
 const $=s=>document.querySelector(s), chapters=$('#chapters'), fan=$('#fan'), room=$('#fan-room'), land=$('#landscape');
 const deviceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const motion={get matches(){return deviceMotion.matches&&!document.documentElement.classList.contains('allow-motion');}};
 const fine=window.matchMedia('(hover: hover) and (pointer: fine)');
 const capable=typeof IntersectionObserver==='function';
 const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const suffix=(n)=>esc(n.slug);
 const photo=(s,i)=>'media/'+encodeURIComponent(s.pictures[i]);
 const writing=s=>'media/sign-'+encodeURIComponent(s.slug)+'.png';
 const options=$('#house');
 options.replaceChildren(new Option('Выберите дом',''),...data.map(s=>new Option(s.name,s.slug)));
 const slides=s=>s.pictures.map((_,j)=>`<img class="gallery-shot ${j?'inside':''}" src="${photo(s,j)}" alt="" ${j?'loading="lazy" decoding="async"':''} data-shot="${j}" aria-hidden="${j!==0}">`).join('');
 const galleryTools=()=>`<div class="gallery-switch" hidden><button type="button" class="gallery-step" data-dir="-1" aria-label="Предыдущий кадр">‹</button><span class="gallery-count" aria-live="polite"></span><button type="button" class="gallery-step" data-dir="1" aria-label="Следующий кадр">›</button></div>`;
 chapters.innerHTML=data.map((s,i)=>`<section class="chapter ${i?'':'is-current'+(motion.matches?'':' waiting')}" ${i?'inert aria-hidden="true"':''} aria-labelledby="name-${suffix(s)}" style="--crop:${['62%','63%','68%'][i%3]}">
 <div class="chapter-visual" aria-hidden="true">${slides(s)}</div>
 <div class="chapter-shade"></div>
 <div class="chapter-content"><div class="chapter-copy">
  <p class="story-label">${esc(s.place)}</p>
  <h2 class="chapter-name" id="name-${suffix(s)}"><span class="journey-sr">${esc(s.name)}</span><span class="pen-face" aria-hidden="true"><img src="${writing(s)}" alt=""><canvas width="420" height="150" hidden></canvas></span></h2>
  <p class="chapter-note">${esc(s.intro)}</p>
  <p class="chapter-rate">от ${esc(s.rate)} ₽ / ночь <small>демо-цена</small></p>
  <div class="chapter-actions"><button class="journey-btn soft peek" type="button" aria-expanded="false">Заглянуть внутрь</button><a class="journey-btn" href="#booking" data-house="${suffix(s)}">Оставить заявку</a></div>
  ${galleryTools()}
 </div></div></section>`).join('')+`<div class="deck-nav"><button type="button" data-deck="-1">Предыдущий дом</button><button type="button" data-deck="1">Следующий дом</button></div>`;
 const houses=[...chapters.querySelectorAll('.chapter')];
 const prev=chapters.querySelector('[data-deck="-1"]'), next=chapters.querySelector('[data-deck="1"]');
 const announce=document.createElement('span');
 announce.className='journey-sr';announce.setAttribute('aria-live','polite');chapters.querySelector('.deck-nav').append(announce);
 const panels=[...land.querySelectorAll(':scope > section')];
 const footer=land.querySelector('.footer');
 panels.forEach((panel,i)=>{
   const view=document.createElement('div');view.className='scene-scroll';view.tabIndex=0;
   view.setAttribute('aria-label','Прокрутка раздела');
   const wrap=document.createElement('div');wrap.className='scene-wrap';
   wrap.append(...panel.childNodes);
   if(panel.id==='booking')wrap.append(footer);
   panel.classList.add('chapter','editorial-scene');panel.classList.remove('shell');
   panel.setAttribute('aria-hidden','true');panel.inert=true;
   view.append(wrap);panel.append(view);chapters.insertBefore(panel,prev.parentElement);
 });
 land.hidden=true;
 const scenes=[...houses,...panels];
 document.documentElement.classList.add('film-deck');
 houses.forEach(s=>s.querySelector('.pen-face img').decode().catch(()=>{}));
 const canvasMask=document.createElement('canvas');
 canvasMask.width=420;canvasMask.height=150;
 const brush=canvasMask.getContext('2d');
 function trace(scene,s,progress){
   const image=scene.querySelector('.pen-face img'), target=scene.querySelector('canvas'), ctx=target.getContext('2d');
   if(!ctx||!brush)return;
   ctx.clearRect(0,0,420,150);
   ctx.globalCompositeOperation='source-over';ctx.drawImage(image,0,0);
   if(progress>=1)return;
   brush.clearRect(0,0,420,150);brush.strokeStyle='#fff';brush.lineWidth=24;brush.lineCap='round';brush.lineJoin='round';
   let len=s.paths.reduce((all,path)=>all+path.slice(1).reduce((a,p,i)=>a+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0),0)*progress;
   for(const path of s.paths){
    if(len<=0)break;
    brush.beginPath();brush.moveTo(...path[0]);
    for(let i=1;i<path.length && len>0;i++){
      const [x,y]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-y),q=Math.min(1,len/d);
      brush.lineTo(x+(u-x)*q,y+(v-y)*q);len-=d;
    }
    brush.stroke();
   }
   ctx.globalCompositeOperation='destination-in';ctx.drawImage(canvasMask,0,0);ctx.globalCompositeOperation='source-over';
 }
 const resetGallery=new Map();
 function gallery(root,media){
   const frames=[...media.querySelectorAll('[data-shot]')], toggle=root.querySelector('.peek'), toolbar=root.querySelector('.gallery-switch');
   const counter=toolbar.querySelector('.gallery-count');
   const bg=(key,img)=>media.style.setProperty(key,'url("'+img.getAttribute('src')+'")');
   bg('--active-photo',frames[0]);bg('--hover-photo',frames[1]);
   let frame=0, pending=0;
   function show(i){
     delete media.dataset.preview;
     const token=++pending, target=frames[i]; target.loading='eager';
     const apply=()=>{
       if(token!==pending)return;
       frame=i;media.dataset.frame=String(i);bg('--active-photo',target);
       frames.forEach((f,j)=>f.setAttribute('aria-hidden',String(i!==j)));
       toggle.setAttribute('aria-expanded',String(i>0));toggle.textContent=i?'Показать фасад':'Заглянуть внутрь';
       toolbar.hidden=i===0;counter.textContent=i?`Интерьер ${i} / ${frames.length-1}`:'';
     };
     if(!i||(target.complete&&target.naturalWidth))apply();
     else target.decode().then(apply).catch(()=>{counter.textContent='Фото не загрузилось';});
   }
   toggle.addEventListener('click',()=>show(frame?0:1));
   toolbar.addEventListener('click',e=>{
     const b=e.target.closest('[data-dir]');if(!b)return;
     show(1+(frame-1+Number(b.dataset.dir)+frames.length-1)%(frames.length-1));
   });
   frames.slice(1).forEach(f=>{f.loading='eager';});
   const hover=root.classList.contains('chapter')?root:media;
   let peekSerial=0;
   const stop=()=>{peekSerial++;delete media.dataset.preview;};
   const preview=(e)=>{
     if(!fine.matches||motion.matches||e.pointerType!=='mouse'||frame!==0||e.target.closest('button,a,.chapter-copy')){stop();return;}
     if(media.dataset.preview)return;
     const token=++peekSerial;
     if(frames[1].complete&&frames[1].naturalWidth)media.dataset.preview='1';
     else frames[1].decode().then(()=>{if(token===peekSerial)media.dataset.preview='1';}).catch(()=>{});
   };
   hover.addEventListener(root.classList.contains('chapter')?'pointermove':'pointerenter',preview,{passive:true});
   hover.addEventListener('pointerleave',stop,{passive:true});
   toggle.addEventListener('click',stop);

   return ()=>show(0);
 }
 function drift(el){
   el.addEventListener('pointermove',ev=>{
     if(!fine.matches||motion.matches||ev.pointerType!=='mouse'||ev.target.closest('button,a'))return;
     const r=el.getBoundingClientRect();
     el.style.setProperty('--mx',((.5-clamp((ev.clientX-r.left)/r.width))*22).toFixed(2)+'px');
     el.style.setProperty('--my',((.5-clamp((ev.clientY-r.top)/r.height))*16).toFixed(2)+'px');
   },{passive:true});
   el.addEventListener('pointerleave',()=>{el.style.setProperty('--mx','0px');el.style.setProperty('--my','0px');});
 }
 houses.forEach(s=>{resetGallery.set(s,gallery(s,s.querySelector('.chapter-visual')));drift(s);});
 const sectionNames=['О месте','Три дома, три настроения','Дорога к озеру','Заявка'];
 let active=0,generation=0,introTimer=0,leaveTimer=0,wheelQuiet=0,gesture=null,touch=null;
 const currentScroll=()=>scenes[active].querySelector('.scene-scroll');
 function cancelTitle(){
   generation++;clearTimeout(introTimer);
   houses.forEach(s=>{s.classList.remove('waiting','playing','soft-ink');s.querySelector('canvas').hidden=true;s.querySelector('.pen-face img').hidden=false;});
 }
 function play(){
   if(active>=houses.length)return;
   const token=generation,index=active,scene=houses[index];
   if(motion.matches){scene.classList.remove('waiting');return;}
   const img=scene.querySelector('.pen-face img'),canvas=scene.querySelector('canvas');
   function reveal(ink){
     if(token!==generation||!scene.classList.contains('waiting'))return;
     clearTimeout(introTimer);scene.classList.remove('waiting');scene.classList.add('playing');
     if(!ink||!canvas.getContext('2d')){scene.classList.add('soft-ink');return;}
     img.hidden=true;canvas.hidden=false;
     const start=performance.now();
     const tick=now=>{
       if(generation!==token)return;
       const pct=clamp((now-start)/990);
       if(pct>=1||motion.matches){canvas.hidden=true;img.hidden=false;return;}
       trace(scene,data[index],pct);requestAnimationFrame(tick);
     };
     requestAnimationFrame(tick);
   }
   introTimer=setTimeout(()=>reveal(false),1600);
   setTimeout(()=>reveal(img.complete&&img.naturalWidth>0),active===0?215:730);
 }
 function edges(){
   const el=currentScroll();if(!el)return {up:true,down:true};
   return {up:el.scrollTop<=2,down:el.scrollTop+el.clientHeight>=el.scrollHeight-2};
 }
 function fit(){
   const el=currentScroll();
   if(el)el.classList.toggle('has-overflow',el.scrollHeight-el.clientHeight>3);
 }
 function setDeck(i,{resumeBottom=false,jump=false}={}){
   if(i<0||i>=scenes.length)return;
   const old=scenes[active],dest=scenes[i];
   if(i===active&&!jump)return;
   const focusInOld=old.contains(document.activeElement);
   if(focusInOld)$('#page-header .brand').focus({preventScroll:true});
   cancelTitle();clearTimeout(leaveTimer);
   scenes.forEach(s=>s.classList.remove('is-leaving'));
   if(dest!==old){
     if(!motion.matches)old.classList.add('is-leaving');
     old.classList.remove('is-current');old.inert=true;old.setAttribute('aria-hidden','true');
   }
   active=i;resetGallery.get(dest)?.();dest.classList.add('is-current');dest.inert=false;dest.removeAttribute('aria-hidden');
   leaveTimer=setTimeout(()=>old.classList.remove('is-leaving'),920);
   const inner=currentScroll();
   if(inner){inner.scrollTop=resumeBottom?inner.scrollHeight:0;fit();}
   prev.hidden=i===0;next.hidden=i===scenes.length-1;
   prev.textContent=i<houses.length?'Предыдущий дом':'Назад';
   next.textContent=i<houses.length-1?'Следующий дом':i===houses.length-1?'Дальше к озеру':'Дальше';
   announce.textContent=data[i]?.name??sectionNames[i-houses.length];
   document.querySelectorAll('#page-header nav a').forEach(a=>{
     if(a.hash==='#'+dest.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
   });
   if(i<houses.length&&!motion.matches)dest.classList.add('waiting');
   if(i<houses.length)play();
 }
 function step(dir){setDeck(active+dir,{resumeBottom:dir<0});}
 prev.hidden=true;
 chapters.querySelector('.deck-nav').addEventListener('click',e=>{const b=e.target.closest('[data-deck]');if(b)step(Number(b.dataset.deck));});
 window.addEventListener('wheel',e=>{
   if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY||e.target.closest('select'))return;
   e.preventDefault();
   const dir=Math.sign(e.deltaY), key=dir<0?'up':'down', inner=currentScroll();
   if(!gesture||(dir!==gesture.dir&&Math.abs(e.deltaY)>12))gesture={dir,advance:edges()[key],done:false};
   clearTimeout(wheelQuiet);wheelQuiet=setTimeout(()=>{gesture=null;},235);
   if(gesture.done)return;
   if(gesture.advance&&edges()[key]){gesture.done=true;step(dir);return;}
   if(inner)inner.scrollTop+=e.deltaY*(e.deltaMode===1?17:e.deltaMode===2?inner.clientHeight:1);
 },{passive:false});
 chapters.addEventListener('touchstart',e=>{
   if(e.touches.length!==1||e.target.closest('input,select,textarea')){touch=null;return;}
   const a=e.touches[0];touch={x:a.clientX,y:a.clientY,edges:edges()};
 },{passive:true});
 function swivel(e,p){const dy=p.y-e.clientY;return Math.abs(dy)>Math.abs(p.x-e.clientX)*1.25?dy:0;}
 chapters.addEventListener('touchmove',e=>{
   if(!touch||e.touches.length!==1)return;
   const dy=swivel(e.touches[0],touch);
   if(Math.abs(dy)>7&&touch.edges[dy>0?'down':'up']&&e.cancelable)e.preventDefault();
 },{passive:false});
 chapters.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
 chapters.addEventListener('touchend',e=>{
   if(!touch)return;
   const p=touch;touch=null;
   const a=e.changedTouches[0];if(!a)return;
   const dy=swivel(a,p);
   if(Math.abs(dy)>=45&&p.edges[dy>0?'down':'up'])step(Math.sign(dy));
 },{passive:true});
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,select,textarea'))return;
   if(e.key===' '&&e.target.closest('button,a'))return;
   const down=['ArrowDown','PageDown'].includes(e.key)||(e.key===' '&&!e.shiftKey);
   const up=['ArrowUp','PageUp'].includes(e.key)||(e.key===' '&&e.shiftKey);
   if(!down&&!up)return;
   e.preventDefault();
   if(edges()[down?'down':'up']){if(!e.repeat)step(down?1:-1);}
   else currentScroll().scrollBy({top:(down?1:-1)*(e.key.startsWith('Arrow')?75:Math.round(currentScroll().clientHeight*.78)),behavior:'instant'});
 });
 const hasAnchor=hash=>hash==='#main'||['#about','#houses','#way','#booking'].includes(hash);
 function go(hash,jump){if(hash==='#main'||!hash)setDeck(0,{jump});else{const i=scenes.findIndex(s=>'#'+s.id===hash);if(i>=0)setDeck(i,{jump});}}
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="#"]');
   if(!a||!hasAnchor(a.hash)||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   if(!a.dataset.house&&a.hash!==location.hash)history.pushState(null,'',a.hash);
   go(a.hash,true);
 });
 window.addEventListener('popstate',()=>go(location.hash,true));
 window.addEventListener('resize',fit,{passive:true});
 if(typeof ResizeObserver==='function'){
   const observer=new ResizeObserver(fit);
   panels.forEach(p=>observer.observe(p.querySelector('.scene-wrap')));
 }
 const motionBtn=document.createElement('button');motionBtn.type='button';motionBtn.className='motion-choice';
 const motionSelect=()=>{motionBtn.hidden=!deviceMotion.matches;motionBtn.textContent=motion.matches?'Включить анимацию':'Отключить анимацию';};
 $('#page-header nav').after(motionBtn);motionSelect();
 motionBtn.addEventListener('click',()=>{
   document.documentElement.classList.toggle('allow-motion',motion.matches);
   motionSelect();if(active<houses.length)setDeck(active,{jump:true});
 });
 deviceMotion.addEventListener('change',()=>{motionSelect();if(motion.matches)cancelTitle();});
 if(hasAnchor(location.hash)&&location.hash!=='#main')go(location.hash,true);
 else requestAnimationFrame(()=>play());
 let current=0;
 fan.innerHTML=data.map((s,i)=>{
    const step=data.length===1?0:(i/(data.length-1)-.5);
    return `<button class="fan-leaf" type="button" data-leaf="${i}" style="--spread:${step*54}%;--angle:${step*42}deg" aria-pressed="${i===0}"><img src="${photo(s,0)}" alt="" loading="lazy"><span>${esc(s.name)}</span></button>`;
 }).join('');
 const leaves=[...fan.querySelectorAll('.fan-leaf')];
 function select(i,flash=true){
   current=i;
   const s=data[i];
   leaves.forEach((b,k)=>{b.setAttribute('aria-pressed',String(i===k));});
   room.innerHTML=`<div class="fan-result"><figure class="cut" aria-label="Фото дома ${esc(s.name)}">${slides(s)}</figure><h3>${esc(s.name)}</h3><p>${esc(s.intro)}</p><div class="chapter-actions"><button class="journey-btn soft peek" aria-expanded="false" type="button">Заглянуть внутрь</button><a class="journey-btn" href="#booking" data-house="${suffix(s)}">Оставить заявку</a></div>${galleryTools()}</div>`;
   const pane=room.querySelector('figure');gallery(room,pane);drift(pane);
   if(flash)room.firstElementChild.classList.add('room-enter');

 }
 leaves.forEach((button,i)=>{
   button.addEventListener('click',()=>select(i));
   button.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();const n=(current+(e.key==='ArrowRight'?1:-1)+data.length)%data.length;
    select(n);leaves[n].focus();
   });
 });
 select(0,false);
 panels.forEach(panel=>{
   const card=panel.querySelector('.photo-card');
   if(!card)return;
   const bt=card.querySelector('.scenery-toggle'), alt=card.querySelector('.photo-alt');
   let keep=false;
   const visible=show=>{if(alt.complete&&alt.naturalWidth)card.classList.toggle('is-photo-alt',show);};
   card.addEventListener('pointerenter',e=>{if(fine.matches&&e.pointerType==='mouse'&&!motion.matches)visible(true);});
   card.addEventListener('pointerleave',()=>visible(keep));
   bt.addEventListener('click',()=>{keep=!keep;visible(keep);bt.setAttribute('aria-pressed',String(keep));});
 });
})();
