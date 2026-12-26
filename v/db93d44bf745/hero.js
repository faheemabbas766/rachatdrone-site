// Inclinaison douce du drone selon le doigt, la souris ou le téléphone.
const rig=document.querySelector('.studio .h-rig');
if(rig&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const tilt=(x,y)=>{rig.style.transform=`rotateY(${x*10}deg) rotateX(${-y*8}deg)`;};
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse')tilt(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5);},{passive:true});
  addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tilt(Math.max(-1,Math.min(1,e.gamma/30))/2,Math.max(-1,Math.min(1,(e.beta-45)/30))/2);},{passive:true});
}
