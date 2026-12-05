import * as THREE from 'three';
const W=1080,H=1920,DUR=7;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(11),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const r=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});r.setSize(W,H);r.setClearColor(0,1);
const sc=new THREE.Scene();sc.fog=new THREE.Fog(0x000000,14,58);
const cam=new THREE.PerspectiveCamera(58,W/H,.1,120);
const dot=document.createElement('canvas');dot.width=dot.height=64;{const c=dot.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.35,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}
const tex=new THREE.CanvasTexture(dot);
const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
const pm=(color,size,op)=>new THREE.PointsMaterial({color,size,opacity:op,map:tex,...add});
const geo=a=>new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(a,3));
const lm=(color,op)=>new THREE.LineBasicMaterial({color,opacity:op,...add});
function glow(color,s,op){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color,opacity:op,...add}));m.scale.set(s,s,1);return m}
function pool(color,w,d){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:tex,color,opacity:.3,...add}));m.rotation.x=-Math.PI/2;m.position.y=.02;return m}
function car(color,police){const g=new THREE.Group(),P=[];
 // side profile (z: front is -), extruded across width
 const prof=[[-2.2,.35],[-2.2,.75],[-1.95,.92],[-.95,1.02],[-.35,1.52],[.95,1.52],[1.55,1.08],[2.15,1.0],[2.2,.35]];
 const sh=new THREE.Shape(prof.map(p=>new THREE.Vector2(p[0],p[1])));
 const eg=new THREE.ExtrudeGeometry(sh,{depth:1.8,bevelEnabled:false});eg.translate(0,0,-.9);eg.rotateY(-Math.PI/2);
 g.add(new THREE.Mesh(eg,new THREE.MeshBasicMaterial({color:police?0x061434:color===0xff2440?0x4a0612:0x080a10})));
 g.add(new THREE.LineSegments(new THREE.EdgesGeometry(eg,20),lm(color,.95)));
 const pos=eg.attributes.position,tris=[],ar=[];let tot=0;
 for(let i=0;i<pos.count;i+=3){const a=V().fromBufferAttribute(pos,i),b=V().fromBufferAttribute(pos,i+1),c=V().fromBufferAttribute(pos,i+2);const s=b.clone().sub(a).cross(c.clone().sub(a)).length();tot+=s;tris.push([a,b,c]);ar.push(tot)}
 for(let i=0;i<4200;i++){const q=R()*tot,k=ar.findIndex(v=>v>=q),[a,b,c]=tris[k];let u=R(),v=R();if(u+v>1){u=1-u;v=1-v}const p=a.clone().addScaledVector(b.clone().sub(a),u).addScaledVector(c.clone().sub(a),v);P.push(p.x,p.y,p.z)}
 g.add(new THREE.Points(geo(P),pm(color,.045,.55)));
 const wheels=[];for(const x of[-.92,.92])for(const z of[-1.42,1.42]){const W_=[];for(let i=0;i<260;i++){const a=R()*6.283,rr=i<170?.4:.4*Math.sqrt(R());W_.push(0,Math.sin(a)*rr,Math.cos(a)*rr)}
  for(let s=0;s<5;s++)for(let i=0;i<14;i++){const a=s*1.2566,q=i/14*.36;W_.push(0,Math.sin(a)*q,Math.cos(a)*q)}
  const w=new THREE.Points(geo(W_),pm(0xdde6ff,.05,.7));w.position.set(x,.4,z);g.add(w);wheels.push(w)}
 const tails=[];for(const x of[-.65,.65]){const t=glow(0xff1830,police?.26:.6,police?.6:.95);t.position.set(x,.82,2.24);g.add(t);tails.push(t);const h=glow(0xdfe8ff,.42,.6);h.position.set(x,.7,-2.24);g.add(h)}
 const beam=pool(0xbfd0ff,2.6,7);beam.position.z=-5;g.add(beam);
 let bar;if(police){const lb=new THREE.Mesh(new THREE.BoxGeometry(1.3,.12,.3),new THREE.MeshBasicMaterial({color:0xcfe0ff}));lb.position.set(0,1.6,.2);g.add(lb);bar=[glow(0x2f7bff,1.15,1),glow(0xdfe8ff,.65,1)];bar[0].position.set(-.45,1.68,.2);bar[1].position.set(.45,1.68,.2);g.add(...bar);const p=pool(0x2f7bff,9,9);g.add(p);bar.push(p)}
 else{const p=pool(0xff1030,4,5);p.position.z=2.4;g.add(p)}
 sc.add(g);return{g,wheels,bar}}
