import {parse,isStop} from './voice.js';
import {Flight,WORLD} from './flight.js';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
for(const root of document.querySelectorAll('[data-sim]')){
  const $=s=>root.querySelector(s),cv=$('.map')||document.createElement('canvas'),g=cv.getContext('2d'),fl=new Flight(),log=$('[data-log]'),input=$('#order'),mic=$('[data-mic]');
  if(root.dataset.film==='vol'){fl.alt=40;fl.flying=true;}
  const set=(s,t)=>{const e=$(s);if(e)e.textContent=t;};
  const say=t=>{log.textContent=t;};
  const run=text=>{ const {commands,unknown}=parse(text),out=[]; for(const c of commands){const r=fl.command(c);out.push(r.msg);if(!r.ok)break;} if(unknown.length)out.push(`Pas compris : « ${unknown.join(' », « ')} ».`); if(!out.length)out.push('Donnez un ordre, par exemple « avance de 20 mètres ».'); say(out.join(' ')); };
  $('[data-form]').addEventListener('submit',e=>{e.preventDefault();run(input.value);input.value='';});
  $('[data-stop]')?.addEventListener('click',()=>run('stop'));
  $('[data-reset]')?.addEventListener('click',()=>{fl.reset();say('Simulation relancée. Dites « décolle ».');});
  root.querySelectorAll('[data-say]').forEach(b=>b.addEventListener('click',()=>run(b.dataset.say)));
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){mic.hidden=true;} else { let rec=null; const end=()=>{rec=null;mic.setAttribute('aria-pressed','false');mic.textContent='Parler';};
    mic.addEventListener('click',()=>{ if(rec){rec.stop();return;} rec=new SR();rec.lang='fr-FR';rec.interimResults=true;rec.continuous=true;const stopped=new Set();
      rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(isStop(t)){if(!stopped.has(i)){stopped.add(i);run('stop');}}else if(e.results[i].isFinal&&!stopped.has(i))run(t);else if(!stopped.has(i))say(`J’écoute : ${t}`);}};
      rec.onerror=e=>say(e.error==='not-allowed'?'Micro refusé. Autorisez-le dans le navigateur, ou écrivez vos ordres.':e.error==='no-speech'?'Je n’ai rien entendu. Réessayez.':'Reconnaissance vocale indisponible. Écrivez vos ordres.');
      rec.onend=end; try{rec.start();mic.setAttribute('aria-pressed','true');mic.textContent='J’écoute, touchez pour couper';say('J’écoute.');}catch{end();} }); }

  // Petite carte de la zone de vol.
  const bg=document.createElement('canvas'),S=2;bg.width=cv.width=WORLD.w*S;bg.height=cv.height=WORLD.h*S;const b=bg.getContext('2d');b.scale(S,S);g.scale(S,S);
  const drawMap=()=>{ b.fillStyle='#191e23';b.fillRect(0,0,600,360);b.fillStyle='rgba(255,255,255,.28)';for(let x=50;x<600;x+=50)for(let y=45;y<360;y+=45)b.fillRect(x-1.5,y-1.5,3,3);
    const z=WORLD.zone;b.fillStyle='rgba(255,106,82,.2)';b.strokeStyle='#ff7a63';b.lineWidth=3;b.beginPath();b.arc(z.x,z.y,z.r,0,7);b.fill();b.stroke();b.textAlign='center';b.fillStyle='#ffb3a4';b.font='600 25px Archivo, sans-serif';b.fillText('Interdit',z.x,z.y+9);
    const h=WORLD.home;b.strokeStyle='#8aa8ff';b.lineWidth=4;b.beginPath();b.arc(h.x,h.y,15,0,7);b.stroke(); };
  drawMap();document.fonts?.load('600 25px Archivo').then(drawMap);
  const draw=()=>{ g.drawImage(bg,0,0,600,360);
    if(fl.trail.length>1){g.strokeStyle='#fff';g.lineWidth=2.5;g.setLineDash([7,6]);g.beginPath();fl.trail.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke();g.setLineDash([]);}
    for(const p of fl.photos){g.fillStyle='#f6d44b';g.strokeStyle='#13294b';g.lineWidth=1.5;g.fillRect(p.x-5,p.y-4,10,8);g.strokeRect(p.x-5,p.y-4,10,8);}
    g.save();g.translate(fl.x,fl.y);g.rotate(fl.heading*Math.PI/180);g.fillStyle='#fff';g.beginPath();g.moveTo(0,-19);g.lineTo(13,14);g.lineTo(0,7);g.lineTo(-13,14);g.closePath();g.fill();g.restore();
    set('[data-alt]',`${Math.round(fl.alt)} m`);set('[data-head]',`${((Math.round(fl.heading)%360)+360)%360}°`);set('[data-bat]',`${Math.round(fl.battery)} %`); };
  let view=null,seen=true;const sc=$('[data-scene]');
  new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;}).observe(root);
  const t0=performance.now();import('./film.js').then(m=>{view=m.mount(sc,fl,WORLD,calm);view.render(0);sc.classList.add('ready');root.dataset.pret=Math.round(performance.now()-t0);}).catch(e=>{console.warn(e);root.classList.add('flat');});
  let last=performance.now(); const frame=now=>{const dt=Math.min(.1,(now-last)/1000);last=now;for(const m of fl.step(dt))say(m);if(seen){if(root.querySelector('.map'))draw();view?.render(dt);}requestAnimationFrame(frame);};requestAnimationFrame(frame);
  root.flight=fl;
}
