/* Cinematic particle scenes (particles.kind:"cinema"). Director rules: three layers (soft foreground,
   sharp subject, place behind), low eye-level camera, one light accent, one purposeful movement.
   particles: {"kind":"cinema","scene":"ride|dots|tower|platform|street","seed":n, ...} */
import * as THREE from 'three';

const VS=`attribute vec3 aCol;attribute float aPh,aRand;uniform float uT,uSize,uFocus,uForm;varying vec3 vC;varying float vA;
void main(){vec3 p=position+.006*vec3(sin(uT*2.1+aPh),sin(uT*1.7+aPh*2.),cos(uT*2.4+aPh));
vec3 dir=vec3(sin(aPh*7.),.4+aRand,cos(aPh*5.));float f=clamp((uForm-aRand*.4)/.6,0.,1.);f=1.-pow(1.-f,3.);p+=dir*(1.-f)*1.4;
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
float coc=clamp((abs(-mv.z-uFocus)-.9)/3.2,0.,1.);float near=step(-mv.z,uFocus);coc*=mix(.45,2.4,near);
float base=uSize*2560./(-mv.z);gl_PointSize=min(46.,max(1.6,base*(1.+coc*2.2)));
vC=aCol;vA=(1./(1.+coc*coc*5.))*clamp(1.25-(-mv.z)/36.,.14,1.)*(.35+.65*f);}`;
const FS=`uniform float uGain;varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vC,smoothstep(.5,.1,d)*vA*uGain);}`;

const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const io=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};