const sus=car(0xff2440,false),p1=car(0x2f86ff,true),p2=car(0x2f86ff,true);
const civ=[car(0x7d8494,false),car(0x7d8494,false),car(0x7d8494,false)];
// street + buildings, scrolling
const SPAN=96,world=[];
function item(o,x,z0){sc.add(o);o.position.x=x;world.push([o,z0])}
for(let i=0;i<24;i++)for(const x of[-2.1,2.1])item(new THREE.LineSegments(geo([0,.01,-1,0,.01,1]),lm(0xaab4cc,.8)),x,i*4);
for(const x of[-6.4,6.4]){const l=new THREE.LineSegments(geo([x,.01,-90,x,.01,30]),lm(0x5b6785,.7));sc.add(l)}
for(let i=0;i<16;i++)for(const s of[-1,1]){const w=3+R()*2,h=4+R()*11,d=4.4;const b=new THREE.BoxGeometry(w,h,d);b.translate(0,h/2,0);const g=new THREE.Group();
 g.add(new THREE.Mesh(b,new THREE.MeshBasicMaterial({color:0x02040a})),new THREE.LineSegments(new THREE.EdgesGeometry(b),lm(0x33436b,.75)));
 const A=[],B=[];for(let y=1;y<h-.5;y+=.75)for(let z=-1.8;z<2;z+=.7){const q=R();if(q<.22)(q<.05?B:A).push(-s*(w/2+.02),y,z)}
 g.add(new THREE.Points(geo(A),pm(0x6f86bb,.17,.75)),new THREE.Points(geo(B),pm(0xffc36b,.2,.8)));item(g,s*(8.2+w/2),i*6+(s>0?3:0))}
