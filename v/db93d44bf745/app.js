if('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});
const box=document.querySelector('[data-estimate]');
if(box){ const f=document.querySelector('form.card'),euro=c=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(c/100),first=box.textContent; let n=0;
  const run=async()=>{const d=new FormData(f),q=new URLSearchParams({kind:box.dataset.estimate}),id=++n;for(const k of ['modele','panne','etat','batteries'])if(d.get(k))q.set(k,d.get(k));
    try{const {estimate:e}=await (await fetch('/api/estimation?'+q)).json();if(id===n)box.textContent=e?`Estimation : de ${euro(e[0])} à ${euro(e[1])}`:first;}catch{if(id===n)box.textContent='Estimation indisponible. Vous pouvez quand même envoyer la demande.';}};
  f.addEventListener('change',run); run(); }

// Hangar : survol, clavier ou défilement choisissent le drone éclairé.
const hg=document.querySelector('[data-hangar]');
if(hg){const li=[...hg.querySelectorAll('li')],on=x=>li.forEach(l=>l.toggleAttribute('data-on',l===x));let hold=0;
  li.forEach(l=>{for(const e of ['pointerenter','focusin'])l.querySelector('.nm').addEventListener(e,()=>{hold=1;on(l);});});
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){let i=0;new IntersectionObserver(e=>{hg.dataset.vu=+e[0].isIntersecting;},{threshold:.4}).observe(hg);setInterval(()=>{if(!hold&&hg.dataset.vu==='1'&&innerWidth>900)on(li[i=(i+1)%li.length]);},2600);}}
// Prix de rachat : les chiffres défilent vers la nouvelle fourchette.
const cs=document.querySelector('[data-cash]');
if(cs){const T=JSON.parse(cs.dataset.cash),f=cs.querySelector('form'),o=cs.querySelector('output'),nf=new Intl.NumberFormat('fr-FR'),get=()=>T[f.modele.value]?.[f.etat.value]?.[f.batteries.value-1];let cur=get()||[0,0],id=0;
  const show=v=>{o.textContent=`${nf.format(Math.round(v[0]/100))}\u00a0€ à ${nf.format(Math.round(v[1]/100))}\u00a0€`;};
  const go=()=>{const to=get(),from=cur,n=++id,t0=performance.now();if(!to)return;if(matchMedia('(prefers-reduced-motion: reduce)').matches){cur=to;return show(to);}
    const st=t=>{if(n!==id)return;const k=1-Math.pow(1-Math.min(1,(t-t0)/700),4);cur=from.map((a,i)=>a+(to[i]-a)*k);show(cur);if(k<1)requestAnimationFrame(st);};requestAnimationFrame(st);};
  const im=cs.querySelector('.bay'),ph=JSON.parse(cs.dataset.photos);let seen=im.getAttribute('src');
  f.modele.addEventListener('change',()=>{const u=ph[f.modele.value];if(u===seen)return;im.classList.add('out');seen=u;if(!u)return;const n=new Image();n.src=u;Promise.all([n.decode(),new Promise(r=>setTimeout(r,240))]).then(()=>{if(seen!==u)return;im.src=u;im.classList.remove('out');}).catch(()=>{});});
  f.addEventListener('change',go);go();}
const tp=document.querySelector('.top'),bg=tp?.querySelector('.burger');
if(bg){const set=o=>{tp.toggleAttribute('data-open',o);bg.setAttribute('aria-expanded',o);document.body.style.overflow=o?'hidden':'';};bg.addEventListener('click',()=>set(!tp.hasAttribute('data-open')));addEventListener('keydown',e=>{if(e.key==='Escape'&&tp.hasAttribute('data-open')){set(false);bg.focus();}});matchMedia('(min-width:1081px)').addEventListener('change',e=>e.matches&&set(false));}

// Trouver : les drones hors budget ou trop lourds s'éteignent pendant le choix.
const lu=document.querySelector('[data-lineup]');
if(lu){const f=document.querySelector('.sentence'),run=()=>{const b=Number(f.budget.value)||Infinity;for(const l of lu.children)l.toggleAttribute('data-off',+l.dataset.price>b||(f.light.checked&&+l.dataset.weight>=250));};f.addEventListener('change',run);run();}
