/* Cinematic particle scenes (particles.kind:"cinema"). Director rules: three layers (soft foreground,
   sharp subject, place behind), low eye-level camera, one light accent, one purposeful movement.
   particles: {"kind":"cinema","scene":"ride|chase|dots|tower|platform|street","seed":n, ...} */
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
  /* ---- detailed lit surfaces (5 Dec 2026): dense points sampled from real geometry with surface normals,
     opaque with depth test, key/fill/rim/gloss lighting. Build the story's own object from boxes, extrusions, tori.
     gloss: >=0 paint/glass/metal shine; -1 / -2 alternating beacons; -3 steady lamp. ---- */
  const DVS=`attribute vec3 c,n;attribute float gl;uniform float uT,uMir,uTop;varying vec3 v;varying float a;
void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 N=normalize(mat3(modelMatrix)*n),V=normalize(cameraPosition-w.xyz);
vec3 K=normalize(vec3(-.45,.75,.5)),F=normalize(vec3(.9,.2,-.35)),L2=normalize(vec3(.6,.35,.7)),Rf=reflect(-V,N);
float dif=max(dot(N,K),0.),fr=pow(1.-max(dot(N,V),0.),3.),g=max(gl,0.),flip=step(.5,fract(uT*3.5));
float sp=pow(max(dot(Rf,K),0.),30.)+.6*pow(max(dot(Rf,L2),0.),60.),strip=smoothstep(.1,0.,abs(Rf.y-.28))*.5+smoothstep(.06,0.,abs(Rf.y-.62))*.3;
v=c*(.28+dif+.35*max(dot(N,F),0.))+g*(vec3(.8,.88,1.)*sp*.7+vec3(.28,.45,.85)*strip*(.35+fr)+vec3(.2,.38,.9)*fr*.5);
v+=mix(vec3(1.,.05,.1),vec3(.1,.35,1.),flip)*uTop*smoothstep(1.,1.65,position.y)*max(N.y,0.)*.3;
if(gl<-2.5)v=c*1.25;else if(gl<-1.5)v=c*(flip>.5?1.5:.18);else if(gl<-.5)v=c*(flip<.5?1.5:.18);
v*=mix(.6,1.,smoothstep(0.,.6,position.y));
a=1.;if(uMir>.5){w.y=-w.y;a=.06*(1.-smoothstep(0.,1.1,position.y));}
vec4 mv=viewMatrix*w;gl_Position=projectionMatrix*mv;gl_PointSize=max(1.5,72./(-mv.z));}`;
  const DFS=`varying vec3 v;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(v*(1.-d*.35),a);}`;
  function detail(){const P=[],C=[],N=[],G=[];const V=()=>new THREE.Vector3();
    function add(geo,count,color,gloss=1,warp){geo=geo.index?geo.toNonIndexed():geo;const p=geo.attributes.position;
      if(warp){for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i);warp(v);p.setXYZ(i,v.x,v.y,v.z);}}
      geo.computeVertexNormals();const nn=geo.attributes.normal,acc=[];let tot=0;
      for(let i=0;i<p.count;i+=3){const a=V().fromBufferAttribute(p,i),b=V().fromBufferAttribute(p,i+1),c=V().fromBufferAttribute(p,i+2);tot+=b.sub(a).cross(c.sub(a)).length();acc.push(tot);}
      for(let k=0;k<count;k++){const q=R()*tot;let lo=0,hi=acc.length-1;while(lo<hi){const m=(lo+hi)>>1;if(acc[m]<q)lo=m+1;else hi=m;}
        let u=R(),v=R();if(u+v>1){u=1-u;v=1-v;}const pt=V(),n=V();[1-u-v,u,v].forEach((f,j)=>{pt.addScaledVector(V().fromBufferAttribute(p,lo*3+j),f);n.addScaledVector(V().fromBufferAttribute(nn,lo*3+j),f);});n.normalize();
        P.push(pt.x,pt.y,pt.z);N.push(n.x,n.y,n.z);C.push(...(typeof color==='function'?color(pt):color));G.push(gloss);}}
    function done(parent,{mirror=true,top=0}={}){const g=new THREE.BufferGeometry();
      for(const [nm,arr,k] of [['position',P,3],['c',C,3],['n',N,3],['gl',G,1]])g.setAttribute(nm,new THREE.Float32BufferAttribute(arr,k));
      for(const m of mirror?[0,1]:[0]){const mat=new THREE.ShaderMaterial({uniforms:{uT:shared.uT,uMir:{value:m},uTop:{value:top}},vertexShader:DVS,fragmentShader:DFS,
          transparent:!!m,depthWrite:!m,blending:m?THREE.AdditiveBlending:THREE.NormalBlending});
        const o=new THREE.Points(g,mat);o.frustumCulled=false;parent.add(o);}}
    return {add,done};}
  /* sedan built from its side profile (front +z): paint, glass, doors, wheels, lamps, optional police bar */
  function sedan(parent,{paint,panel=null,police=false,dense=1}){
    const side=(draw,width,bevel)=>{const s=new THREE.Shape();draw(s);const e=new THREE.ExtrudeGeometry(s,{depth:width-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:6,curveSegments:24});
      e.translate(0,0,-(width-2*bevel)/2);e.rotateY(-Math.PI/2);return e;};
    const WB=1.45,body=detail(),n=x=>Math.round(x*dense),GLASS=[.015,.03,.06];
    body.add(side(s=>{s.moveTo(-2.35,.42);s.lineTo(-2.38,.78);s.quadraticCurveTo(-2.34,1,-2.05,1.02);s.lineTo(-1.2,1.05);s.lineTo(.95,1.03);s.quadraticCurveTo(1.9,.98,2.28,.82);s.quadraticCurveTo(2.42,.66,2.36,.36);
      s.lineTo(WB+.47,.34);s.absarc(WB,.34,.47,0,Math.PI,false);s.lineTo(-WB+.47,.34);s.absarc(-WB,.34,.47,0,Math.PI,false);s.lineTo(-2.35,.42);},1.9,.17),n(60000),
      p=>panel&&p.y>.55&&p.y<1.04&&p.z>-1&&p.z<.9&&Math.abs(p.x)>.8?panel:paint);
    body.add(side(s=>{s.moveTo(-1.45,1);s.quadraticCurveTo(-1,1.5,-.65,1.58);s.quadraticCurveTo(0,1.66,.42,1.56);s.quadraticCurveTo(.8,1.35,1.18,1);s.lineTo(-1.45,1);},1.74,.12),n(30000),
      p=>(Math.abs(p.x)>.62&&p.y<1.52&&p.y>1.07&&p.z>-1.12&&p.z<.9&&Math.abs(p.z+.12)>.055)||(p.y>1.1&&p.y<1.54&&Math.abs(p.x)<.64&&(p.z>.45||p.z<-.7))?GLASS:paint,
      1.4,v=>{v.x*=1-.2*cl((v.y-1.02)/.6);});
    const box=(w,h,d,x,y,z,col_,gl,count)=>{const b=new THREE.BoxGeometry(w,h,d);b.translate(x,y,z);body.add(b,n(count),col_,gl);};
    if(police){box(1.25,.07,.34,0,1.67,-.1,[.1,.1,.13],1,400);box(.55,.13,.28,-.33,1.75,-.1,[1,.06,.1],-1,1100);box(.55,.13,.28,.33,1.75,-.1,[.15,.4,1],-2,1100);}
    for(const x of [-.66,.66]){box(.34,.12,.05,x,.76,2.37,[1,.96,.82],-3,500);box(.34,.13,.05,x,.82,-2.38,[1,.05,.08],-3,500);}
    box(.75,.17,.05,0,.6,2.38,[.02,.02,.03],.4,350);for(const x of [-.98,.98])box(.16,.11,.2,x,1.12,.82,paint,1,220);
    body.done(parent,{top:police?1:0});
    const wheels=[];for(const x of [-.86,.86])for(const z of [-WB,WB]){const w=new THREE.Group();w.position.set(x,.41,z);parent.add(w);const d=detail();
      const t=new THREE.TorusGeometry(.3,.11,14,48);t.rotateY(Math.PI/2);d.add(t,n(2600),[.035,.037,.045],.25);
      const rim=new THREE.RingGeometry(.05,.22,48,4);rim.rotateY(Math.sign(x)*Math.PI/2);rim.translate(Math.sign(x)*.115,0,0);
      d.add(rim,n(1300),p=>{const a=Math.atan2(p.y,p.z),r=Math.hypot(p.y,p.z);return r>.18||r<.08||Math.cos(a*5)>.55?[.75,.79,.86]:[.04,.04,.05];},2);
      d.done(w,{mirror:false});wheels.push(w);}
    return wheels;}
  /* ---- story-specific scenes ---- */
  /* lettering made of points, so signs belong to the particle world */
  function words(str,x,y,z,h,hex,gain=1.5,parent=sc,step=1){
    const c=document.createElement('canvas'),g=c.getContext('2d'),F='900 96px IB, Arial';g.font=F;
    c.width=Math.ceil(g.measureText(str).width)+8;c.height=120;g.font=F;g.fillStyle='#fff';g.textBaseline='middle';g.fillText(str,4,62);
    const d=g.getImageData(0,0,c.width,c.height).data,b=builder(),k=col(hex),sc_=h/72;
    for(let j=0;j<c.height;j+=step)for(let i=0;i<c.width;i+=step)if(d[(j*c.width+i)*4+3]>128)b.add(x+(i-c.width/2)*sc_,y-(j-60)*sc_,z,k);
    return b.done(.0095,gain,parent);}
  const rect=(b,x0,y0,x1,y1,z,k,n=90)=>{b.line([x0,y0,z],[x1,y0,z],n,k,.012);b.line([x0,y1,z],[x1,y1,z],n,k,.012);b.line([x0,y0,z],[x0,y1,z],n,k,.012);b.line([x1,y0,z],[x1,y1,z],n,k,.012);};
  const ring=(b,x,y,z,r,k,n=220)=>{for(let i=0;i<n;i++){const a=R()*6.283;b.add(x+r*Math.cos(a),y+r*Math.sin(a),z+(R()-.5)*.03,k)}};
  const disc=(b,x,y,z,r,k,n)=>{for(let i=0;i<n;i++){const a=R()*6.283,q=Math.sqrt(R())*r;b.add(x+q*Math.cos(a),y+q*Math.sin(a),z,k)}};
  const view=(u,dur,from,to,tx,ty,tz)=>{const k=io(u/dur),m=i=>from[i]+(to[i]-from[i])*k;cam.position.set(m(0),m(1),m(2));cam.lookAt(tx,ty,tz);focus=Math.hypot(m(0)-tx,m(2)-tz);return [];};
  /* camera: low, close, slow push with a slight sideways drift */
  function shoot(k,tx,ty,tz,from,to){const m=(a,b)=>a+(b-a)*k;
    cam.position.set(tx+side*m(from[0],to[0]),ty+m(from[1],to[1]),tz+m(from[2],to[2]));cam.lookAt(tx,ty,tz);}
  let upd,focus=null,off=140;
  const lerp=(a,b,k)=>a.map((v,j)=>v+(b[j]-v)*k);
  const box=(b,x0,x1,y0,y1,z0,z1,k,n)=>{for(let i=0;i<n;i++)b.add(x0+R()*(x1-x0),y0+R()*(y1-y0),z0+R()*(z1-z0),k);};
  const gain=(o,v)=>{o.material.uniforms.uGain.value=v;};
  /* director: a shot list with hard cuts; one move per shot, eased, with a small handheld breath; optional rack focus */
  function shots(u,dur,L){const f=u/dur;let i=L.length-1;while(i>0&&f<L[i].t)i--;const S=L[i],t1=L[i+1]?L[i+1].t:1,q=cl((f-S.t)/(t1-S.t)),k=.45*q+.55*io(q);
    const p=lerp(S.from,S.to,k),l=lerp(S.look,S.look2||S.look,k);
    cam.position.set(p[0]+Math.sin(u*1.3)*.012,p[1]+Math.sin(u*.9+1)*.009,p[2]);cam.lookAt(l[0],l[1],l[2]);
    cam.fov=S.fov||46;if(S.off!=null)off=S.off;
    focus=S.focus?S.focus[0]+(S.focus[1]-S.focus[0])*io(cl((q-(S.rack||0))/.35)):Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]);
    return i;}

  if(cfg.scene=='crash'){
    /* night intersection after the crash: street signs, the two vehicle types from the police account standing apart,
       a cordon tape and emergency light far off. No impact, no motion of vehicles, no people. */
    skyline(-18,1.0);
    const road=builder(),k=col('#6c80ad'),y_=col('#ffb52e'),cw=col('#56648a'),g=col('#9fb0d4');
    for(const z of [-3.2,.4]){road.line([-9,.01,z],[-1.8,.01,z],500,k,.03);road.line([1.8,.01,z],[9,.01,z],500,k,.03);}
    for(const x of [-1.8,1.8]){road.line([x,.01,-14],[x,.01,-3.2],500,k,.03);road.line([x,.01,.4],[x,.01,7],500,k,.03);}
    for(let x=-8;x<8;x+=1)if(Math.abs(x+.3)>2)road.line([x,.01,-1.4],[x+.55,.01,-1.4],45,y_,.02);
    for(let z=-13;z<6;z+=1)if(z<-3.6||z>.4)road.line([0,.01,z],[0,.01,z+.5],40,k,.02);
    for(const cx of [-2.45,2.45])for(let z=-3.0;z<.3;z+=.36)box(road,cx-.3,cx+.3,.01,.012,z,z+.18,cw,110);
    for(const cz of [-3.75,.95])for(let x=-1.6;x<1.6;x+=.36)box(road,x,x+.18,.01,.012,cz-.3,cz+.3,cw,110);
    /* wet asphalt: light streaks running toward the lens */
    road.line([2.6,.01,-3.9],[2.6,.01,-.8],320,col('#6b6346'),.16);road.line([-1.15,.01,-3.3],[-1.15,.01,-.9],260,col('#1f6b4a'),.18);
    road.line([1.0,.01,-3.3],[1.0,.01,-1.6],160,col('#6b4a1c'),.12);
    road.done(.017,1.5);
    /* SUV: tall boxy body, upright tailgate */
    const car=new THREE.Group();sc.add(car);const cb=builder(),cl_=col('#a9c6ff'),ch=col('#ffffff');
    const side=[[-1.15,.3],[-1.17,.78],[-1.08,1.38],[.28,1.38],[.62,.9],[1.12,.8],[1.17,.3],[-1.15,.3]];
    for(const z of [-.45,.45]){for(let i=0;i<side.length-1;i++)cb.line([side[i][0],side[i][1],z],[side[i+1][0],side[i+1][1],z],300,ch,.014);
      cb.line([-1.14,.84,z],[.62,.9,z],240,cl_,.014);for(const x of [-.55,-.05])cb.line([x,.34,z],[x,1.36,z],130,cl_,.012);
      for(let i=0;i<1500;i++)cb.add(-1.12+R()*2.22,.34+R()*.46,z,cl_);
      cb.line([-1.0,.62,z],[-.7,.62,z],40,ch,.01);cb.line([-.4,.62,z],[-.1,.62,z],40,ch,.01);}
    for(const [x,y] of side)cb.line([x,y,-.45],[x,y,.45],90,cl_,.012);
    for(let i=0;i<500;i++)cb.add(-1.08+R()*1.35,1.39,(R()-.5)*.86,cl_);
    for(const z of [-.32,.32])disc(cb,1.17,.62,z,.07,col('#fff3d0'),140);
    for(const x of [-.72,.72])for(const z of [-.47,.47]){ring(cb,x,.27,z,.27,ch,260);ring(cb,x,.27,z,.13,cl_,100);}
    cb.done(.0125,1.8,car);car.position.set(-1.2,0,-.55);car.rotation.y=-.22;car.scale.setScalar(.95);
    /* motorcycle, given a little depth */
    const mc=builder(),a=col('#ff3048'),w=col('#ffd9dd'),X0=1.55,Z0=-1.7;
    for(const dz of [-.07,.07]){
      for(const x of [-.5,.5]){ring(mc,X0+x,.3,Z0+dz,.3,w,200);ring(mc,X0+x,.3,Z0+dz,.25,w,160);ring(mc,X0+x,.3,Z0+dz,.17,a,90);}
      for(const [p,q] of [[[-.5,.3],[-.12,.62]],[[-.12,.62],[.28,.68]],[[.28,.68],[.5,.3]],[[-.12,.62],[.05,.32]],[[.05,.32],[.28,.68]],[[.28,.68],[.38,1.0]],[[.38,1.0],[.52,1.02]],[[-.52,.72],[-.12,.72]],[[-.12,.8],[.2,.86]]])
        mc.line([X0+p[0],p[1],Z0+dz],[X0+q[0],q[1],Z0+dz],110,a,.04);}
    disc(mc,X0+.02,.45,Z0,.2,a,900);disc(mc,X0+.12,.76,Z0,.15,a,700);disc(mc,X0+.3,.82,Z0,.14,a,500);
    mc.line([X0-.6,.78,Z0],[X0-.15,.74,Z0],200,a,.07);mc.line([X0-.1,.26,Z0+.05],[X0-.72,.3,Z0+.05],200,w,.04);
    mc.line([X0+.38,1.0,Z0-.25],[X0+.38,1.0,Z0+.25],80,w,.01);disc(mc,X0+.58,.92,Z0,.06,col('#fff3d0'),120);
    mc.done(.0125,1.5);
    /* street sign, lamp with its cone of light, traffic signal */
    const sg=builder(),grn=col('#2fd68a'),dk=col('#0b3a26');sg.line([-1.15,0,-3.5],[-1.15,1.85,-3.5],420,g,.02);
    rect(sg,-2.35,2.32,.05,2.74,-3.5,grn,260);rect(sg,-2.2,1.84,-.1,2.26,-3.5,grn,240);
    box(sg,-2.33,.03,2.34,2.72,-3.52,-3.51,dk,900);box(sg,-2.18,-.12,1.86,2.24,-3.52,-3.51,dk,800);
    sg.line([2.6,0,-4.2],[2.6,2.9,-4.2],380,g,.02);sg.line([2.6,2.9,-4.2],[2.25,2.95,-4.2],60,g,.01);disc(sg,2.25,2.9,-4.2,.15,col('#fff3d0'),400);
    for(let i=0;i<900;i++){const q=R();sg.add(2.25+(R()-.5)*q*1.7,2.85*(1-q),-4.2+(R()-.5)*q*1.7,col('#3d3622'));}
    sg.line([3.3,0,-3.4],[3.3,2.3,-3.4],300,g,.02);sg.line([3.3,2.25,-3.4],[2.0,2.25,-3.4],180,g,.015);
    rect(sg,1.9,1.62,2.18,2.2,-3.4,g,110);for(const y of [2.08,1.91,1.74])ring(sg,2.04,y,-3.39,.06,g,50);
    sg.done(.014,1.5);
    const am=builder();disc(am,2.04,1.91,-3.38,.065,y_,400);const amO=am.done(.016,2.2);
    const signs=cfg.signs||['',''];
    words(signs[0],-1.15,2.53,-3.48,.28,'#eafff4',1.8);words(signs[1],-1.15,2.05,-3.48,.28,'#eafff4',1.8);
    /* cordon tape in the foreground (soft layer) */
    const tp=builder(),ty=col('#ffcc2e');
    for(let i=0;i<3200;i++){const x=.2+R()*5.2;if((x%.5)>.34)continue;const y=.86-.12*Math.sin((x-.2)/5.2*Math.PI);tp.add(x,y+(R()-.5)*.07,1.5+(R()-.5)*.02,ty);}
    tp.line([.2,0,1.5],[.2,1.0,1.5],140,g,.02);tp.line([5.4,0,1.5],[5.4,1.0,1.5],140,g,.02);tp.done(.011,1.5);
    /* emergency light, far away and out of focus */
    const rb=builder(),bb=builder();disc(rb,-5,1.3,-9,1.5,col('#ff2a3a'),1200);disc(bb,5.6,1.3,-9.5,1.5,col('#2a6bff'),1200);
    const rO=rb.done(.03,.5),bO=bb.done(.03,.5);
    upd=(u,dur)=>{const ph=Math.floor(u*2.6)%2;gain(rO,ph?.6:.1);gain(bO,ph?.1:.6);gain(amO,Math.floor(u*1.2)%2?2.2:.12);
      shots(u,dur,[
        {t:0,  from:[3.4,5.4,12.6],to:[1.7,3.3,10.4],look:[0,.6,-1.6],look2:[0,1.0,-1.6],off:75},
        {t:.37,from:[5.6,.9,5.6], to:[4.6,.8,5.0], look:[1.4,.7,-1.7],look2:[1.6,.7,-1.7],focus:[3.0,7.2],rack:.12,off:120},
        {t:.7, from:[1.4,1.6,5.6],  to:[.8,1.7,4.6], look:[-1.0,2.2,-3.5],look2:[-1.1,2.3,-3.5],off:120}]);return [];};
    off=75;
  }
  else if(cfg.scene=='housing'){
    /* generic public-housing towers (water tanks, canopies, trees), the agency name, and a calendar page torn to the leaving date */
    skyline(-22,.8);
    const b=builder(),k=col('#7d93c4'),dim=col('#3e4c70'),k2=col('#9bb0dc'),lit=builder(),warm=col('#ffc861');
    for(const [x,z,w,h] of [[-3.1,-8,1.7,4.6],[-1.0,-9.5,1.9,5.6],[1.35,-8.4,1.8,4.9],[3.4,-9.8,1.6,5.2]]){
      rect(b,x-w/2,0,x+w/2,h,z,k,320);b.line([x-w/2-.05,h+.08,z],[x+w/2+.05,h+.08,z],160,k2,.01);
      for(let y=.75;y<h-.25;y+=.36)for(let i=0;i<6;i++){const px=x-w/2+.12+i*(w-.24)/6,on=R()<.34,tb=on?lit:b;for(let j=0;j<14;j++)tb.add(px+R()*.15,y+R()*.18,z,on?warm:dim);}
      const wx=x+(R()-.5)*w*.4,wy=h+.08;for(const dx of [-.16,.16])b.line([wx+dx,wy,z],[wx+dx*.8,wy+.32,z],40,k,.01);
      for(let i=0;i<300;i++){const a=R()*6.283;b.add(wx+.22*Math.cos(a),wy+.32+R()*.38,z+.22*Math.sin(a),k2);}
      for(let i=0;i<140;i++){const q=R();b.add(wx+(R()-.5)*.46*(1-q),wy+.7+q*.2,z+(R()-.5)*.1,k2);}
      rect(b,x-.3,0,x+.3,.55,z+.01,k2,60);b.line([x-.42,.6,z+.25],[x+.42,.6,z+.25],80,warm,.01);}
    for(const [tx,tz] of [[-3.8,-5],[-2.0,-5.6],[.3,-5.2],[2.4,-5.4],[4.2,-5.0]]){b.line([tx,0,tz],[tx,.7,tz],60,dim,.02);
      for(let i=0;i<500;i++){const a=R()*6.283,r=Math.sqrt(R())*.55;b.add(tx+r*Math.cos(a),1.05+(R()-.5)*.7,tz+r*Math.sin(a),col('#2f5a4a'));}}
    for(let x=-6;x<6;x+=.5)b.line([x,.01,-3.6],[x+.3,.01,-3.6],30,dim,.01);
    b.done(.019,1.5);const litO=lit.done(.019,1.6);
    const ttl=words(cfg.title||'',0,3.05,-2.2,.55,'#f4f7ff',2.0);
    const pg=new THREE.Group();pg.position.set(0,1.75,-2.2);sc.add(pg);
    const pb=builder(),red=col('#ff3048'),wh=col('#e6edff');rect(pb,-.85,-.85,.85,.85,0,wh,300);
    for(let i=0;i<2600;i++)pb.add((R()-.5)*1.7,.45+R()*.4,0,red);
    for(const x of [-.5,.5])ring(pb,x,.9,.02,.09,wh,90);pb.done(.013,1.35,pg);
    words(cfg.month||'DEC',0,.64,.03,.28,'#ffffff',1.7,pg);const d31=words(cfg.day||'31',0,-.22,.03,.95,'#ffffff',2.4,pg);
    const hinge=new THREE.Group();hinge.position.set(0,.45,.07);pg.add(hinge);
    const ob=builder();rect(ob,-.82,-1.27,.82,0,0,wh,240);const obO=ob.done(.013,1.2,hinge);
    const d30=words(String((+cfg.day||31)-1),0,-.67,.01,.95,'#c9d4f2',2.2,hinge);
    const who=figure('walk',-3.4,-4.3,1.57,'#8aa4da',.9,.2);
    upd=(u,dur)=>{who.set(u/1.2+.2);who.o.position.x=who.x+u*.5;gain(litO,1.6*(.85+.15*Math.sin(u*2)));
      const fq=io(cl((u/dur-.52)/.2));hinge.rotation.x=-2.7*fq;d31.visible=fq>.3;gain(obO,1.2*(1-fq*fq));gain(d30,2.2*(1-fq*fq));
      shots(u,dur,[
        {t:0,  from:[-1.8,.4,6.8],to:[-1.0,.55,6.0],look:[0,2.0,-7],look2:[0,3.0,-7],off:0},
        {t:.42,from:[.6,1.8,6.2], to:[.3,1.8,5.3],look:[0,1.75,-2.2],off:20}]);ttl.visible=u/dur<.42;return [];};
    off=0;
  }
  else if(cfg.scene=='film'){
    /* a film set: camera on a dolly track, lights, boom mic, monitor, director's chair; the clapperboard snaps on the close-up */
    skyline(-18,1.1);street();
    const b=builder(),w=col('#dfe9ff'),k=col('#8ea2cc'),a=col('#ffb52e'),dm=col('#4a5a80'),CX=-.85,CZ=-.6;
    for(const [x,z] of [[-.45,.3],[.45,.3],[0,-.45]])b.line([CX,1.15,CZ],[CX+x,0,CZ+z],300,k,.025);
    for(const dz of [-.18,.18])rect(b,CX-.42,1.2,CX+.3,1.65,CZ+dz,w,160);
    for(const x of [CX-.42,CX+.3])for(const y of [1.2,1.65])b.line([x,y,CZ-.18],[x,y,CZ+.18],70,w,.012);
    rect(b,CX+.3,1.32,CX+.62,1.54,CZ,w,90);ring(b,CX+.7,1.43,CZ,.13,a,200);
    for(const x of [CX-.25,CX+.12]){ring(b,x,1.9,CZ,.2,w,240);ring(b,x,1.9,CZ,.06,w,60);}
    for(const dz of [-.4,.4])b.line([CX-2.2,.03,CZ+dz],[CX+1.3,.03,CZ+dz],500,k,.008);
    for(let x=CX-2.1;x<CX+1.3;x+=.28)b.line([x,.02,CZ-.5],[x,.02,CZ+.5],40,dm,.01);
    for(const [x,z] of [[-2.5,-3.2],[2.3,-3.0]]){b.line([x,0,z],[x,2.9,z],350,k,.03);for(const dx of [-.3,.3])b.line([x,.6,z],[x+dx,0,z+.25],80,k,.015);
      rect(b,x-.35,2.9,x+.35,3.35,z,w,120);disc(b,x,3.12,z,.22,a,900);
      for(let i=0;i<700;i++){const q=R();b.add(x*(1-q)+(R()-.5)*(.4+1.5*q),3.1*(1-q)+.1,z*(1-q)-1.0*q+(R()-.5)*q,col('#7a5a22'));}}
    /* boom mic on a stand over the actor */
    b.line([2.1,0,-2.3],[2.1,1.9,-2.3],200,k,.015);b.line([2.1,1.9,-2.3],[.75,2.55,-2.5],260,w,.012);
    for(let i=0;i<500;i++){const t=R()*6.283,s=R()*3.14;b.add(.68+.16*Math.sin(s)*Math.cos(t),2.5+.07*Math.cos(s),-2.5+.07*Math.sin(s)*Math.sin(t),col('#9aa9c8'));}
    /* monitor and director's chair */
    b.line([-2.3,0,.5],[-2.3,1.3,.5],160,k,.015);rect(b,-2.68,1.3,-1.92,1.78,.5,w,120);box(b,-2.64,-1.96,1.34,1.74,.5,.51,col('#3d6fd8'),900);
    for(const dz of [-.22,.22]){b.line([-3.2,0,1.2+dz],[-2.8,.5,1.2+dz],60,k,.01);b.line([-2.8,0,1.2+dz],[-3.2,.5,1.2+dz],60,k,.01);b.line([-3.2,.5,1.2+dz],[-3.2,1.0,1.2+dz],60,k,.01);}
    box(b,-3.2,-2.8,.5,.52,.98,1.42,col('#7a5a22'),300);box(b,-3.21,-3.19,.72,.95,.98,1.42,col('#ffb52e'),220);
    for(let i=0;i<900;i++){const q=R();b.add(CX-.1-q*1.4,.015,CZ+.3+Math.sin(q*7)*.25+q*.9,dm);}
    b.done(.015,1.5);
    const clap=new THREE.Group();clap.position.set(.7,1.05,.7);sc.add(clap);
    const cb=builder();rect(cb,-.55,-.4,.55,.32,0,w,220);cb.line([-.55,.12,0],[.55,.12,0],120,w,.01);
    for(const y of [-.02,-.16,-.3])cb.line([-.5,y,0],[.5,y,0],60,col('#5d6c94'),.005);cb.done(.012,1.4,clap);
    words(cfg.board||'NYC',0,-.14,.02,.23,'#ffffff',1.6,clap);
    const arm=new THREE.Group();arm.position.set(-.55,.34,0);clap.add(arm);
    const ab=builder();rect(ab,0,0,1.1,.17,0,w,200);for(let x=.05;x<1.0;x+=.24)for(let i=0;i<150;i++){const q=R();ab.add(x+q*.1+R()*.1,q*.17,0,a);}ab.done(.012,1.5,arm);
    const op=figure('stand',-1.75,-.75,1.45,'#8aa4da',1.0,.1),act=figure('stand',.65,-2.5,-.35,'#eef4ff',1.05,.5),crew=figure('walk',3.0,-3.9,-1.57,'#8aa4da',.9,.3);
    upd=(u,dur)=>{op.set(u/3.4+.1);act.set(u/3.4+.5);crew.set(u/1.2);crew.o.position.x=crew.x-u*.5;
      arm.rotation.z=u<.95?.55:.55*(1-cl((u-.95)/.1));
      shots(u,dur,[
        {t:0,  from:[1.8,1.4,5.4],to:[1.5,1.3,4.7],look:[.7,1.08,.7],off:180},
        {t:.36,from:[.9,1.4,5.6], to:[1.8,3.1,8.6], look:[0,1.3,-1],look2:[0,1.05,-1.2],off:60}]);return [];};
    off=0;
  }
  else if(cfg.scene=='shuttle'){
    /* no train: the line bullet struck out, the subway entrance barred, and the free shuttle bus pulls in for waiting riders */
    skyline(-18,1.1);street();
    const sg=builder(),red=col('#ee352e'),g=col('#9fb0d4'),w=col('#ffffff');
    sg.line([-2.9,0,-3.2],[-2.9,2.2,-3.2],340,g,.02);disc(sg,-2.9,3.0,-3.2,.5,red,5000);
    for(let i=0;i<500;i++){const q=R();sg.add(-3.45+q*1.1+(R()-.5)*.05,2.45+q*1.1+(R()-.5)*.05,-3.15,w);}
    sg.done(.012,1.25);words(cfg.line||'3',-2.9,3.0,-3.13,.62,'#ffffff',2.6);
    words('NO TRAINS',-2.9,2.3,-3.17,.28,'#ffb52e',2.0);
    /* subway entrance: railings, green globes, a closed barrier */
    const en=builder(),gr=col('#2fd68a'),rl=col('#8ea2cc'),or=col('#ff8a2e'),EX=-4.9,EZ=-3.8;
    for(const dz of [-.55,.55]){en.line([EX-.9,.95,EZ+dz],[EX+.9,.95,EZ+dz],260,rl,.01);for(const x of [EX-.9,EX+.9])en.line([x,0,EZ+dz],[x,.95,EZ+dz],100,rl,.01);
      for(let x=EX-.7;x<EX+.9;x+=.3)en.line([x,.3,EZ+dz],[x,.95,EZ+dz],50,rl,.008);
      en.line([EX+.9,.95,EZ+dz],[EX+.9,1.55,EZ+dz],80,rl,.01);disc(en,EX+.9,1.68,EZ+dz,.13,gr,600);}
    for(let s=0;s<6;s++)en.line([EX+.8-s*.25,-s*.12,EZ-.5],[EX+.8-s*.25,-s*.12,EZ+.5],60,col('#3c4a68'),.01);
    for(let i=0;i<1400;i++){const z=EZ-.5+R(),y=.55+R()*.16,st=((z*4+y*3)%1+1)%1<.5;en.add(EX+.95,y,z,st?or:w);}
    for(const dz of [-.45,.45])en.line([EX+.95,0,EZ+dz],[EX+.95,.62,EZ+dz],60,w,.01);
    /* bus stop pole */
    
    en.done(.012,1.6);
    const bus=new THREE.Group();sc.add(bus);const b=builder(),k=col('#cfdcff'),a=col('#ffb52e'),bl=col('#4f86e8');
    for(const z of [-.55,.55]){rect(b,-1.9,.38,1.9,2.2,z,k,420);for(let x=-1.7;x<1.5;x+=.55)rect(b,x,1.15,x+.42,1.7,z,bl,80);b.line([-1.9,.82,z],[1.9,.82,z],420,bl,.02);}
    for(const x of [-1.9,1.9])for(const y of [.38,2.2])b.line([x,y,-.55],[x,y,.55],120,k,.012);
    for(const y of [1.0,1.9])b.line([-1.9,y,-.5],[-1.9,y,.5],100,k,.01);rect(b,-1.75,.4,-1.3,2.0,.56,k,120);
    for(const x of [-1.25,1.25]){ring(b,x,.34,.58,.34,k,300);ring(b,x,.34,.58,.14,k,100);}
    for(const z of [-.4,.4]){disc(b,-1.92,.6,z,.08,w,160);for(let i=0;i<300;i++){const q=R();b.add(-1.95-q*1.6,.55*(1-q)+.02,z+(R()-.5)*q*.8,col('#5e6a8c'));}}
    rect(b,-1.05,1.77,1.05,2.14,.57,a,200);disc(b,1.8,.6,.57,.09,w,160);b.done(.0125,1.5,bus);
    words(cfg.bus||'SHUTTLE',0,1.955,.6,.27,'#ffd27a',1.9,bus);
    bus.rotation.y=-.16;
    const ppl=[[-2.15,.1,1.9,1.1],[-1.55,.75,2.1,1.0],[-2.7,.9,1.8,.9]].map(([x,z,f,gn],i)=>figure('stand',x,z,f,i?'#8aa4da':'#eef4ff',gn,i*.3));
    upd=(u,dur)=>{ppl.forEach((p,i)=>p.set(u/3.4+i*.3));const q=cl((u-.2*dur)/(.6*dur)),e=1-Math.pow(1-q,3);bus.position.set(.25+5.2*(1-e),0,-1.1);
      shots(u,dur,[
        {t:0,  from:[-1.8,2.6,4.2],to:[-2.2,2.7,3.4],look:[-2.9,2.7,-3.2],off:60},
        {t:.42,from:[-3.2,1.2,10.5], to:[-2.4,1.25,10.0], look:[-.9,1.6,-1.6],off:100}]);return [];};
    off=0;
  }
  else if(cfg.scene=='chase'){
    /* vehicle pursuit in the approved car-chase look (5 Dec 2026): dark solid bodies, bright edges, surface particles,
       role colours (suspect red, police blue, traffic grey), light pools, scrolling night street, one continuous camera.
       Straight driving unless cfg.weave (lane changes only when the source reports them). No impact, no weapons, no people.
       cfg: police 1|2 (default 1), traffic 0..3 (default 0), weave bool. */
    const nPolice=Math.max(1,Math.min(2,cfg.police||1)),nCiv=Math.max(0,Math.min(3,cfg.traffic||0));
    dust.material.depthTest=true;
    const dot=document.createElement('canvas');dot.width=dot.height=64;{const g=dot.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.35,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);}
    const tex=new THREE.CanvasTexture(dot),add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
    const glow=(hex,s,op,parent)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:col(hex),opacity:op,...add}));m.scale.set(s,s,1);parent.add(m);return m;};
    const pool=(hex,w,d,op,parent)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:tex,color:col(hex),opacity:op,...add}));m.rotation.x=-Math.PI/2;m.position.y=.02;parent.add(m);return m;};
    const segs=(a,hex,op)=>new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(a,3)),new THREE.LineBasicMaterial({color:col(hex),opacity:op,...add}));
    const solid=(o)=>{o.material.depthTest=true;return o;};
    function vehicle(paint,police,dense,light){const g=new THREE.Group();sc.add(g);const car=new THREE.Group();car.rotation.y=Math.PI;g.add(car);   /* front faces -z */
      const wheels=sedan(car,{paint,police,dense,panel:police?[.85,.88,.95]:null});
      for(const x of [-.66,.66]){glow('#ff1830',police?.26:.55,police?.5:.8,g).position.set(x,.82,2.5);glow('#dfe8ff',.42,.6,g).position.set(x,.76,-2.5);}
      pool('#bfd0ff',2.6,7,.25,g).position.z=-5;
      let bar=null;
      if(police){bar=[glow('#2f7bff',1,1,g),glow('#ff2a3a',.8,1,g),pool('#2f7bff',9,9,.3,g)];bar[0].position.set(-.33,1.84,.1);bar[1].position.set(.33,1.84,.1);}
      else pool(light,4,5,.22,g).position.z=2.4;
      return {g,wheels,bar};}
    const sus=vehicle([.46,.02,.055],false,1,'#ff2440');
    const cops=Array.from({length:nPolice},()=>vehicle([.05,.16,.55],true,1,'#2f86ff'));
    const civs=Array.from({length:nCiv},()=>vehicle([.17,.19,.25],false,.35,'#7d8494'));
    /* street that scrolls toward the lens */
    const SPAN=80,world=[],put=(o,x,z0)=>{sc.add(o);o.position.x=x;world.push([o,z0]);};
    for(let i=0;i<20;i++)for(const x of [-2.1,2.1])put(segs([0,.01,-1,0,.01,1],'#aab4cc',.8),x,i*4);
    for(const x of [-6.4,6.4])sc.add(segs([x,.01,-60,x,.01,30],'#5b6785',.7));
    for(let i=0;i<13;i++)for(const s of [-1,1]){const w=3+R()*2,h=4+R()*9,bg=new THREE.BoxGeometry(w,h,4.4);bg.translate(0,h/2,0);const g=new THREE.Group();
      g.add(new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:col('#02040a'),polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})),new THREE.LineSegments(new THREE.EdgesGeometry(bg),new THREE.LineBasicMaterial({color:col('#51679f'),opacity:.95,...add})));
      const wb=builder(),c1=col('#6f86bb'),c2=col('#ffc36b');for(let y=1;y<h-.5;y+=.75)for(let z=-1.8;z<2;z+=.7){const q=R();if(q<.22)for(let j=0;j<5;j++)wb.add(-s*(w/2+.02),y+R()*.18,z+R()*.18,q<.05?c2:c1);}
      if(wb.p.length)solid(wb.done(.018,1.1,g));put(g,s*(8.2+w/2),i*6+(s>0?3:0));}
    for(let i=0;i<7;i++)for(const s of [-1,1]){const g=new THREE.Group();g.add(segs([0,0,0,0,4.6,0,0,4.6,0,-s*1.1,4.6,0],'#56627f',.8));glow('#ffd39a',1.1,.7,g).position.set(-s*1.1,4.55,0);pool('#ffb866',4,4,.16,g).position.x=-s*1.4;put(g,s*7,i*11.4);}
    /* swirling exhaust */
    const cars=[sus,...cops],NS=700*cars.length,eb=builder(),ec=col('#8fa0c8'),seed=[];
    for(let i=0;i<NS;i++){eb.add(0,-5,0,ec);seed.push([R(),R(),R(),R()]);}
    const ex=solid(eb.done(.03,.95));
    const sm=x=>{x=cl(x);return x*x*(3-2*x);},W_=cfg.weave?1:0;
    const curve=(pts,k)=>new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))).getPoint(k);
    const camP=[[2.4,3.4,17],[-8.6,3.4,11],[-10.5,6,2],[1.2,10,17]],lookP=[[0,.8,-3],[0,.8,-4.1],[0,.5,-3.8],[0,0,-4]];
    upd=(u,dur)=>{const f=cl(u/dur),dist=u*24;
      for(const [o,z0] of world)o.position.z=((z0+dist)%SPAN)-62;
      const sx=t=>W_*(2.1*sm((t-.2)/.25)-2.1*sm((t-.65)/.25));
      const place=(c,x,z,yaw)=>{c.g.position.set(x,Math.abs(Math.sin(u*23+z))*.018,z);c.g.rotation.y=yaw;for(const w of c.wheels)w.rotation.x=u*34;};
      place(sus,sx(f),-6.5-1.8*sm((f-.55)/.45)+.25*Math.sin(u*1.7),-(sx(f+.02)-sx(f))*1.2);
      cops.forEach((c,i)=>{const lag=.1+i*.1,x=i?-4.2*(1-W_)+sx(f-lag):sx(f-lag);place(c,x,(i?7.4:1.4)-1.4*sm(f/.7),-(sx(f-lag+.02)-sx(f-lag))*1.2);
        const on=Math.floor(u*7+i)%2;const fl=Math.floor(u*3.5*2)%2;c.bar[0].material.opacity=fl?.9:.1;c.bar[1].material.opacity=fl?.1:.8;c.bar[2].material.opacity=on?.34:.08;});
      civs.forEach((c,i)=>place(c,[4.4,-4.4,4.4][i],[-18,-30,-40][i]+u*8,0));
      const a=ex.geometry.attributes.position.array;
      for(let i=0;i<NS;i++){const [p,q,r,s]=seed[i],k=cars[i%cars.length].g.position,age=(u*1.6+p)%1,z=k.z+2.2+age*5;
        a[i*3]=k.x+(q<.5?-.75:.75)+Math.sin(z*2.1+u*5+s*6)*age*.4+(r-.5)*age*.6;a[i*3+1]=.12+age*age*.8*s+Math.cos(z*1.7-u*4+r*6)*age*.12;a[i*3+2]=z;}
      ex.geometry.attributes.position.needsUpdate=true;
      const k=.4*f+.6*io(f),p=curve(camP,k),l=curve(lookP,k);l.x+=.5*sus.g.position.x;
      cam.position.set(p.x+Math.sin(u*31)*.012,p.y+Math.sin(u*27)*.01,p.z);cam.lookAt(l);cam.fov=50;
      focus=cam.position.distanceTo(sus.g.position);
      return [];};   /* the engine draws the illustration label */
    off=130;
  }
  else if(cfg.scene=='dots'){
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
