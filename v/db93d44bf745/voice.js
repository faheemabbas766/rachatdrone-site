// Analyse locale des ordres en français. Aucun envoi réseau ici.
const U={zero:0,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,vingts:20,trente:30,quarante:40,cinquante:50,soixante:60,cent:100,cents:100};
const wordsToNumbers=t=>{ const w=t.replace(/([a-z])-([a-z])/g,'$1 $2').split(/\s+/), out=[]; let n=null;
  const flush=()=>{if(n!==null)out.push(String(n));n=null;};
  for(let i=0;i<w.length;i++){ const m=w[i].match(/^([a-z]+)([,.;]*)$/), k=m?.[1];
    if(k==='et'&&n!==null&&/^(un|une|onze)\b/.test(w[i+1]||'')) continue;
    const v=k&&Object.hasOwn(U,k)?U[k]:(n!==null&&n>=20&&(k==='un'||k==='une')?1:null);
    if(v===null){flush();out.push(w[i]);continue;}
    if(v===100) n=(n&&n<10?n:1)*100; else if(v===20&&n!==null&&n%100===4) n+=76; else n=(n??0)+v;
    if(m[2]){const p=m[2];flush();out[out.length-1]+=p;} }
  flush(); return out.join(' '); };
export const normalize=t=>wordsToNumbers(String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').trim());
const STOP=/\b(stop|stoppe|arrete|arretez|halte|urgence|stationnaire)\b/;
export const isStop=t=>STOP.test(normalize(t));
export function parse(text){
  const t=normalize(text); if(STOP.test(t)) return {commands:[{type:'stop'}],unknown:[]};
  const commands=[],unknown=[];
  for(const raw of t.split(/\bpuis\b|\bensuite\b|\bet\b|\bapres\b|[;!]|[,.](?!\d)/)){ const s=raw.trim(); if(!s||/^(s il (te|vous) plait|merci|ok|drone)$/.test(s)) continue;
    const nums=[...s.matchAll(/(\d+(?:[.,]\d+)?)/g)].map(m=>parseFloat(m[1].replace(',','.'))), n=nums.at(-1);
    const abs=/\b(a|jusqu a)\s+\d/.test(s), right=/\bdroite\b/.test(s), left=/\bgauche\b/.test(s);
    let c=null;
    if(/\b(decolle\w*|decollage)\b/.test(s)) c={type:'takeoff',alt:n??10};
    else if(/\b(atterri\w*|pose toi|pose)\b/.test(s)) c={type:'land'};
    else if(/\b(reviens|revenir|rentre|retour)\b/.test(s)) c={type:'home'};
    else if(/\b(photo|photographie)\b/.test(s)) c={type:'photo'};
    else if(/\b(cercle|orbite|tour complet)\b/.test(s)) c={type:'orbit',radius:n??20};
    else if(/\b(tourne\w*|pivote\w*)\b/.test(s)&&(left||right||/demi tour/.test(s))) c={type:'turn',deg:(left?-1:1)*(n??90)};
    else if(/\bdemi tour\b/.test(s)) c={type:'turn',deg:180};
    else if(/\b(monte\w*|plus haut)\b/.test(s)) c=abs?{type:'altitude',alt:n}:{type:'climb',m:n??10};
    else if(/\b(descend\w*|plus bas)\b/.test(s)) c=abs?{type:'altitude',alt:n}:{type:'climb',m:-(n??10)};
    else if(/\b(recule\w*|arriere)\b/.test(s)) c={type:'move',f:-(n??10),r:0};
    else if(/\b(avance\w*|tout droit|en avant)\b/.test(s)) c={type:'move',f:n??10,r:0};
    else if(left||right) c={type:'move',f:0,r:(right?1:-1)*(n??10)};
    c?commands.push(c):unknown.push(s); }
  return {commands,unknown};
}
