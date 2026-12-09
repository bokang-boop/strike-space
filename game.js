const $=id=>document.getElementById(id);
const R=new THREE.WebGLRenderer({canvas:$('cv'),antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,2));
const S=new THREE.Scene();S.background=new THREE.Color(0x03040c);S.fog=new THREE.FogExp2(0x03040c,.0013);
const cam=new THREE.PerspectiveCamera(70,1,.1,600);
function fit(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?88:70;cam.updateProjectionMatrix()}
addEventListener('resize',fit);fit();
S.add(new THREE.AmbientLight(0x6070a0,.9));
const dl=new THREE.DirectionalLight(0x9fe8ff,1.2);dl.position.set(-6,8,6);S.add(dl);
const pl=new THREE.PointLight(0xff2fb3,1.2,200);pl.position.set(10,-6,20);S.add(pl);
// glow sprites
function glow(c){const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,c);r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(k)}
const TX={cy:glow('#27e8ff'),mg:glow('#ff2fb3'),or:glow('#ff9a2f'),wh:glow('#bcd8ff'),gr:glow('#4dff9c')},SM={};
function spr(t,s,o,own){let m;const mk=()=>new THREE.SpriteMaterial({map:TX[t],blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:o||1,fog:false});
 m=new THREE.Sprite(own?mk():(SM[t]||(SM[t]=mk())));m.scale.set(s,s,1);return m}
const n1=spr('mg',280,.32);n1.position.set(-110,35,-320);S.add(n1);const n2=spr('cy',320,.26);n2.position.set(120,-25,-340);S.add(n2);
const n3=spr('wh',90,.5);n3.position.set(40,50,-330);S.add(n3);
// speed streaks
const NS=280,sp=[],pa=new Float32Array(NS*6),sg=new THREE.BufferGeometry();
function rs(i,far){sp[i]={x:(Math.random()-.5)*170,y:(Math.random()-.5)*100,z:far?-Math.random()*300:-300}}
for(let i=0;i<NS;i++)rs(i,true);sg.setAttribute('position',new THREE.BufferAttribute(pa,3));
S.add(new THREE.LineSegments(sg,new THREE.LineBasicMaterial({color:0x8fdcff,transparent:true,opacity:.75})));
// shared geometry / materials
const gCone=new THREE.ConeGeometry(.9,3.2,5),gWing=new THREE.BoxGeometry(5,.12,1.3),gAst=new THREE.IcosahedronGeometry(1.8,1),gBoss=new THREE.OctahedronGeometry(5,0),gRing=new THREE.TorusGeometry(7,.35,6,24);
const mF=new THREE.MeshStandardMaterial({color:0x401848,emissive:0xff2fb3,emissiveIntensity:1.1,flatShading:true}),
 mA=new THREE.MeshStandardMaterial({color:0x8a7a70,emissive:0x5a2a10,emissiveIntensity:.9,flatShading:true,roughness:1}),
 mB=new THREE.MeshStandardMaterial({color:0x300808,emissive:0xff3b2a,emissiveIntensity:1,flatShading:true});