for(let i=0;i<8;i++)for(const s of[-1,1]){const g=new THREE.Group();g.add(new THREE.LineSegments(geo([0,0,0,0,4.6,0,0,4.6,0,-s*1.1,4.6,0]),lm(0x56627f,.8)));const l=glow(0xffd39a,1.1,.7);l.position.set(-s*1.1,4.55,0);const p=pool(0xffb866,4,4);p.position.x=-s*1.4;p.material.opacity=.16;g.add(l,p);item(g,s*7,i*12)}
// sparks / exhaust with swirl
const NS=2400,sp=new Float32Array(NS*3),seed=[...Array(NS)].map(()=>[R(),R(),R(),R()]);
const sg=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(sp,3));
const smoke=new THREE.Points(sg,pm(0x8fa0c8,.09,.32));smoke.frustumCulled=false;sc.add(smoke);
// light streaks behind suspect
const streaks=[-.65,.65].map(()=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(30)].map(()=>V(0,0,0))),lm(0xff2038,.75));l.frustumCulled=false;sc.add(l);return l});
const sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const susX=t=>2.1*sm((t-1.4)/.9)-4.2*sm((t-3.8)/1)+.12*Math.sin(t*3.1);
const susZ=t=>-6-2.5*sm((t-4.6)/2.4)+.4*Math.sin(t*1.7);
function place(c,x,z,vx,t){c.g.position.set(x,Math.abs(Math.sin(t*23+z))*.018,z);c.g.rotation.y=-vx*.07;c.g.rotation.z=vx*.012;for(const w of c.wheels)w.rotation.x=-t*34}
const keys=[[0,[1.8,2.6,15],[0,.9,-4]],[2.3,[-6,2.4,9],[.4,.8,-3]],[4.4,[-9.5,4,1],[0,.6,-3]],[5.2,[-5,6,10],[0,.2,-4]],[6,[1,8.5,14],[0,0,-5]],[7,[1,12,17],[0,0,-9]]];
function path(t,k){let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const p=n=>V(...keys[Math.min(keys.length-1,Math.max(0,n))][k]);const u=Math.min(1,(t-keys[i][0])/(keys[i+1][0]-keys[i][0]));const a=p(i-1),b=p(i),c=p(i+1),d=p(i+2);const f=(a,b,c,d)=>.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u);return V(f(a.x,b.x,c.x,d.x),f(a.y,b.y,c.y,d.y),f(a.z,b.z,c.z,d.z))}
const out=document.getElementById('c').getContext('2d');
window.frame=t=>{
 const dist=t*24;for(const[o,z0]of world)o.position.z=((z0+dist)%SPAN)-78;
 const vx=(f,t)=>(f(t+.05)-f(t-.05))/.1;
 const x1=u=>susX(u-.42)*.95, x2=u=>-2.2+3.6*sm((u-2.9)/1.2)+.1*Math.sin(u*2.3);
 place(sus,susX(t),susZ(t),vx(susX,t),t);
 place(p1,x1(t),1.6-1.9*sm((t-2)/2.4),vx(x1,t),t);
 place(p2,x2(t),10-4*sm((t-1)/3),vx(x2,t),t);
 [p1,p2].forEach((c,i)=>{const on=Math.floor(t*7+i)%2;c.bar[0].material.opacity=on?1:.12;c.bar[1].material.opacity=on?.1:.95;c.bar[2].material.opacity=on?.34:.08});
 // civilians: slower traffic in outer lanes, passed by
 [[-4.3,-22],[4.3,-48],[-4.3,-70]].forEach(([x,z],i)=>place(civ[i],x,z+t*10,0,t*.5));
 const cars=[sus,p1,p2];
 for(let i=0;i<NS;i++){const[a,b,c,d]=seed[i],k=cars[i%3].g.position,age=(t*1.6+a)%1,x=k.x+(b<.5?-.9:.9),z=k.z+1.6+age*5.5;
  sp[i*3]=x+Math.sin(z*2.1+t*5+d*6)*age*.45+(c-.5)*age*.7;sp[i*3+1]=.12+age*age*.9*d+Math.cos(z*1.7-t*4+c*6)*age*.15;sp[i*3+2]=z}
 sg.attributes.position.needsUpdate=true;
 streaks.forEach((l,j)=>{const p=l.geometry.attributes.position;for(let i=0;i<30;i++){const u=t-i*.012;p.setXYZ(i,susX(u)+(j?.65:-.65),.82,susZ(t)+2.24+i*.2)}p.needsUpdate=true});
 const cp=path(t,1),lk=path(t,2);cp.x+=Math.sin(t*31)*.012;cp.y+=Math.sin(t*27)*.012;cam.position.copy(cp);cam.lookAt(lk);
 r.render(sc,cam);
 out.globalCompositeOperation='source-over';const bg=out.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#03050c');bg.addColorStop(.45,'#0b1124');bg.addColorStop(1,'#020308');out.fillStyle=bg;out.fillRect(0,0,W,H);
 out.globalCompositeOperation='lighter';out.drawImage(r.domElement,0,0);
 out.filter='blur(16px)';out.globalAlpha=.6;out.drawImage(r.domElement,0,0);out.filter='none';out.globalAlpha=1;
 out.globalCompositeOperation='source-over';
 const v=out.createRadialGradient(540,960,500,540,960,1150);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.75)');out.fillStyle=v;out.fillRect(0,0,W,H);
 out.font='600 28px Inter';out.textAlign='center';out.fillStyle='rgba(255,255,255,.72)';out.fillText('ILLUSTRATION · NOT A REAL EVENT',540,150);
 const f=Math.max(1-t/.35,(t-(DUR-.4))/.4,0);if(f>0){out.fillStyle=`rgba(0,0,0,${Math.min(1,f)})`;out.fillRect(0,0,W,H)}
 return document.getElementById('c').toDataURL('image/jpeg',.93)};
window.N=0;window.READY=true;
