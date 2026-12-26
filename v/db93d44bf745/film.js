// Film d'accueil : nuages en volume, drone, plongée dans l'objectif, puis zoom sur une vraie photo aérienne. WebGL2, sans bibliothèque.
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const SKY=`
uniform vec2 res;uniform float time,fog;uniform vec2 look;
const vec3 SUN=normalize(vec3(.62,.16,1.));
vec3 sky(vec3 d){float h=d.y;vec3 c=mix(vec3(.90,.92,.95),vec3(.50,.66,.86),smoothstep(-.02,.13,h));c=mix(c,vec3(.09,.24,.56),smoothstep(.06,.32,h));c=mix(c,vec3(.015,.055,.20),smoothstep(.22,.62,h));
 float s=max(dot(d,SUN),0.);return c+vec3(.64,.58,.60)*(pow(s,9.)*.2+pow(s,60.)*.2+pow(s,420.)*.45)+vec3(1.,.96,.9)*pow(s,2600.)*2.2;}`;
const FS1=`#version 300 es
precision highp float;precision highp sampler3D;
layout(location=0)out vec4 front;layout(location=1)out vec4 back;
uniform sampler3D N;${SKY}
float dist;float top_(vec3 p){return -1.5*exp(-dist*.13)*(1.-fog)+ -.95+fog*2.4+3.6*(texture(N,vec3(p.x*.028,.3,p.z*.028)).r-.42)+1.3*(texture(N,vec3(p.x*.085,.7,p.z*.085)).r-.5);}
float dens(vec3 p,float lod){float t=top_(p);float d=smoothstep(t+.2,t-.75,p.y);if(d<=0.)return 0.;
 vec4 n=texture(N,p*.16);d-=(1.-n.g)*.7;if(d<=0.)return 0.;if(lod<.5)d-=(1.-texture(N,p*.62+vec3(0.,time*.004,0.)).g)*.24;return clamp(d*3.4,0.,1.);}
void main(){vec2 p=(gl_FragCoord.xy-.5*res)/res.y;vec3 rd=normalize(vec3(p.x+look.x*.12,p.y-.02+look.y*.08,1.02));vec3 ro=vec3(look.x*.5,0.,time*.55);
 vec3 bg=sky(rd);float T=1.;vec3 C=vec3(0.);front=vec4(0.,0.,0.,1.);bool passed=false;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float t=.35+j*.18;
 for(int i=0;i<46;i++){float st=.16+t*.055;if(!passed&&t>4.6){front=vec4(C,T);passed=true;C=vec3(0.);T=1.;}
  dist=t;vec3 q=ro+rd*t;if(q.y>2.4&&rd.y>0.)break;float d=dens(q,t>14.?1.:0.);
  if(d>.01){float l=dens(q+SUN*.7,1.);float lit=clamp(.34+(d-l)*1.15,0.,1.);float up=smoothstep(-2.6,.4,q.y);
   vec3 c=mix(vec3(.022,.06,.17),vec3(.17,.31,.56),up*.7+lit*.3);c=mix(c,vec3(.93,.97,1.04),lit*lit*(.3+.7*up));
   c+=vec3(.42,.40,.36)*pow(max(dot(rd,SUN),0.),8.)*lit;c=mix(c,bg,1.-exp(-t*t*.0013));
   float a=1.-exp(-d*st*3.4);C+=c*a*T;T*=1.-a;if(T<.02&&passed)break;}
  t+=st;if(t>40.)break;}
 if(!passed){front=vec4(C,T);C=vec3(0.);T=1.;}
 back=vec4(C+bg*T,1.);}`;