// state
const E=[],B=[],M=[],EB=[],FX=[],keys={};
let paused=false,runT=0,hintI=0,lowS=false,lowH=false,hintsOn=true,fireHold=false,auto=true,combo=0,comboT=0,rapid=0,hm=0,bnT=0,lockT=null,st='menu',score=0,hull=100,sh=100,lock=0,mis=4,kills=0,nextBoss=12,boss=null,fireT=0,spT=0,misT=0,alt=1,shake=0,hi=0,nx=0,ny=0,tnx=0,tny=0,btnSh=false,flash=0,shielding=false;
try{hi=+localStorage.getItem('sic_hi')||0;hintsOn=!localStorage.getItem('ss_hints')}catch(e){}
const ez=()=>Math.min(1,.45+runT/110);
const HINTS=[[.5,'DRAG TO FLY AND AIM'],[6,'YOUR GUNS FIRE BY THEMSELVES'],[12,'HOLD SHIELD TO BLOCK RED SHOTS'],[19,'TAP MISSILE FOR A BIG BLAST'],[25,'GRAB GLOWING ORBS FOR POWER-UPS']];
function hint(t){const h=$('hint');h.textContent=t;h.style.opacity=t?1:0}
function pop(p,t,c){V.copy(p).project(cam);if(V.z>1)return;const d=document.createElement('div');d.className='pop';d.textContent=t;d.style.color=c||'#fff';d.style.left=((V.x+1)/2*innerWidth)+'px';d.style.top=((1-V.y)/2*innerHeight)+'px';document.body.appendChild(d);setTimeout(()=>d.remove(),900)}
function setPause(v){if(st!=='play')v=false;paused=v;$('ps').style.display=v?'flex':'none';if(AC)try{v?AC.suspend():AC.resume()}catch(e){}}
const lvl=()=>1+Math.floor(kills/8),V=new THREE.Vector3(),RC=new THREE.Raycaster();
const aim=()=>{RC.setFromCamera({x:tnx,y:tny},cam);return RC.ray.direction.clone()};
let AC=null;function sfx(t){if(!AC)return;const n=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);
 const P={laser:[900,200,.07,'square',.03],boom:[160,30,.4,'sawtooth',.12],hit:[300,120,.06,'triangle',.03],mis:[200,700,.25,'sawtooth',.06],pick:[500,1100,.18,'sine',.08],hurt:[120,50,.25,'square',.1],sh:[400,200,.1,'sine',.04]}[t];
 o.type=P[3];o.frequency.setValueAtTime(P[0],n);o.frequency.exponentialRampToValueAtTime(P[1],n+P[2]);g.gain.setValueAtTime(P[4],n);g.gain.exponentialRampToValueAtTime(.001,n+P[2]);o.start(n);o.stop(n+P[2])}
function boom(p,s){sfx('boom');const f=spr('or',s*.65,1,true);f.position.copy(p);S.add(f);FX.push({m:f,v:new THREE.Vector3(),l:.5,l0:.5,g:s*2.4});
 for(let i=0;i<14;i++){const q=spr(Math.random()<.5?'or':'cy',s*.24,1,true);q.position.copy(p);S.add(q);FX.push({m:q,v:new THREE.Vector3((Math.random()-.5)*22,(Math.random()-.5)*22,(Math.random()-.5)*22),l:.7,l0:.7,g:0})}}
const PU=[],tgs=[];
function banner(t){$('bn').textContent=t;$('bn').style.opacity=1;bnT=2}
function drop(p){const k=['rep','rap','mis','shd'][Math.floor(Math.random()*4)],m=spr({rep:'gr',rap:'or',mis:'mg',shd:'cy'}[k],4.5,1,true);m.position.copy(p);S.add(m);PU.push({m,k,l:12})}
function marks(){const W=innerWidth,H=innerHeight,f=H/(2*Math.tan(cam.fov*Math.PI/360)),d=aim();let best=null,bd=.93,n=0;lockT=null;
 if(st==='play')for(const e of E){if(e.dead)continue;V.copy(e.m.position).sub(cam.position).normalize();if(V.z<-.2&&V.dot(d)>bd){bd=V.dot(d);best=e}}
 if(best&&bd>.985)lockT=best;
 if(st==='play')for(const e of E){if(e.dead||n>=14)continue;V.copy(e.m.position).project(cam);if(V.z>1)continue;
  let t=tgs[n];if(!t){t=document.createElement('div');t.className='tg';t.innerHTML='<span class="d"></span><span class="h"><i></i></span>';$('tg').appendChild(t);tgs[n]=t}n++;
  const dist=e.m.position.distanceTo(cam.position),col=e.type==2?'#ff3b2a':e.type==0?'#ff2fb3':'#ffb04a';
  let x=(V.x+1)/2*W,y=(1-V.y)/2*H,sz=Math.max(34,Math.min(170,e.r*2.6*f/dist));const off=x<24||x>W-24||y<24||y>H*.76;
  if(off){x=Math.max(24,Math.min(W-24,x));y=Math.max(24,Math.min(H*.76,y));sz=30}
  const s=t.style;s.display='block';s.left=x+'px';s.top=y+'px';s.width=s.height=sz+'px';s.color=col;s.borderColor=col;s.borderStyle=off?'dashed':'solid';
  t.classList.toggle('lk',e===best);t.firstChild.textContent=e.type==2?'BOSS '+Math.round(dist)+'m':Math.round(dist)+'m';t.lastChild.firstChild.style.width=Math.max(0,e.hp/e.mhp*100)+'%'}
 for(let i=n;i<tgs.length;i++)tgs[i].style.display='none'}
