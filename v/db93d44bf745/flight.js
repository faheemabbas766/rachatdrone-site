// Simulateur pur (sans DOM) : mètres, degrés, secondes. Le cap 0 pointe vers le nord.
export const WORLD={w:600,h:360,maxAlt:120,home:{x:210,y:250},zone:{x:455,y:105,r:72}};
const rad=d=>d*Math.PI/180;
const segDist=(a,b,p)=>{const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/l)):0;return Math.hypot(a.x+t*dx-p.x,a.y+t*dy-p.y);};
export class Flight{
  constructor(){this.reset();}
  reset(){Object.assign(this,{x:WORLD.home.x,y:WORLD.home.y,alt:0,heading:0,battery:100,flying:false,queue:[],trail:[],photos:[],returning:false});}
  get plan(){return this.queue.length?this.queue.at(-1).end:{x:this.x,y:this.y,alt:this.alt,heading:this.heading,flying:this.flying};}
  blocked(a,b){ const z=WORLD.zone; if(b.x<8||b.y<8||b.x>WORLD.w-8||b.y>WORLD.h-8) return 'Refusé : ce trajet sort de la zone de vol.';
    if(segDist(a,b,z)<z.r+4) return 'Refusé : ce trajet traverse la zone interdite.'; return null; }
  command(c){
    if(c.type==='stop'){this.queue=[];this.returning=false;return {ok:true,msg:this.flying?'Arrêt. Vol stationnaire.':'Arrêt. Le drone est au sol.'};}
    const p=this.plan, push=(end,msg,extra={})=>{this.queue.push({type:c.type,end:{...p,...end},...extra});return {ok:true,msg};}, no=msg=>({ok:false,msg});
    const alt=a=>a>WORLD.maxAlt?no(`Refusé : hauteur limitée à ${WORLD.maxAlt} m.`):a<2?no('Refusé : trop bas. Dites « atterris » pour vous poser.'):null;
    if(c.type==='takeoff'){ if(p.flying) return no('Le drone est déjà en vol.'); if(this.battery<20) return no('Refusé : batterie trop faible. Relancez la simulation.'); return alt(c.alt)||push({alt:c.alt,flying:true},`Décollage, montée à ${c.alt} m.`); }
    if(!p.flying) return no('Le drone est au sol. Dites « décolle » d’abord.');
    if(this.returning) return no('Retour automatique en cours : batterie faible.');
    switch(c.type){
      case 'land': return push({alt:0,flying:false},'Atterrissage.');
      case 'altitude': return alt(c.alt)||push({alt:c.alt},`Hauteur ${c.alt} m.`);
      case 'climb': return alt(p.alt+c.m)||push({alt:p.alt+c.m},c.m>0?`Montée de ${c.m} m.`:`Descente de ${-c.m} m.`);
      case 'turn': return push({heading:p.heading+c.deg},`Rotation de ${Math.abs(c.deg)}° à ${c.deg<0?'gauche':'droite'}.`);
      case 'move': { const h=rad(p.heading),e={x:p.x+Math.sin(h)*c.f+Math.cos(h)*c.r,y:p.y-Math.cos(h)*c.f+Math.sin(h)*c.r},b=this.blocked(p,e);
        return b?no(b):push(e,c.f?`${c.f>0?'Avance':'Recule'} de ${Math.abs(c.f)} m.`:`${c.r>0?'Droite':'Gauche'} de ${Math.abs(c.r)} m.`); }
      case 'orbit': { const R=c.radius; if(R<5||R>80) return no('Refusé : rayon entre 5 et 80 m.'); const h=rad(p.heading),cx=p.x+Math.sin(h)*R,cy=p.y-Math.cos(h)*R,z=WORLD.zone;
        if(cx-R<8||cy-R<8||cx+R>WORLD.w-8||cy+R>WORLD.h-8) return no('Refusé : ce cercle sort de la zone de vol.');
        const d=Math.hypot(cx-z.x,cy-z.y); if(d<z.r+R+4) return no('Refusé : ce cercle touche la zone interdite.');
        return push({},`Cercle de ${R} m de rayon.`,{cx,cy,R,a:0}); }
      case 'photo': return push({},'Photo.');
      case 'home': { const b=this.blocked(p,WORLD.home); if(b) return no('Refusé : le retour direct traverse la zone interdite. Déplacez d’abord le drone.'); return push({...WORLD.home,alt:0,flying:false},'Retour à la base et atterrissage.'); }
    }
    return no('Ordre non pris en charge.');
  }
  step(dt){
    const events=[]; const to=(k,t,v)=>{const d=t-this[k];if(Math.abs(d)<=v*dt){this[k]=t;return true;}this[k]+=Math.sign(d)*v*dt;return false;};
    if(this.flying){ this.battery=Math.max(0,this.battery-dt*.35);
      if(this.battery<15&&!this.returning){ this.queue=[]; const r=this.command({type:'home'}); this.returning=true; events.push('Batterie faible. '+(r.ok?r.msg:'Atterrissage immédiat.')); if(!r.ok) this.queue=[{type:'land',end:{...this.plan,alt:0,flying:false}}]; } }
    const q=this.queue[0]; if(!q) return events; let done=false;
    if(q.type==='takeoff'){this.flying=true;done=to('alt',q.end.alt,8);}
    else if(q.type==='land') done=to('alt',0,6);
    else if(q.type==='altitude'||q.type==='climb') done=to('alt',q.end.alt,8);
    else if(q.type==='turn') done=to('heading',q.end.heading,110);
    else if(q.type==='photo'){this.photos.push({x:this.x,y:this.y});done=true;}
    else if(q.type==='orbit'){ q.a+=dt*Math.min(1.4,26/q.R); const s=rad(this.heading); if(q.a>=Math.PI*2){this.x=q.end.x;this.y=q.end.y;done=true;} else {this.x=q.cx-Math.sin(s+q.a)*q.R;this.y=q.cy+Math.cos(s+q.a)*q.R;} }
    else { const dx=q.end.x-this.x,dy=q.end.y-this.y,d=Math.hypot(dx,dy),v=26*dt; if(d<=v){this.x=q.end.x;this.y=q.end.y;done=q.type==='home'?to('alt',0,10):true;} else {this.x+=dx/d*v;this.y+=dy/d*v;} }
    const l=this.trail.at(-1); if(!l||Math.hypot(l.x-this.x,l.y-this.y)>3){this.trail.push({x:this.x,y:this.y});if(this.trail.length>400)this.trail.shift();}
    if(done){ this.queue.shift(); if(!q.end.flying){this.flying=false;this.returning=false;events.push('Posé.');} }
    return events;
  }
}