const FS2=`#version 300 es
precision highp float;out vec4 o;
uniform sampler2D F,B,D,H,P,Z;${SKY}
uniform vec2 pos,anchor;uniform float width,roll,yaw,pitch,iris,rim,zoom,fit,narrow,spin,photo,led,ready,clear,head;
const vec2 LENS=vec2(.5897,.2110);const float LR=.0163,AR=${(2048/741).toFixed(5)};const vec2 LAN=vec2(.6629,.3683);
vec3 pic(vec2 p){float k=1.-1./zoom;vec2 c=mix(vec2(mix(.5,LAN.x-.02,narrow),.5),LAN+vec2(.2*(1.-narrow)/zoom,mix(.035,-.055,narrow)),clamp(k*1.25,0.,1.));
 vec2 u=c+vec2(p.x/1.7779,-p.y)/(zoom*fit);vec3 a=texture(P,u).rgb;vec2 w=(u-vec2(.47187,.17724))/vec2(.38203,.38206);
 vec2 e=min(w,1.-w);float m=smoothstep(0.,.05,min(e.x,e.y))*ready;if(m>0.)a=mix(a,texture(Z,w).rgb,m);
 vec2 g=(u-LAN-vec2(0.,.0165))*vec2(1.7779,1.);float r=length(g);float b=pow(.5+.5*sin(time*1.5),10.);a+=vec3(1.,.78,.45)*(exp(-r*230.)*1.1+exp(-r*42.)*.32)*(.18+b);return a;}
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec4 rotor(vec2 u,vec2 c,float rx,float ry,float tilt,float ph){vec2 q=u-c;q.y/=AR;q.y-=q.x*tilt;q/=vec2(rx,ry);float r=length(q);if(r>1.)return vec4(0.);
 float an=atan(q.y,q.x);float bl=pow(abs(cos(an-spin*(1.+ph*.07)-ph)),14.);float a=(.17+.5*bl)*smoothstep(1.,.86,r)*smoothstep(.02,.12,r);vec3 c2=mix(vec3(.05,.06,.09),vec3(.78,.9,1.),smoothstep(.75,1.,r)*.55+bl*.12);return vec4(c2*a,a);}
vec4 drone(vec2 p,out vec2 u){vec2 q=p-pos;float c=cos(roll),s=sin(roll);q=mat2(c,-s,s,c)*q;q/=width;q/=1.+q.x*yaw*.8+q.y*pitch*.8;q.x/=cos(yaw);u=anchor+vec2(q.x,-q.y*AR);
 vec4 r=vec4(0.);if(u.x>-.2&&u.x<1.2&&u.y>-.3&&u.y<1.3){vec4 d=vec4(0.);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){d=texture(D,u);
   vec2 h=(u-vec2(.59434,.20815))*vec2(1.,1./AR)/.12808;float m=head*(1.-smoothstep(.5,.8,length(h)));if(m>0.)d.rgb=mix(d.rgb,texture(H,h*.5+.5).rgb*d.a,m);
   float l=dot(d.rgb,vec3(.3,.59,.11));d.rgb=mix(vec3(l),d.rgb,.8);d.rgb*=mix(vec3(.72,.82,1.02),vec3(1.26,1.22,1.16),smoothstep(.1,1.05,u.x+(.5-u.y)*.35));
   float e=texture(D,u+vec2(.0035,-.006)).a;d.rgb+=vec3(.62,.78,1.)*clamp(d.a-e,0.,1.)*.6*smoothstep(.2,.9,u.x);}
  r=over(rotor(u,vec2(.1075,.075),.185,.0092,.05,0.),d);r=over(rotor(u,vec2(.9312,.24),.175,.0088,-.05,1.3),r);
  r=over(r,rotor(u,vec2(.0547,.475),.17,.0066,-.05,2.1));r=over(r,rotor(u,vec2(.6112,.585),.14,.0064,.09,3.4));
  vec2 g=(u-vec2(.0532,.357))*vec2(1.,1./AR);r.rgb+=vec3(.25,1.,.5)*(exp(-length(g)*70.)*.7+exp(-length(g)*300.))*led;}
 return r;}
void main(){vec2 p=(gl_FragCoord.xy-.5*res)/res.y;vec2 s=gl_FragCoord.xy/res;vec3 c=vec3(0.),see=vec3(0.);float k=0.;vec2 u;
 if(photo<1.){vec2 tx=1./vec2(textureSize(F,0));vec4 f=vec4(0.);c=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 k=s+vec2(x,y)*tx;f+=texture(F,k);c+=texture(B,k).rgb;}f/=9.;c/=9.;f=mix(f,vec4(0.,0.,0.,1.),clear);vec4 d=drone(p,u);
  vec2 l=(u-LENS)*vec2(1.,1./AR)/LR;float r=length(l),pr=LR*width*res.y;float on=smoothstep(26.,120.,pr);
  if(r<1.35&&on>0.){float an=atan(l.y,l.x);vec3 g=vec3(.012,.013,.018);
   g+=vec3(.10,.11,.13)*(smoothstep(.985,1.,r)-smoothstep(1.02,1.06,r))+vec3(.05)*step(1.06,r)*(.6+.4*sin(r*150.));
   for(int i=0;i<4;i++){float q=.92-float(i)*.13;g+=vec3(.16,.17,.2)*smoothstep(.012,0.,abs(r-q))*(.35+.65*pow(.5+.5*cos(an-.8-float(i)*.5),3.));}
   vec2 m=l-vec2(-.34,.36);g+=vec3(.30,.10,.55)*exp(-dot(m,m)*9.)*.9;m=l-vec2(.30,-.32);g+=vec3(.02,.42,.40)*exp(-dot(m,m)*13.)*.8;m=l-vec2(-.18,.2);g+=vec3(.55,.75,1.)*exp(-dot(m,m)*60.)*.8;
   float seg=6.28318/9.,aa=an+iris*1.4;float poly=r*cos(mod(aa,seg)-seg*.5)/cos(seg*.5);float R=.10+iris*.86;
   if(r<.985){float bl=smoothstep(R,R+.02,poly)*(1.-smoothstep(.6,.98,iris));vec3 w=vec3(.035,.037,.045)*(1.+.8*fract(aa/seg));g=mix(g,g*.5+w,bl*smoothstep(.62,.55,r));
    float in_=smoothstep(R,R-.015,poly)*smoothstep(0.,.25,iris);vec2 pp=p*(1.+(1.-rim)*(.2+r*r*.8));see=pic(pp)*(1.-.6*(1.-rim)*r*r);k=in_*on;}
   float e=on*smoothstep(1.35,1.12,r);d.rgb=mix(d.rgb,g,e);d.a=mix(d.a,1.,e);}
  c=d.rgb+c*(1.-d.a);c=f.rgb+c*f.a;}
 float mx=max(c.r,max(c.g,c.b));if(mx>.72)c*=(.72+.28*(1.-exp(-(mx-.72)/.42)))/mx;
 c=mix(c,see,k);if(photo>0.)c=mix(c,pic(p),photo);
 c*=1.-.28*pow(length((s-.5)*vec2(1.,.9))*1.35,3.);c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;o=vec4(c,1.);}`;