function spawn(type){let m,hp,r,pts;
 if(type==0){m=new THREE.Group();const b=new THREE.Mesh(gCone,mF);b.rotation.x=Math.PI/2;m.add(b,new THREE.Mesh(gWing,mF));const g=spr('mg',3.4);g.position.z=-1.8;m.add(g);m.add(spr('mg',7,.55));m.scale.setScalar(1.6);hp=4;r=3.4;pts=150}
 else if(type==1){m=new THREE.Mesh(gAst,mA);m.scale.setScalar(1.1+Math.random()*1.2);m.add(spr('or',5,.45));hp=3;r=1.9*m.scale.x;pts=60}
 else{m=new THREE.Group();const rg=new THREE.Mesh(gRing,mB);rg.rotation.x=Math.PI/2;m.add(new THREE.Mesh(gBoss,mB),rg);m.userData.rg=rg;m.add(spr('or',24,.5));hp=70+lvl()*8;r=7;pts=2500}
 m.position.set((Math.random()-.5)*28,(Math.random()-.5)*14,-170);if(type==2)m.position.set(0,0,-170);S.add(m);
 const e={m,type,hp,mhp:hp,r,pts,t:0,sh:1.5,ph:Math.random()*6,vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*2,bump:0,dead:false,base:m.scale.x};E.push(e);if(type==2){boss=e;banner('WARNING: BOSS')}}
function shoot(){const d=aim(),o=new THREE.Vector3(.8*alt,-.6,-1.2).applyMatrix4(cam.matrixWorld);alt*=-1;
 const v=(lockT&&!lockT.dead?lockT.m.position.clone():cam.position.clone().addScaledVector(d,90)).sub(o).normalize().multiplyScalar(135),m=spr('cy',1.9);m.position.copy(o);S.add(m);B.push({m,v,l:1.4});sfx('laser')}
function ebolt(p,off){const m=spr('mg',4);m.add(spr('wh',.55));m.position.copy(p);const t=cam.position.clone();if(off)t.x+=off;S.add(m);EB.push({m,v:t.sub(p).normalize().multiplyScalar(32+lvl()*1.5),l:7})}
function fireM(){if(st!=='play'||mis<=0||shielding)return;mis--;sfx('mis');const d=aim();let best=null,bd=.85;
 for(const e of E){V.copy(e.m.position).sub(cam.position);if(V.z>-6)continue;const dd=V.normalize().dot(d);if(dd>bd){bd=dd;best=e}}
 const m=spr('or',2.6);m.position.copy(cam.position).addScaledVector(d,2);S.add(m);M.push({m,v:d.clone().multiplyScalar(55),t:best,l:5,tr:0})}
function hurtE(e,a){e.hp-=a;e.bump=.18;if(e.hp<=0)e.dead=true}
function hit(a,col){sfx(shielding?'sh':'hurt');if(shielding){sh=Math.max(0,sh-a*.7);flash=.5;$('fl').style.background='radial-gradient(circle,rgba(39,232,255,.0),rgba(39,232,255,.5))'}
 else{hull-=a;try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}flash=.8;shake=.5;$('fl').style.background='radial-gradient(circle,rgba(255,40,40,.0) 30%,rgba(255,40,40,.7))'}}
function over(){st='over';hint('');const nb=score>hi&&score>0,gap=hi-score;if(score>hi){hi=score;try{localStorage.setItem('sic_hi',hi)}catch(e){}}
 $('t').textContent='SHIP LOST';$('s1').textContent=(nb?'NEW BEST! ':'')+'Score '+score+' · Best '+hi;$('s2').textContent=nb?'You reached sector '+lvl()+'. Can you beat it?':'Only '+gap+' points off your best. You reached sector '+lvl()+'.';$('how').style.display='none';$('go').textContent='TAP TO RETRY';$('ov').style.display='flex'}
function start(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}for(const a of [E,B,M,EB,FX,PU])a.splice(0).forEach(o=>S.remove(o.m));
 score=0;combo=0;comboT=0;rapid=0;banner('SECTOR 1');hull=100;sh=100;lock=0;mis=4;kills=0;nextBoss=12;boss=null;spT=1;nx=ny=tnx=tny=0;runT=0;hintI=0;lowS=lowH=false;st='play';setPause(false);$('ov').style.display='none'}