export function makeCinema({col,rng,POSES,STATIC,W,H}){
return function build(cfg){
  const R=rng((cfg.seed||1)*977+13),side=(cfg.seed||0)%2?-1:1;
  const sc=new THREE.Scene();sc.background=col('#05060a');
  const shared={uT:{value:0},uFocus:{value:7},uForm:{value:0}};
  const cam=new THREE.PerspectiveCamera(46,W/H,.1,90);
  function mk(pos,cols,size,gain,parent=sc){const g=new THREE.BufferGeometry(),n=pos.length/3;
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aCol',new THREE.Float32BufferAttribute(cols,3));
    g.setAttribute('aPh',new THREE.Float32BufferAttribute(Array.from({length:n},()=>R()*6.28),1));g.setAttribute('aRand',new THREE.Float32BufferAttribute(Array.from({length:n},()=>R()),1));
    const m=new THREE.ShaderMaterial({uniforms:{...shared,uSize:{value:size},uGain:{value:gain}},vertexShader:VS,fragmentShader:FS,transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending});
    const o=new THREE.Points(g,m);o.frustumCulled=false;parent.add(o);return o;}
  function builder(){const p=[],c=[];const add=(x,y,z,k)=>{p.push(x,y,z);c.push(k.r,k.g,k.b)};
    const line=(a,b,n,k,j=0)=>{for(let i=0;i<n;i++){const u=R();add(a[0]+(b[0]-a[0])*u+(R()-.5)*j,a[1]+(b[1]-a[1])*u+(R()-.5)*j,a[2]+(b[2]-a[2])*u+(R()-.5)*j,k)}};
    return {p,c,add,line,done:(size,gain,parent)=>mk(p,c,size,gain,parent)};}
  /* animated pose clip -> points */
  function figure(name,x,z,face,hex,gain,ph=0,size=.011,parent=sc){const K=POSES[name]||POSES.stand,k=col(hex),cols=[];
    for(let i=0;i<K.points;i++){const j=.75+R()*.45;cols.push(k.r*j,k.g*j,k.b*j)}
    const o=mk(new Array(K.points*3).fill(0),cols,size,gain,parent);o.position.set(x,0,z);o.rotation.y=face;
    const set=p=>{const f=(p-Math.floor(p))*K.frames,i=Math.floor(f)%K.frames,j=(i+1)%K.frames,w=f-Math.floor(f),n=K.points*3,D=K.data,att=o.geometry.attributes.position,a=att.array;
      for(let v=0;v<n;v++)a[v]=(D[i*n+v]*(1-w)+D[j*n+v]*w)/1000;att.needsUpdate=true;};
    set(ph);return {o,set,ph,x,z};}
  function still(model,hex,hex2,gain,size,parent){const M=STATIC[model];if(!M)return null;const pos=[],cols=[],k=col(hex),w=col(hex2);
    for(let i=0;i<M.points;i++){for(let a=0;a<3;a++)pos.push(M.data[i*3+a]/1000);const q=i%6==0?w:k;cols.push(q.r,q.g,q.b)}return mk(pos,cols,size,gain,parent);}
  /* ---- places ---- */
  const dust=(()=>{const b=builder(),k=col('#3c4a68');for(let i=0;i<4200;i++)b.add((R()-.5)*18,R()*7,R()*22-15,k);for(let i=0;i<2200;i++)b.add((R()-.5)*7,.005,R()*20-12,k);return b.done(.016,1.2);})();
  function street(){const b=builder(),k=col('#3c4a68'),w=col('#7d8db2'),lamp=col('#cfdcff');
    for(const x of [-3,3])b.line([x,.01,-12],[x,.01,6],340,w,.03);
    for(let z=-11;z<5;z+=1.5)b.line([0,.01,z],[0,.01,z+.7],50,k,.03);
    for(const x of [-3.6,3.6])for(const z of [-9,-4]){b.line([x,0,z],[x,3.6,z],300,k,.03);for(let i=0;i<180;i++)b.add(x+(R()-.5)*.28,3.7+(R()-.5)*.18,z+(R()-.5)*.28,lamp);}
    b.done(.016,1.25);}
  function skyline(z=-17,gain=1.6){const b=builder(),k=col('#465a80'),k2=col('#8ea2cc');
    for(let x=-10;x<10;){const w=.9+R()*1.3,h=2+R()*5.5,d=z-R()*3;
      b.line([x,0,d],[x,h,d],110,k,.03);b.line([x+w,0,d],[x+w,h,d],110,k,.03);b.line([x,h,d],[x+w,h,d],80,k2,.03);
      for(let i=0;i<h*14;i++)b.add(x+.1+Math.floor(R()*4)*(w-.2)/3,.3+Math.floor(R()*h*3)/3,d,k);
      x+=w+.15+R()*.3;}
    b.done(.022,gain);}
  function civic(Z=-13){const b=builder(),k=col('#5b7199'),k2=col('#7e93bb');   /* generic columned hall, not a real building */
    for(let i=0;i<8;i++){const x=-4.9+i*1.4;for(const dx of [-.22,0,.22])b.line([x+dx,.9,Z+(dx?0:.2)],[x+dx,5.4,Z+(dx?0:.2)],300,k,.03);b.line([x-.32,5.4,Z],[x+.32,5.4,Z],80,k2);b.line([x-.32,.9,Z],[x+.32,.9,Z],80,k2);}
    for(const y of [5.55,6.25])b.line([-5.6,y,Z],[5.6,y,Z],900,k2,.03);
    b.line([-5.6,6.25,Z],[0,8.1,Z],600,k2,.03);b.line([0,8.1,Z],[5.6,6.25,Z],600,k2,.03);
    for(let s=0;s<4;s++)b.line([-5.9-s*.25,.9-s*.28,Z+s*.4],[5.9+s*.25,.9-s*.28,Z+s*.4],600,k,.02);
    b.done(.022,2.3);}
  /* camera: low, close, slow push with a slight sideways drift */
  function shoot(k,tx,ty,tz,from,to){const m=(a,b)=>a+(b-a)*k;
    cam.position.set(tx+side*m(from[0],to[0]),ty+m(from[1],to[1]),tz+m(from[2],to[2]));cam.lookAt(tx,ty,tz);}
  let upd,focus=null,off=140;

  if(cfg.scene=='dots'){
    /* data only, no people: one dot per case; the difference falls away (or appears) at the key moment */
    skyline(-17,1.25);
    const from=cfg.from||0,to=cfg.to||0,top=Math.max(from,to,1),per=Math.ceil(top/700),nTop=Math.round(top/per),nLow=Math.round(Math.min(from,to)/per),falling=to<from;
    const cols=Math.ceil(Math.sqrt(nTop*.92)),rows=Math.ceil(nTop/cols),sp=Math.min(2.2/cols,2.1/rows);
    const order=Array.from({length:nTop},(_,i)=>i);for(let i=nTop-1;i>0;i--){const j=Math.floor(R()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    const moving=new Set(order.slice(0,nTop-nLow));
    const keep=builder(),move=builder(),w=col('#dfe9ff'),red=col(falling?'#ff3048':'#ffb52e'),seeds=[];
    for(let i=0;i<nTop;i++){const x=(i%cols-(cols-1)/2)*sp,y=2.35-Math.floor(i/cols)*sp,z=-.14*x*x;const isM=moving.has(i),b=isM?move:keep,rr=R();
      for(let j=0;j<16;j++){b.add(x+(R()-.5)*sp*.5,y+(R()-.5)*sp*.5,z+(R()-.5)*.02,isM?red:w);if(isM)seeds.push(rr);}}
    const kp=keep.done(.017,1.25),mv=move.done(.019,1.5),base=Float32Array.from(move.p);
    {const f=builder(),k=col('#6f86b8');for(let i=0;i<70;i++){const x=(R()-.5)*3.4,y=R()*3,z=2.6+R()*2;for(let j=0;j<5;j++)f.add(x+(R()-.5)*.03,y+(R()-.5)*.03,z,k);}f.done(.012,.8);}
    const hit=cfg.hit??.46;
    upd=(u,dur)=>{const q=cl((u/dur-hit)/.38),att=mv.geometry.attributes.position,a=att.array;
      for(let v=0;v<seeds.length;v++){const p=cl(q*1.8-seeds[v]*.8),s=falling?p*p:(1-p)*(1-p);
        a[v*3]=base[v*3]+Math.sin(seeds[v]*40)*.35*s;a[v*3+1]=base[v*3+1]-2.6*s;a[v*3+2]=base[v*3+2]+(.2+seeds[v]*.9)*s;}
      att.needsUpdate=true;mv.material.uniforms.uGain.value=1.6*(falling?1-.8*cl(q*1.15-.15):cl(q*1.6));
      shoot(io(u/dur),0,1.2,0,[.9,-.1,9.3],[.15,-.2,8.6]);
      return [{s:per>1?`EACH DOT ≈ ${per} ${cfg.units||'CASES'}`:`EACH DOT = 1 ${cfg.unit||'CASE'}`,y:520,a:cl((u-.4)/.4)}];};
    off=90;
  }
  else if(cfg.scene=='tower'){
    /* a tower whose floors light up toward the record line */
    skyline(-20,1.2);street();
    const Z=-6,N=24,fh=.165,wd=1.8,level=cl(cfg.level??.95),edge=builder(),k=col('#8ea6d8');
    for(const x of [-wd/2,wd/2])for(const z of [Z-.5,Z+.5])edge.line([x,0,z],[x,N*fh,z],420,k,.02);
    for(let i=0;i<=N;i++)edge.line([-wd/2,i*fh,Z+.5],[wd/2,i*fh,Z+.5],70,col('#4d618c'),.008);
    edge.done(.024,2.4);
    const floors=[];for(let i=0;i<N;i++){const b=builder(),a=col('#ffb52e');for(let x=-wd/2+.09;x<wd/2-.1;x+=.2)for(let j=0;j<34;j++)b.add(x+R()*.13,i*fh+.05+R()*(fh-.1),Z+.5,a);floors.push(b.done(.024,0));}
    const rec=builder();for(let x=-1.6;x<1.6;x+=.2)rec.line([x,N*fh+.05,Z+.5],[x+.11,N*fh+.05,Z+.5],45,col('#ffffff'),.012);const rl=rec.done(.024,1.2);
    const ppl=[figure('walk',-3.0,-.4,1.57,'#7a95cc',.9,.1),figure('walk',3.2,-2.2,-1.57,'#7a95cc',.9,.6),figure('stand',side*1.7,2.4,Math.PI,'#7a95cc',.8,.3)];
    upd=(u,dur)=>{const lit=level*N*io((u-.2)/(dur*.72));
      floors.forEach((f,i)=>f.material.uniforms.uGain.value=2.1*cl(lit-i));rl.material.uniforms.uGain.value=.55+.5*cl(lit-level*N+1.5);
      ppl[0].set(u/1.2+.1);ppl[0].o.position.x=ppl[0].x+u*.45;ppl[1].set(u/1.2+.6);ppl[1].o.position.x=ppl[1].x-u*.45;
      const k=io(u/dur);shoot(k,0,2.2,Z,[1.9,-1.4,16.2],[.5,-1.55,14.8]);return [];};
    off=130;
  }
  else if(cfg.scene=='platform'){
    /* people waiting, no train: the platform edge is the only lit element */
    const b=builder(),k=col('#51648c'),k2=col('#8294bc');
    for(let z=-18;z<7;z+=2.6){for(const dx of [-.12,.12])b.line([-1.9+dx,0,z],[-1.9+dx,3.4,z],200,k2,.02);b.line([-2.1,3.4,z],[-1.7,3.4,z],40,k2);}
    for(const x of [1.75,2.95])b.line([x,-.55,-20],[x,-.55,7],700,k2,.015);
    for(let z=-20;z<7;z+=.55)b.line([1.5,-.6,z],[3.2,-.6,z],45,k,.03);
    for(const y of [-.55,3.3])b.line([3.8,y,-20],[3.8,y,7],500,k,.03);
    for(let z=-20;z<7;z+=1.8)b.line([3.8,-.55,z],[3.8,3.3,z],70,k,.02);
    for(let i=0;i<1600;i++)b.add(-2.6+R()*3.7,.004,R()*24-18,k);
    b.line([-2.4,3.6,-20],[-2.4,3.6,7],400,k,.03);b.done(.017,1.5);
    const e=builder(),a=col('#ffb52e');for(let j=0;j<4;j++)e.line([1.12+j*.035,.01,-20],[1.12+j*.035,.01,7],1100,a,.012);const edge=e.done(.016,.9);
    const ppl=[['stand',.55,-.2,1.75,1.5],['stand',-.45,-1.5,1.3,1.1],['stand',.7,-3.4,1.5,1.0],['stand',-.9,-4.6,2.2,.9],['stand',.35,-7,1.6,.9],['stand',-.35,1.9,2.5,1.0]]
      .map(([n,x,z,f,g],i)=>figure(n,x,z,f,i?'#8aa4da':'#eef4ff',g,i*.17,.0115));
    const walker=figure('walk',-1.2,-9,0,'#8aa4da',.9,.2);
    upd=(u,dur)=>{ppl.forEach((p,i)=>p.set(u/3.4+i*.17));walker.set(u/1.2);walker.o.position.z=-9+u*.7;
      /* a slow check down the tunnel: the lead rider turns toward where the train would come */
      const q=io((u/dur-.35)/.25);ppl[0].o.rotation.y=1.75+1.1*q;
      edge.material.uniforms.uGain.value=.8+.2*Math.sin(u*3.2)+.35*q;
      const k=io(u/dur);cam.position.set(2.2-.5*k,1.5-.08*k,6.8-1.5*k);cam.lookAt(0,1.05,-1.2);return [];};
    off=150;
  }
  else if(cfg.scene=='ride'){
    /* a rider arrives and stops; used for bike / e-bike / delivery stories */
    cfg.backdrop=='civic'?civic():skyline(-16,1.8);street();
    const YAW=Math.atan2(-5,7.2),subject=new THREE.Group(),refl=new THREE.Group();sc.add(subject);sc.add(refl);
    const rider=figure('bike',0,0,0,'#ffc25a',1.45,0,.0115,subject);
    const bike=still('ebike','#f59a12','#fff0cf',1.55,.0115,subject);
    for(const src of [rider.o,bike].filter(Boolean)){const m=src.material.clone();m.uniforms={...shared,uSize:{value:.012},uGain:{value:.13}};const o=new THREE.Points(src.geometry,m);o.frustumCulled=false;o.scale.y=-.8;refl.add(o);}
    const ppl=[figure('stand',.15,3.7,2.4,'#7a95cc',1.15,0),figure('stand',2.15,2.7,-.5,'#7a95cc',.95,.4),figure('stand',-4.6,-3.2,.9,'#8fa3cc',.6,.7),figure('walk',3.0,-7.4,-1.57,'#8fa3cc',.8,.2)];
    upd=(u,dur)=>{const STOP=dur*(cfg.hit??.58),q=cl(u/STOP),e=1-Math.pow(1-q,2.4),x=1.25*(1-e),z=1.2-1.8*(1-e);
      for(const o of [subject,refl]){o.position.set(x,0,z);o.rotation.y=YAW;}
      rider.set((.15+2.2*e)/4.5);ppl.forEach((p,i)=>p.set(i==3?u/1.2:u/3.2+i*.2));ppl[3].o.position.x=3-u*.75;
      const k=io(u/dur);cam.position.set(side*0+2.9-.7*k,1.2-.12*k,6.7-1.2*k);
      cam.position.sub(new THREE.Vector3(-.06,0,1.2)).multiplyScalar(1.34).add(new THREE.Vector3(-.06,0,1.2));cam.lookAt(-.06,.95,1.2);
      focus=Math.max(4.6,Math.hypot(cam.position.x-x,cam.position.z-z));return [];};
    off=150;
  }
  else {
    /* "street": any other story; people pass a single lit doorway */
    skyline(-18,1.4);street();
    const door=new THREE.Group();door.position.set(0,0,-2.6);sc.add(door);
    const d=builder(),a=col('#ffb52e');for(const x of [-.65,.65])d.line([x,0,0],[x,2.35,0],700,a,.03);d.line([-.65,2.35,0],[.65,2.35,0],500,a,.03);
    for(let i=0;i<2200;i++)d.add((R()-.5)*1.2,R()*2.25,-.05,a);d.done(.014,.8,door);
    const ppl=[[-2.2,-.8,1.57],[2.4,-1.6,-1.57],[-3,-4.5,1.57]].map(([x,z,f],i)=>figure('walk',x,z,f,'#8aa4da',1.0,i*.3));
    const fg=figure('stand',side*1.2,2.8,Math.PI,'#7a95cc',.9,.5);
    upd=(u,dur)=>{ppl.forEach((p,i)=>{p.set(u/1.2+p.ph);p.o.position.x=p.x+(p.x<0?1:-1)*u*.5;});fg.set(u/3.4+.5);
      shoot(io(u/dur),0,1.2,-1,[1.6,0,9.2],[.5,-.15,8]);focus=cam.position.distanceTo(door.position);return [];};
  }
  return {sc,cam,render(gl,u,t,dur){
    shared.uT.value=t;shared.uForm.value=cl(.55+u/1.0);focus=null;
    const labels=upd(Math.max(0,u),Math.max(1,dur));
    cam.setViewOffset(W,H,0,off,W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const aim={dots:()=>cam.position.length(),tower:()=>Math.hypot(cam.position.x,cam.position.z+6),platform:()=>Math.hypot(cam.position.x-.5,cam.position.z+.4)}[cfg.scene];
    shared.uFocus.value=focus??(aim?aim():7);
    gl.render(sc,cam);return labels;}};
};}