// Bruit 3D qui se répète sans couture : R = ondulation douce, G = bourrelets de nuage.
function noise(n=64){const out=new Uint8Array(n*n*n*2),rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
  const lat=[4,8,16].map(c=>({c,v:Float32Array.from({length:c**3},rnd)})),cell=[5,10,20].map(c=>({c,v:Float32Array.from({length:c**3*3},rnd)}));
  const sm=t=>t*t*(3-2*t);let i=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=0,w=.55,b=0,q=.6;
    for(const{c,v}of lat){const fx=x/n*c,fy=y/n*c,fz=z/n*c,X=fx|0,Y=fy|0,Z=fz|0,u=sm(fx-X),s=sm(fy-Y),t=sm(fz-Z),X1=(X+1)%c,Y1=(Y+1)%c*c,Z1=(Z+1)%c*c*c,y0=Y*c,z0=Z*c*c;
      const l0=v[X+y0+z0]*(1-u)+v[X1+y0+z0]*u,l1=v[X+Y1+z0]*(1-u)+v[X1+Y1+z0]*u,l2=v[X+y0+Z1]*(1-u)+v[X1+y0+Z1]*u,l3=v[X+Y1+Z1]*(1-u)+v[X1+Y1+Z1]*u;a+=w*((l0*(1-s)+l1*s)*(1-t)+(l2*(1-s)+l3*s)*t);w*=.5;}
    for(const{c,v}of cell){const fx=x/n*c,fy=y/n*c,fz=z/n*c,X=fx|0,Y=fy|0,Z=fz|0;let m=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let h=-1;h<2;h++){const g=3*((X+h+c)%c+(Y+j+c)%c*c+(Z+k+c)%c*c*c),dx=X+h+v[g]-fx,dy=Y+j+v[g+1]-fy,dz=Z+k+v[g+2]-fz,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d;}b+=q*(1-Math.min(1,Math.sqrt(m)));q*=.5;}
    out[i++]=a/.9625*255;out[i++]=Math.min(1,b*1.25)*255;}
  return out;}
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ss=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;