// input
let aimId=null;
function mp(e){tnx=Math.max(-1,Math.min(1,e.clientX/innerWidth*2-1));tny=Math.max(-1,Math.min(1,-(e.clientY/innerHeight*2-1)+(e.pointerType==='touch'?.22:0)))}
$('cv').addEventListener('pointerdown',e=>{aimId=e.pointerId;mp(e);if(e.pointerType==='mouse')fireHold=true});
addEventListener('pointermove',e=>{if(e.pointerId===aimId||e.pointerType==='mouse')mp(e)});
addEventListener('pointerup',e=>{if(e.pointerId===aimId)aimId=null;if(e.pointerType==='mouse')fireHold=false});
const bs=$('bs');bs.addEventListener('pointerdown',e=>{e.stopPropagation();btnSh=true});
['pointerup','pointerleave','pointercancel'].forEach(n=>bs.addEventListener(n,()=>btnSh=false));
$('bm').addEventListener('pointerdown',e=>{e.stopPropagation();fireM()});
const bf=$('bf');bf.addEventListener('pointerdown',e=>{e.stopPropagation();fireHold=true});['pointerup','pointerleave','pointercancel'].forEach(n=>bf.addEventListener(n,()=>fireHold=false));
$('au').addEventListener('pointerdown',e=>{e.stopPropagation();auto=!auto;$('au').textContent='AUTO-FIRE '+(auto?'ON':'OFF');$('bf').style.display=auto?'none':'flex'});
$('pz').addEventListener('pointerdown',e=>{e.stopPropagation();setPause(!paused)});
$('ps').addEventListener('pointerdown',e=>{e.stopPropagation();setPause(false)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true)});
$('ov').addEventListener('pointerdown',e=>{e.stopPropagation();start()});
addEventListener('keydown',e=>{keys[e.code]=1;if(e.code==='Space'){e.preventDefault();if(st!=='play')start()}if(e.code==='KeyM'||e.code==='KeyQ')fireM();if(e.code==='KeyP')setPause(!paused)});
addEventListener('keyup',e=>keys[e.code]=0);
const rc=$('rd').getContext('2d');
function radar(){rc.clearRect(0,0,100,100);rc.strokeStyle='rgba(39,232,255,.5)';rc.lineWidth=1;rc.beginPath();rc.arc(50,92,46,Math.PI,0);rc.stroke();rc.beginPath();rc.arc(50,92,23,Math.PI,0);rc.stroke();
 for(const e of E){const p=e.m.position,x=50+p.x/30*46,y=92+p.z/170*88;rc.fillStyle=e.type==2?'#ff3b2a':e.type==0?'#ff2fb3':'#999';rc.fillRect(x-2,y-2,4,4)}
 rc.fillStyle='#27e8ff';rc.fillRect(48,90,4,4)}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,.033);last=now;if(paused){R.render(S,cam);return}const play=st==='play';
 const spd=play?70+lvl()*4:25;
 for(let i=0;i<NS;i++){const s=sp[i];s.z+=spd*dt;if(s.z>6)rs(i,false);const L=spd*.06,j=i*6;pa[j]=s.x;pa[j+1]=s.y;pa[j+2]=s.z;pa[j+3]=s.x;pa[j+4]=s.y;pa[j+5]=s.z-L}
 sg.attributes.position.needsUpdate=true;
 if(play){const kx=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),ky=(keys.ArrowUp||keys.KeyW?1:0)-(keys.ArrowDown||keys.KeyS?1:0);
  tnx=Math.max(-1,Math.min(1,tnx+kx*1.8*dt));tny=Math.max(-1,Math.min(1,tny+ky*1.8*dt));
  const k=1-Math.exp(-6*dt);nx+=(tnx-nx)*k;ny+=(tny-ny)*k}
 shake=Math.max(0,shake-dt*1.5);
 cam.position.set(nx*5+(Math.random()-.5)*shake,ny*3+(Math.random()-.5)*shake,0);cam.rotation.set(ny*.1,-nx*.15,-nx*.1);cam.updateMatrixWorld();
 $('ch').style.left=((tnx+1)/2*100)+'%';$('ch').style.top=((1-tny)/2*100)+'%';
 if(play){
  runT+=dt;if(hintsOn){if(hintI<HINTS.length&&runT>=HINTS[hintI][0]){hint(HINTS[hintI][1]);hintI++}else if(hintI>0&&runT>=HINTS[hintI-1][0]+4.5)hint('');if(runT>30){hintsOn=false;hint('');try{localStorage.setItem('ss_hints',1)}catch(e){}}}
  if(sh<25&&!lowS){lowS=true;banner('SHIELD LOW')}else if(sh>50)lowS=false;if(hull<30&&!lowH){lowH=true;banner('HULL LOW — GRAB GREEN ORBS')}else if(hull>45)lowH=false;
  const want=(btnSh||keys.ShiftLeft||keys.KeyE)&&lock<=0&&sh>0;shielding=want;
  if(want){sh-=26*dt;if(sh<=0){sh=0;lock=2}}else sh=Math.min(100,sh+(lock>0?8:14)*dt);lock=Math.max(0,lock-dt);
  fireT-=dt;if(!shielding&&(fireHold||auto||keys.Space)&&fireT<=0){shoot();if(lvl()>=4||rapid>0)shoot();fireT=rapid>0?.07:.11}
  misT+=dt;if(mis<4&&misT>9){mis++;misT=0}
  rapid=Math.max(0,rapid-dt);comboT=Math.max(0,comboT-dt);if(comboT<=0)combo=0;
  for(let i=PU.length-1;i>=0;i--){const u=PU[i],p=u.m.position;p.z+=22*dt;p.x+=(cam.position.x-p.x)*1.6*dt;p.y+=(cam.position.y-p.y)*1.6*dt;u.l-=dt;u.m.scale.setScalar(4.5+Math.sin(now*.01)*.7);
   if(p.distanceTo(cam.position)<3.8){sfx('pick');if(u.k==='rep'){hull=Math.min(100,hull+30);banner('HULL REPAIRED')}else if(u.k==='rap'){rapid=8;banner('RAPID FIRE')}else if(u.k==='mis'){mis=Math.min(6,mis+2);banner('MISSILES +2')}else{sh=100;lock=0;banner('SHIELD CHARGED')}S.remove(u.m);u.m.material.dispose();PU.splice(i,1)}
   else if(p.z>12||u.l<=0){S.remove(u.m);u.m.material.dispose();PU.splice(i,1)}}
  spT-=dt;if(spT<=0){spT=Math.max(.5,1.5-lvl()*.1)*(2-ez());if(kills>=nextBoss&&!boss){nextBoss+=12;spawn(2)}else if(!boss||Math.random()<.35)spawn(Math.random()<.6?0:1)}
  for(let i=B.length-1;i>=0;i--){const b=B[i],p=b.m.position,pv=p.clone().addScaledVector(b.v,-dt*.5);p.addScaledVector(b.v,dt);b.l-=dt;let h=false;
   for(const e of E){if(e.dead)continue;const rr=e.r+.9;if(p.distanceToSquared(e.m.position)<rr*rr||pv.distanceToSquared(e.m.position)<rr*rr){hurtE(e,1);h=true;hm=.07;sfx('hit');break}}
   if(h||b.l<=0){S.remove(b.m);B.splice(i,1)}}
  for(let i=M.length-1;i>=0;i--){const m=M[i],p=m.m.position;m.l-=dt;
   if(m.t&&!m.t.dead&&E.includes(m.t)){const d=m.t.m.position.clone().sub(p).normalize();m.v.copy(m.v.clone().normalize().lerp(d,Math.min(1,6*dt)).normalize().multiplyScalar(58))}
   p.addScaledVector(m.v,dt);m.tr-=dt;if(m.tr<=0){m.tr=.03;const f=spr('or',1.5,.8,true);f.position.copy(p);S.add(f);FX.push({m:f,v:new THREE.Vector3(),l:.35,l0:.35,g:0})}
   let bl=m.l<=0;for(const e of E){if(!e.dead&&p.distanceTo(e.m.position)<e.r+1.6){bl=true;break}}
   if(bl){boom(p,16);for(const e of E)if(!e.dead&&p.distanceTo(e.m.position)<e.r+9)hurtE(e,8);S.remove(m.m);M.splice(i,1);shake=Math.max(shake,.25)}}
  for(const e of E){if(e.dead)continue;e.t+=dt;const p=e.m.position,m=e.m;
   if(e.type==1){p.z+=(30+lvl()*2)*dt;p.x+=e.vx*dt;p.y+=e.vy*dt;m.rotation.x+=dt;m.rotation.y+=dt*.7}
   else if(e.type==0){if(e.t<9){if(p.z<-48)p.z+=26*dt;p.x+=Math.sin(e.t*1.5+e.ph)*7*dt;p.y+=Math.cos(e.t*1.1+e.ph)*3.5*dt}
    else{p.z+=34*dt;p.x+=(cam.position.x-p.x)*.9*dt;p.y+=(cam.position.y-p.y)*.9*dt}
    m.lookAt(cam.position);e.sh-=dt;if(e.sh<=0&&p.z>-135&&p.z<-8){e.sh=Math.max(.7,1.7-lvl()*.08)+Math.random()*.5;ebolt(p)}}
   else{if(p.z<-70)p.z+=20*dt;p.x=Math.sin(e.t*.6)*14;p.y=Math.cos(e.t*.8)*6;m.rotation.y+=dt*.4;m.userData.rg.rotation.z+=dt*1.2;
    e.sh-=dt;if(e.sh<=0&&p.z>-100){e.sh=1.2;ebolt(p,-9);ebolt(p,0);ebolt(p,9)}}
   if(e.bump>0){e.bump-=dt;m.scale.setScalar(e.base*(1+e.bump*1.2))}
   if(e.type!==2){if(p.distanceTo(cam.position)<e.r+1.5){hit(25*ez());e.dead=true;boom(p,10)}else if(p.z>14){e.dead=true;e.pass=true}}}
  for(let i=EB.length-1;i>=0;i--){const b=EB[i],p=b.m.position;p.addScaledVector(b.v,dt);b.l-=dt;
   if(p.distanceTo(cam.position)<1.9){hit(12*ez());boom(p,3);S.remove(b.m);EB.splice(i,1)}else if(b.l<=0||p.z>10){S.remove(b.m);EB.splice(i,1)}}
  for(let i=E.length-1;i>=0;i--){const e=E[i];if(!e.dead)continue;
   if(!e.pass){boom(e.m.position,e.type==2?34:e.type==0?11:8);if(shielding||hull>0){}}
   if(!e.pass&&e.hp<=0){combo=comboT>0?Math.min(5,combo+1):1;comboT=2.5;score+=e.pts*combo;kills++;pop(e.m.position,'+'+e.pts*combo,combo>1?'#ff2fb3':'#fff');if(kills%8===0)banner('SECTOR '+lvl());else if(nextBoss-kills===3&&!boss)banner('BOSS INCOMING!');if(Math.random()<(e.type==2?1:.2))drop(e.m.position);if(e===boss){boss=null;mis=Math.min(4,mis+2);hull=Math.min(100,hull+25);shake=.8;banner('BOSS DESTROYED')}}
   if(e===boss)boss=null;S.remove(e.m);E.splice(i,1)}
  if(hull<=0){hull=0;boom(cam.position.clone().add(new THREE.Vector3(0,0,-6)),14);over()}
 }
 for(let i=FX.length-1;i>=0;i--){const f=FX[i];f.l-=dt;f.m.position.addScaledVector(f.v,dt);f.m.material.opacity=Math.max(0,f.l/f.l0);if(f.g)f.m.scale.addScalar(f.g*dt);if(f.l<=0){S.remove(f.m);f.m.material.dispose();FX.splice(i,1)}}
 flash=Math.max(0,flash-dt*2.2);$('fl').style.opacity=flash;$('sd').style.opacity=shielding?1:0;
 $('hb').style.width=hull+'%';$('sb').style.width=sh+'%';$('hb').style.color=hull<30?'var(--rd)':'var(--gr)';
 $('cb').textContent=combo>1?'COMBO ×'+combo:rapid>0?'RAPID FIRE '+rapid.toFixed(0):'';$('cb').style.opacity=(combo>1||rapid>0)?1:0;bnT-=dt;if(bnT<=0)$('bn').style.opacity=0;hm=Math.max(0,hm-dt);$('ch').classList.toggle('hm',hm>0);marks();
 $('scv').textContent=score;$('lvv').textContent=lvl();$('bm').innerHTML='MISSILE<br>×'+mis;
 radar();R.render(S,cam)}
requestAnimationFrame(loop);