export function mount(cv,fl,world,calm){
  const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL2 absent');
  const root=cv.closest('[data-sim]'),acts=[...root.querySelectorAll('[data-act]')].map(el=>({el,k:el.dataset.act.split(',').map(Number)})),foc=[...root.querySelectorAll('[data-mm]')],small=innerWidth<800;
  const prog=fs=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);}
    gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)+[...gl.getAttachedShaders(p)].map(h=>gl.getShaderInfoLog(h)).join());const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)};};
  const A=prog(FS1),B=prog(FS2);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const par=(t,mip)=>{gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);if(t===gl.TEXTURE_2D){gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);}};
  const n3=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,n3);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(gl.TEXTURE_3D,0,gl.RG8,64,64,64,0,gl.RG,gl.UNSIGNED_BYTE,noise());par(gl.TEXTURE_3D);
  const slot={};for(const u of[3,4,5,6]){const t=slot[u]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));par(gl.TEXTURE_2D);}
  const tex=(unit,src)=>{const t=slot[unit],im=new Image();im.src=src;return im.decode().then(()=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);par(gl.TEXTURE_2D,true);});};
  const half=[1,2].map(u=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);par(gl.TEXTURE_2D);return t;}),fb=gl.createFramebuffer();
  let q=small?.34:.44,cap=small?1.5:1.6,w=0,h=0,lw=0,lh=0;
  const size=()=>{const d=Math.min(devicePixelRatio||1,cap),W=Math.max(1,Math.round(cv.clientWidth*d)),H=Math.max(1,Math.round(cv.clientHeight*d)),a=Math.max(1,Math.round(cv.clientWidth*q)),b=Math.max(1,Math.round(cv.clientHeight*q));
    if(W!==w||H!==h){cv.width=w=W;cv.height=h=H;}if(a!==lw||b!==lh){lw=a;lh=b;half.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,lw,lh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);});
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);half.forEach((t,i)=>gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0));gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);}};
  const S=cv.dataset;let born=0,zoomOk=0,headOk=0,time=0,P=-1,mx=0,my=0,lx=0,ly=0,fx=0,fy=0,fs=1,yaw=0,roll=0,ph=fl.heading,px=fl.x,slow=0,cnt=0;
  tex(3,S.drone).then(()=>{born=time||.001;return tex(4,S.tete);}).then(()=>{headOk=1;if(!S.phare)throw 0;return tex(5,S.phare);}).then(()=>{gl.activeTexture(gl.TEXTURE5);for(const a of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.MIRRORED_REPEAT);}).then(()=>tex(6,S.zoom)).then(()=>{zoomOk=1;}).catch(()=>{});
  if(matchMedia('(hover:hover)').matches)addEventListener('pointermove',e=>{mx=e.clientX/innerWidth*2-1;my=1-e.clientY/innerHeight*2;},{passive:true});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.add('flat');});
  // « Entrez dans l'objectif » : la caméra fait le trajet seule, et rend la main au moindre geste.
  root.querySelector('.down')?.addEventListener('click',e=>{if(calm||root.classList.contains('flat'))return;e.preventDefault();const from=scrollY,to=root.offsetTop+(root.offsetHeight-innerHeight)*.66,t0=performance.now();let on=true;const stop=()=>{on=false;};for(const n of['wheel','touchstart','keydown','pointerdown'])addEventListener(n,stop,{once:true,passive:true});
    const go=t=>{if(!on)return;const k=Math.min(1,(t-t0)/6500);scrollTo({top:from+(to-from)*(k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2),behavior:'instant'});if(k<1)requestAnimationFrame(go);};requestAnimationFrame(go);});
  const goal=()=>{const r=root.getBoundingClientRect(),l=r.height-innerHeight;return l>10?cl(-r.top/l):0;};
  return{render(dt){size();time+=dt;const g=goal();P=P<0||calm?g:P+(g-P)*Math.min(1,dt*7);if(Math.abs(g-P)<.0002)P=g;
    // Baisse la finesse des nuages si l'appareil peine.
    if(dt>0&&time>2&&dt<.09){slow+=dt;if(++cnt===45){const m=slow/45;if(m>.024&&q>.2){q*=.8;cap=Math.max(1,cap*.88);}slow=cnt=0;}}
    const k=Math.min(1,dt*2.6)||1,as=w/h;lx+=(mx-lx)*k*.8;ly+=(my-ly)*k*.8;
    const rate=dt?(fl.heading-ph)/dt:0,vx=dt?(fl.x-px)/dt:0;ph=fl.heading;px=fl.x;
    fx+=((fl.x-world.home.x)/world.w*.9-fx)*k;fy+=((fl.alt-40)/80*(fl.alt<40?.24:.42)-fy)*k;fs+=(1-cl((world.home.y-fl.y)/world.h,-.4,.6)*.62-fs)*k;yaw+=(cl(rate*.0065,-.6,.6)-yaw)*k;roll+=(cl(-vx*.006,-.2,.2)-roll)*k;
    const e=calm?1:born?1-Math.pow(1-cl((time-born)/3.2),3):0,idle=1-ss(.05,.2,P);
    // Plongée : l'objectif rejoint le centre de l'écran pendant que l'échelle croît.
    const near=ss(.06,.3,P),dive=cl((P-.2)/.27),grow=Math.pow(dive,1.5),base=(as<1?as*1.12:Math.min(as*.62,1.16))*(.34+.66*e)*mix(1,fs,idle);
    const W=mix(base,as<1?as*1.5:1.5,near)*Math.exp(grow*Math.log(90)),lens=ss(.12,.34,P);
    const hx=(as<1?0:as*.2)+fx*idle,hy=(as<1?.17:.075)+fy*idle+(calm?0:Math.sin(time*1.15)*.009*idle)-(1-e)*.16;
    const iris=ss(.38,.5,P),rim=ss(.42,.53,P),photo=ss(.55,.585,P),z=Math.exp(ss(.6,.93,P)*Math.log(5.4));
    const U={time,fog:(1-e)*.9+ss(.05,.17,P)*(1-ss(.17,.32,P))*.1,look:[lx*(1-photo),ly*(1-photo)],pos:[mix(hx,0,ss(.1,.3,P)),mix(hy,0,ss(.1,.3,P))],anchor:[mix(.5,.5897,lens),mix(.42,.211,lens)],width:W,roll:(roll+(calm?0:Math.sin(time*.8)*.012)-lx*.03)*(1-dive),yaw:(yaw+lx*.16)*(1-dive),pitch:ly*.12*(1-dive),iris,rim,zoom:Math.pow(z,mix(1,.62,cl((1.5-as)/.6)))*(1+.02*ss(.55,.6,P)),fit:Math.max(1,as/1.7779),narrow:cl((1.5-as)/.6),spin:calm?.6:time*31,photo,clear:ss(.2,.32,P),led:.35+.65*(Math.sin(time*5)>.2),ready:zoomOk,head:headOk};
    const draw=(o,W2,H2)=>{gl.useProgram(o.p);gl.viewport(0,0,W2,H2);gl.uniform2f(o.u('res'),W2,H2);for(const n in U){const v=U[n],l=o.u(n);if(l)typeof v==='number'||typeof v==='boolean'?gl.uniform1f(l,+v):gl.uniform2f(l,v[0],v[1]);}
      ['N','F','B','D','H','P','Z'].forEach((n,i)=>{const l=o.u(n);if(l)gl.uniform1i(l,i);});gl.drawArrays(gl.TRIANGLES,0,3);};
    if(photo<1){for(const i of[1,2]){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,null);}gl.bindFramebuffer(gl.FRAMEBUFFER,fb);draw(A,lw,lh);}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);half.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t);});draw(B,w,h);
    if(!calm)for(const{el,k:[a,b,c,d]}of acts){const o=ss(a,b,P)*(1-ss(c,d,P));el.style.opacity=o.toFixed(3);el.style.visibility=o<.02?'hidden':'visible';el.style.setProperty('--y',((P<b?1-ss(a,b,P):-ss(c,d,P))*40).toFixed(1)+'px');}
    const mm=z>4?168:z>1.7?70:28;foc.forEach(f=>f.toggleAttribute('data-on',+f.dataset.mm===mm));
    root.dataset.p=P.toFixed(3);root.dataset.fin=q.toFixed(2);}};
}
