/* TONY "Ken Burns" particle tableaux (written from scratch, 5 Dec 2026, approved by Cicero).
   Use: "particles":{"kind":"kenburns","scene":"crash|housing|film|shuttle","seed":n}
   The four scenes carry the 5 Dec 2026 story details (signs, date, counts) in the code: for a new story,
   write a new S.<name> tableau and its plates; reuse only the toolkit. Rules: engine/NOTLAR.md.
   Each story is one composed night tableau. The camera does slow pans / pull-backs over it, joined by
   cross-dissolves. No shake, no hard cuts, no event moment. Framing = {c:centre, w:visible width (m), yaw, pitch}. */
import * as THREE from 'three';
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const sm=x=>{x=cl(x);return x*x*(3-2*x);};
const FOV=28, TAN=Math.tan(FOV*Math.PI/360), PROJ=2560/(2*TAN);

const VS=`attribute vec3 c,n;attribute float s,g,r;uniform float uT,uOn,uMir,uFocus,uAp;varying vec3 v;varying float a;
void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 N=normalize(mat3(modelMatrix)*n),V=normalize(cameraPosition-w.xyz);
vec3 K=normalize(vec3(-.5,.8,.55)),F=normalize(vec3(.85,.25,-.2));float dif=max(dot(N,K),0.),fr=pow(1.-max(dot(N,V),0.),3.);
float sp=pow(max(dot(reflect(-V,N),K),0.),40.);
if(g<0.){v=c*(1.15+.06*sin(uT*2.+r*40.));}
else v=c*(.22+.85*dif+.28*max(dot(N,F),0.)*vec3(.5,.65,1.))+g*(vec3(.8,.88,1.)*sp+vec3(.15,.28,.62)*fr*.6);
v*=uOn;a=1.;if(uMir>.5){w.y=-w.y;a=.09*(1.-smoothstep(0.,1.6,position.y));}
vec4 mv=viewMatrix*w;gl_Position=projectionMatrix*mv;
float coc=clamp((abs(-mv.z-uFocus)-uAp)/(uAp*5.),0.,1.);
gl_PointSize=clamp(s*${PROJ.toFixed(1)}/(-mv.z)*(1.+coc*1.1),1.4,34.);}`;
const FS=`varying vec3 v;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(v*(1.-d*.3),a);}`;
const GVS=`attribute vec3 c;attribute float s,r;uniform float uT,uOn,uDrift;varying vec3 v;
void main(){vec3 p=position+uDrift*vec3(sin(uT*.5+r*30.),sin(uT*.37+r*17.),cos(uT*.43+r*23.));vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
gl_PointSize=clamp(s*${PROJ.toFixed(1)}/(-mv.z),1.4,60.);v=c*uOn;}`;
const GFS=`uniform float uA;varying vec3 v;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(v,uA*smoothstep(.5,0.,d));}`;

export function makeKenBurns({rng,W,H}){
return function build(cfg){
  const R=rng((cfg.seed||1)*7919+5),sc=new THREE.Scene();sc.background=new THREE.Color(0x04050a);
  const cam=new THREE.PerspectiveCamera(FOV,W/H,.2,300);
  const U={uT:{value:0},uFocus:{value:20},uAp:{value:2}};
  const V=()=>new THREE.Vector3();
  const rgb=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
  /* ---- solid lit point surfaces ---- */
  function solid({mirror=false}={}){const P=[],C=[],N=[],S=[],G=[];const on={value:1};
    function push(p,n,c,s,g){P.push(p.x,p.y,p.z);N.push(n.x,n.y,n.z);C.push(...c);S.push(s);G.push(g);}
    function add(geo,color,{d=5000,g=.5,jit=.12}={}){geo=geo.index?geo.toNonIndexed():geo;geo.computeVertexNormals();
      const p=geo.attributes.position,nn=geo.attributes.normal,acc=[];let tot=0;
      for(let i=0;i<p.count;i+=3){const a=V().fromBufferAttribute(p,i),b=V().fromBufferAttribute(p,i+1),c=V().fromBufferAttribute(p,i+2);tot+=b.sub(a).cross(c.sub(a)).length()/2;acc.push(tot);}
      const count=Math.round(tot*d),size=1.5/Math.sqrt(d),col=typeof color=='number'?rgb(color):color;
      for(let k=0;k<count;k++){const q=R()*tot;let lo=0,hi=acc.length-1;while(lo<hi){const m=(lo+hi)>>1;if(acc[m]<q)lo=m+1;else hi=m;}
        let u=R(),v=R();if(u+v>1){u=1-u;v=1-v;}const pt=V(),n=V();[1-u-v,u,v].forEach((f,j)=>{pt.addScaledVector(V().fromBufferAttribute(p,lo*3+j),f);n.addScaledVector(V().fromBufferAttribute(nn,lo*3+j),f);});
        const base=typeof col=='function'?col(pt):col,j=1-jit+R()*jit*2;push(pt,n.normalize(),base.map(x=>x*j),size,g);}}
    const box=(w,h,dp,x,y,z,c,o)=>{const q=new THREE.BoxGeometry(w,h,dp);q.translate(x,y,z);add(q,c,o);};
    const tube=(a,b,r,c,o)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),D=B.clone().sub(A),q=new THREE.CylinderGeometry(r,r,D.length(),16,1,true);
      q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),D.clone().normalize()));q.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);add(q,c,o);};
    const torus=(x,y,z,r,t,c,o,rx=0,ry=0)=>{const q=new THREE.TorusGeometry(r,t,14,56);q.rotateX(rx);q.rotateY(ry);q.translate(x,y,z);add(q,c,o);};
    const ball=(x,y,z,sx,sy,sz,c,o)=>{const q=new THREE.SphereGeometry(1,32,22);q.scale(sx,sy,sz);q.translate(x,y,z);add(q,c,o);};
    const disc=(x,y,z,r,c,o)=>{const q=new THREE.CircleGeometry(r,48);q.translate(x,y,z);add(q,c,o);};
    const side=(pts,width,bevel,x,y,z,c,o)=>{const s=new THREE.Shape(pts.map(v=>new THREE.Vector2(v[0],v[1])));const e=new THREE.ExtrudeGeometry(s,{depth:width-2*bevel,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelOffset:-bevel,bevelSegments:5,curveSegments:20});
      e.translate(x,y,z-(width-2*bevel)/2);add(e,c,o);};
    /* flat lettering on the z plane, centred */
    function text(str,x,y,z,h,c,{g=-1,step=2}={}){const cv=document.createElement('canvas'),k=cv.getContext('2d'),F='900 128px IB, Arial';k.font=F;
      cv.width=Math.ceil(k.measureText(str).width)+8;cv.height=160;k.font=F;k.fillStyle='#fff';k.textBaseline='middle';k.fillText(str,4,84);
      const d=k.getImageData(0,0,cv.width,cv.height).data,s=h/92,col=rgb(c),n=new THREE.Vector3(0,0,1);
      for(let j=0;j<cv.height;j+=step)for(let i=0;i<cv.width;i+=step)if(d[(j*cv.width+i)*4+3]>128)push(new THREE.Vector3(x+(i-cv.width/2)*s,y-(j-80)*s,z),n,col,s*step*1.7,g);}
    function done(parent=sc){const geo=new THREE.BufferGeometry();const r=P.length/3;
      for(const [nm,a,k] of [['position',P,3],['c',C,3],['n',N,3],['s',S,1],['g',G,1],['r',Array.from({length:r},()=>R()),1]])geo.setAttribute(nm,new THREE.Float32BufferAttribute(a,k));
      for(const m of mirror?[0,1]:[0]){const mat=new THREE.ShaderMaterial({uniforms:{...U,uOn:on,uMir:{value:m}},vertexShader:VS,fragmentShader:FS,transparent:!!m,depthWrite:!m,blending:m?THREE.AdditiveBlending:THREE.NormalBlending});
        const o=new THREE.Points(geo,mat);o.frustumCulled=false;parent.add(o);}
      return on;}
    return {add,box,tube,torus,ball,disc,side,text,done};}
  /* ---- additive light / air ---- */
  function glow(n,fn,{size=.05,a=.25,drift=0}={}){const P=[],C=[],S=[],Rn=[];for(let i=0;i<n;i++){const [p,c,s]=fn(R,i);P.push(...p);C.push(...rgb(c));S.push(size*(s||1)*(.6+R()*.8));Rn.push(R());}
    const g=new THREE.BufferGeometry();for(const [nm,x,k] of [['position',P,3],['c',C,3],['s',S,1],['r',Rn,1]])g.setAttribute(nm,new THREE.Float32BufferAttribute(x,k));
    const on={value:1};const m=new THREE.ShaderMaterial({uniforms:{uT:U.uT,uOn:on,uA:{value:a},uDrift:{value:drift}},vertexShader:GVS,fragmentShader:GFS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const o=new THREE.Points(g,m);o.frustumCulled=false;sc.add(o);return on;}
  const cone=(from,to,rad,c,n=2600,a=.1)=>glow(n,R=>{const k=Math.sqrt(R()),ang=R()*6.283,r=Math.sqrt(R())*rad*k;return [[from[0]+(to[0]-from[0])*k+Math.cos(ang)*r,from[1]+(to[1]-from[1])*k,from[2]+(to[2]-from[2])*k+Math.sin(ang)*r],c,1+k];},{size:.09,a:a,drift:.04});
  const halo=(x,y,z,c,s=.9,a=.35)=>glow(40,R=>[[x+(R()-.5)*.08,y+(R()-.5)*.08,z+(R()-.5)*.08],c,1],{size:s,a:a*.2});
  const air=(w,h,d,z0)=>glow(2200,R=>[[(R()-.5)*w,R()*h,z0-R()*d],0x5a6e9c,1],{size:.04,a:.4,drift:.25});
  const stars=()=>glow(900,R=>[[(R()-.5)*140,6+R()*60,-70-R()*20],0x7f8fb8,1],{size:.14,a:.5});
  /* ---- shared place pieces ---- */
  const ground=(s,w=60,z0=-24,z1=22)=>{const q=new THREE.PlaneGeometry(w,z1-z0);q.rotateX(-Math.PI/2);q.translate(0,0,(z0+z1)/2);s.add(q,0x161b28,{d:260,g:.35,jit:.5});};
  function windows(s,x0,y0,cols,rows,dx,dy,w,h,z,{lit=.35,warm=0xffbf66,dark=0x141c30}={}){
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const on=R()<lit,x=x0+i*dx,y=y0+j*dy;
      s.box(w,h,.04,x,y,z,on?warm:dark,{d:on?1500:700,g:on?-1:1,jit:on?.3:.1});
      s.box(w+.08,.05,.1,x,y-h/2-.03,z+.02,0x6d7890,{d:1200});s.box(.03,h,.05,x,y,z+.01,0x39415a,{d:1500});}}
  function lamp(s,x,z,h=5.4,arm=1.1){s.tube([x,0,z],[x,h,z],.07,0x55607a,{d:2600,g:1});s.tube([x,h,z],[x+arm,h+.15,z],.05,0x55607a,{d:2600,g:1});
    s.ball(x+arm,h+.08,z,.26,.12,.18,0xffe3ae,{d:3500,g:-1});halo(x+arm,h,z,0xffcf80,2.2,.5);cone([x+arm,h,z],[x+arm,.1,z],2.0,0xd9a253,2200,.07);}
  function tree(s,x,z,h){const branch=(a,dir,len,r,depth)=>{const b=[a[0]+dir[0]*len,a[1]+dir[1]*len,a[2]+dir[2]*len];s.tube(a,b,r,0x3a3340,{d:1400,g:.1});
      if(depth>0)for(let i=0;i<3;i++){const d=[dir[0]+(R()-.5)*1.3,dir[1]*.8+R()*.4,dir[2]+(R()-.5)*1.3],L=Math.hypot(...d);branch(b,d.map(v=>v/L),len*.72,r*.6,depth-1);}};
    branch([x,0,z],[0,1,0],h*.42,.13,3);}
  function wheel(s,x,y,z,r,t){s.torus(x,y,z,r-t,t,0x0d0f14,{d:5200,g:.25});s.torus(x,y,z,(r-2*t)*.96,.022,0xc4ccdc,{d:9000,g:1.4});
    for(let i=0;i<10;i++){const a=i*Math.PI/5;s.tube([x,y,z],[x+Math.cos(a)*(r-2*t),y+Math.sin(a)*(r-2*t),z],.014,0x9aa4b8,{d:9000,g:1});}
    s.ball(x,y,z,.07,.07,.09,0xdfe5f2,{d:9000,g:1.4});}

  /* ================= scenes ================= */
  const S={};let plates,tick=()=>{};

  /* 1 — a quiet intersection at night: signs, the officer's motorcycle (white), the SUV (red), apart and still */
  S.crash=()=>{const set=solid(),veh=solid({mirror:true});ground(set);
    for(let i=0;i<9;i++)set.box(.42,.012,2.6,-3.6+i*.9,.01,2.6,0x8b93a6,{d:700,jit:.35});
    for(let x=-18;x<18;x+=3)set.box(1.5,.012,.12,x,.012,.7,0xb48a2a,{d:1000,jit:.3});
    set.box(40,.18,.35,0,.09,-4.4,0x4a5166,{d:700});
    /* houses */
    [[-9.2,4.6,3.2,0x241f2e],[-3.4,4.0,2.7,0x1c2434],[2.6,4.4,3.0,0x2a2226],[8.8,4.2,2.8,0x1f2630]].forEach(([x,w,h,c])=>{const z=-9.5;
      set.box(w,h,.3,x,h/2,z,c,{d:420,jit:.25});set.side([[-w/2-.3,0],[0,1.35],[w/2+.3,0]],.5,.04,x,h,z,0x2b3248,{d:420});
      for(let y=.35;y<h;y+=.22)set.box(w,.012,.02,x,y,z+.17,0x3f4862,{d:900});
      windows(set,x-w*.27,1.15,2,2,w*.54,1.15,.7,.62,z+.18,{lit:.45});set.box(.62,1.1,.05,x,.55,z+.2,0x4a3527,{d:900});});
    for(const x of [-6.4,-.4,5.8,11.6])tree(set,x,-7.4,3.6);
    lamp(set,-5.3,-3.9,5.0,1.2);
    /* street-name sign */
    set.tube([-1.5,0,-3.6],[-1.5,3.55,-3.6],.045,0x8c96ac,{d:5000,g:1});
    [['ROCKLAND AV',3.42],['NEVADA AV',2.98]].forEach(([t,y])=>{set.box(2.3,.38,.05,-1.5,y,-3.58,0x0c6a43,{d:4200,g:.4});
      for(const dy of [-.17,.17])set.box(2.22,.018,.02,-1.5,y+dy,-3.54,0xdfeee8,{d:9000});set.text(t,-1.5,y,-3.53,.23,0xf2fff8,{step:2});});
    set.done();
    /* motorcycle, side-on, standing */
    {const x=-2.2,z=-.4,B=0xe9ecf3,DK=0x2a2f3d,CH=0xc9d2e4,o={d:7000,g:1};
      wheel(veh,x-.82,.37,z,.37,.085);wheel(veh,x+.86,.37,z,.37,.075);
      veh.side([[-.52,.62],[-.18,.5],[.34,.46],[.5,.66],[.36,.8],[-.2,.74]],.34,.07,x,0,z,DK,{d:7000,g:.8});
      veh.box(.34,.22,.3,x+.02,.42,z,0x6b7388,o);for(let i=0;i<6;i++)veh.box(.36,.016,.32,x+.02,.5+i*.035,z,CH,{d:9000,g:1.4});
      veh.ball(x+.12,.93,z,.36,.19,.2,B,{d:9000,g:1.2});
      veh.side([[-.72,.8],[-.2,.82],[-.16,.93],[-.5,.9],[-.8,.96]],.24,.07,x,0,z,DK,{d:7000,g:.5});
      veh.side([[-1.12,.86],[-.72,.82],[-.74,.99],[-.98,1.0]],.22,.07,x,0,z,B,o);
      veh.side([[.46,.8],[.52,1.12],[.72,1.2],[.9,1.0],[.82,.82]],.36,.1,x,0,z,B,{d:8000,g:1.2});
      veh.side([[.58,1.18],[.5,1.42],[.58,1.45],[.74,1.19]],.3,.04,x,0,z,0x3c5a8c,{d:5000,g:1.5});
      veh.ball(x+.9,.96,z,.05,.09,.1,0xfff2d0,{d:9000,g:-1});veh.ball(x-1.14,.92,z,.03,.045,.07,0xd8101e,{d:9000,g:-1});
      for(const dz of [-.12,.12]){veh.tube([x+.86,.37,z+dz],[x+.58,1.1,z+dz],.032,CH,o);veh.tube([x-.82,.37,z+dz],[x-.1,.52,z+dz],.035,DK,o);
        veh.tube([x+.56,1.18,z],[x+.42,1.26,z+dz*2.9],.022,CH,o);veh.ball(x+.4,1.27,z+dz*3.1,.04,.035,.07,DK,o);}
      veh.tube([x+.2,.42,z+.2],[x-.4,.32,z+.22],.045,CH,{d:9000,g:1.5});veh.tube([x-.4,.32,z+.22],[x-1.05,.42,z+.22],.075,CH,{d:9000,g:1.5});
      veh.torus(x+.86,.37,z,.43,.035,B,o);veh.tube([x-.05,.42,z+.1],[x-.22,.02,z+.42],.025,CH,o);}
    /* SUV, side-on, facing left */
    {const x=2.5,z=-1.1,RD=0xb81224,GL=0x0b1426,o={d:3600,g:1};
      const arch=(cx)=>Array.from({length:13},(_,i)=>{const a=i*Math.PI/12;return [cx+Math.cos(a)*.52,.4+Math.sin(a)*.52];});
      veh.side([[-2.3,.46],[-2.34,.9],[-2.12,1.06],[-1.15,1.2],[1.9,1.26],[2.2,1.12],[2.24,.46],...arch(1.38),...arch(-1.42)],1.9,.14,x,0,z,RD,o);
      veh.side([[-1.15,1.18],[-.55,1.92],[-.2,2.02],[1.7,2.0],[2.02,1.78],[2.14,1.22]],1.76,.12,x,0,z,RD,o);
      for(const [a,b,c_,d_] of [[-.92,-.06,-.46,-.06],[.06,.86,.06,.86],[.98,1.78,.98,1.62]])
        veh.side([[a,1.28],[c_,1.86],[d_,1.86],[b,1.28]],.05,.008,x,0,z+.9,GL,{d:3600,g:2});
      for(const dx of [-.06,.92])veh.box(.014,.72,.02,x+dx,.86,z+.96,0x3b050a,{d:9000});
      for(const dx of [.2,1.18])veh.box(.2,.045,.04,x+dx,1.1,z+.97,0xd7deec,{d:9000,g:1.4});
      veh.box(3.0,.05,.05,x+.2,.5,z+.97,0x20232c,{d:5000});veh.box(2.3,.05,1.4,x+.6,2.08,z,0x15171f,{d:1800,g:1});
      veh.box(.18,.13,.2,x-.98,1.34,z+1.04,RD,o);
      veh.box(.08,.17,.34,x-2.33,.88,z+.72,0xfff3d6,{d:9000,g:-1});veh.box(.08,.4,.2,x+2.24,.98,z+.82,0xd1121c,{d:9000,g:-1});
      for(const dx of [-1.42,1.38]){wheel(veh,x+dx,.43,z+.86,.43,.11);wheel(veh,x+dx,.43,z-.86,.43,.11);}}
    veh.done();air(26,8,14,4);stars();
    plates=[
      {t:0,  a:{c:[-1.5,3.2,-3.6],w:2.9,yaw:-.12,pitch:-.04},b:{c:[-1.5,2.5,-3.2],w:5.4,yaw:.02,pitch:.02}},
      {t:.27,a:{c:[-2.8,.85,-.4],w:2.0,yaw:-.34,pitch:.07},b:{c:[-2.15,.9,-.4],w:3.0,yaw:-.1,pitch:.09}},
      {t:.55,a:{c:[1.4,1.25,-.8],w:2.9,yaw:.38,pitch:.07},b:{c:[.2,1.7,-2],w:9.6,yaw:.06,pitch:.17}}];
  };

  /* 2 — an office at night: the DEC calendar, the CEO chair empty; the CFO lamp comes on */
  S.housing=()=>{const set=solid(),desk2=solid(),lampCEO=solid(),lampCFO=solid();ground(set,40,-30,10);
    /* towers outside the window */
    for(const [x,h,z] of [[-8,9,-16],[-3,11,-19],[2.5,8.5,-15],[7.5,12,-20],[12,9,-17]]){set.box(3.2,h,.4,x,h/2,z,0x3a221e,{d:240,jit:.35});
      set.box(1.2,.7,.5,x,h+.35,z,0x2a2430,{d:300});windows(set,x-1.05,.9,4,Math.floor(h/.8)-1,.7,.8,.36,.42,z+.24,{lit:.3});}
    /* window frame and wall edges */
    for(const x of [-4.6,-1.55,1.55,4.6])set.box(.09,3.9,.12,x,2.55,-2.4,0x2b3144,{d:2400,g:.8});
    for(const y of [.62,2.9,4.5])set.box(9.3,.08,.14,0,y,-2.4,0x2b3144,{d:2400,g:.8});
    set.box(9.4,.62,.18,0,.31,-2.42,0x141826,{d:900,jit:.3});
    function office(s,cx,tag,pushed){const W_=0x5a3a26;
      s.box(2.3,.09,1.05,cx,.82,-.3,W_,{d:5200,g:.7,jit:.2});s.box(2.2,.5,.05,cx,.52,.18,0x3d281c,{d:3200,jit:.25});
      for(const dx of [-1.07,1.07])s.box(.09,.8,.95,cx+dx,.4,-.3,0x3d281c,{d:3000});
      /* chair, turned and empty */
      const z=-1.15,x=cx+(pushed?.28:0),C=0x1d2436,o={d:6000,g:.7};
      s.side([[-.36,0],[.36,0],[.42,.62],[.3,.82],[-.3,.82],[-.42,.62]],.16,.07,x,.98,z-.12,C,o);
      s.ball(x,1.88,z-.12,.22,.11,.1,C,o);s.box(.78,.14,.68,x,.74,z+.12,C,o);
      for(const dx of [-.47,.47]){s.box(.1,.07,.52,x+dx,1.04,z+.1,0x2c344a,o);s.tube([x+dx,.76,z+.12],[x+dx,1.02,z+.12],.025,0x8b94aa,o);}
      s.tube([x,.3,z],[x,.7,z],.055,0xaab3c8,{d:8000,g:1.4});
      /* nameplate, papers, pen cup */
      s.box(.66,.22,.06,cx-.35,.98,.14,0xc9a85c,{d:7000,g:1});s.text(tag,cx-.35,.98,.185,.15,0x191307,{g:0,step:2});
      for(let i=0;i<3;i++)s.box(.46,.012,.34,cx+.2+i*.015,.875+i*.014,-.15-i*.01,0xaeb8ce,{d:3500,jit:.2});
      s.tube([cx+.72,.87,-.35],[cx+.72,1.04,-.35],.07,0x7c889f,{d:6000,g:1});}
    function dlamp(s,x,glowOn){s.tube([x,.87,-.45],[x,.9,-.45],.14,0x9aa3b8,{d:8000,g:1});s.tube([x,.9,-.45],[x-.12,1.45,-.45],.02,0x9aa3b8,{d:9000,g:1});
      s.tube([x-.12,1.45,-.45],[x+.14,1.62,-.4],.02,0x9aa3b8,{d:9000,g:1});
      const q=new THREE.CylinderGeometry(.07,.19,.2,28,1,true);q.translate(x+.17,1.55,-.38);s.add(q,0x14603f,{d:9000,g:1});s.disc(x+.17,1.455,-.34,.09,0xfff0c4,{d:9000,g:-1});}
    office(set,-1.35,'CEO',true);office(desk2,1.75,'CFO',false);
    dlamp(lampCEO,-2.15);dlamp(lampCFO,.95);
    /* wall calendar */
    {const x=-2.95,y=2.2,z=-1.9;set.box(1.2,1.3,.05,x,y,z,0xd9dfec,{d:3000,jit:.08,g:0});set.box(1.2,.34,.06,x,y+.5,z+.01,0xb3121f,{d:5000,g:0});
      set.text('DEC',x,y+.5,z+.07,.23,0xffffff);set.text('31',x,y-.14,z+.06,.56,0x10131c,{g:0});
      set.torus(x,y-.14,z+.07,.45,.022,0xe01a2a,{d:9000,g:-1});for(const dx of [-.36,.36])set.torus(x+dx,y+.68,z+.03,.07,.014,0xc2cad8,{d:9000,g:1.4});}
    set.done();const on2=desk2.done(),l1=lampCEO.done(),l2=lampCFO.done();
    const c1=cone([-1.98,1.45,-.36],[-1.9,.88,-.2],.55,0xf0b45a,500,.045),c2=cone([1.12,1.45,-.36],[1.2,.88,-.2],.6,0xf0b45a,650,.05),h2=halo(1.12,1.45,-.3,0xffc266,.7,.35);
    air(14,5,8,2);stars();
    tick=(u,f)=>{const off=1-sm((f-.34)/.3),lit=sm((f-.66)/.12);l1.value=.25+.75*off;c1.value=off;on2.value=.45+.65*lit;l2.value=.3+.7*lit;c2.value=lit;h2.value=lit;};
    plates=[
      {t:0,  a:{c:[-2.92,2.12,-1.9],w:2.3,yaw:.14,pitch:0},b:{c:[-1.8,1.52,-1.1],w:4.6,yaw:.02,pitch:.1}},
      {t:.6, a:{c:[1.1,1.1,-.5],w:3.4,yaw:-.22,pitch:.1},b:{c:[1.6,1.12,-.5],w:2.8,yaw:-.05,pitch:.08}}];
  };

  /* 3 — a brownstone block dressed as a set; then exactly 255 lit film frames, one per project */
  S.film=()=>{const set=solid(),beam=solid();ground(set,50,-16,18);
    for(let b=0;b<5;b++){const x=-7.2+b*3.6,z=-4.6,c=[0x43251d,0x38221f,0x4a2b1f,0x35202a,0x40261c][b];
      set.box(3.45,6.2,.4,x,3.1,z,c,{d:420,jit:.3});set.box(3.6,.28,.7,x,6.3,z+.1,0x5a4438,{d:900});
      windows(set,x-.95,2.5,3,3,.95,1.35,.52,.9,z+.22,{lit:.28});
      set.box(.85,1.45,.06,x-.8,1.55,z+.24,0x1a1a2a,{d:1600,g:1});set.box(1.1,.16,.2,x-.8,2.36,z+.3,0x6a5144,{d:1800});
      for(let s=0;s<6;s++)set.box(1.35,.13,.24,x-.8,.065+s*.13,z+1.6-s*.24,0x5e4a40,{d:1600});
      for(const dx of [-1.45,-.15])set.tube([x+dx,1.0,z+1.6],[x+dx,1.75,z+.3],.025,0x1b1d26,{d:5000,g:1});}
    lamp(set,-5.6,-2.4,4.6,.9);
    /* dolly track */
    for(const dz of [.35,1.15])set.tube([-3.2,.07,dz],[3.2,.07,dz],.032,0xb8c2d8,{d:5000,g:1.4});
    for(let x=-3;x<=3;x+=.42)set.box(.09,.04,1.0,x,.025,.75,0x3a3f50,{d:2000});
    /* cinema camera on tripod */
    {const x=-.3,z=.75,M=0x2b3347,o={d:6500,g:1};
      set.box(1.0,.1,.9,x,.17,z,0x4a5268,o);
      for(const [dx,dz] of [[-.45,.3],[.45,.3],[0,-.42]])set.tube([x+dx,.22,z+dz],[x,1.25,z],.032,0x9aa4bc,{d:8000,g:1.3});
      set.box(.14,.16,.14,x,1.3,z,0x6a7288,o);set.box(.72,.42,.36,x,1.6,z,M,o);
      set.torus(x-.18,2.02,z,.19,.045,0x4b556e,{d:9000,g:1});set.torus(x+.22,2.02,z,.19,.045,0x4b556e,{d:9000,g:1});
      for(const cx of [x-.18,x+.22]){set.ball(cx,2.02,z,.05,.05,.08,0xd0d8ea,o);for(let i=0;i<6;i++){const a=i*Math.PI/3;set.tube([cx,2.02,z],[cx+Math.cos(a)*.18,2.02+Math.sin(a)*.18,z],.012,0x8a94ac,{d:9000});}}
      set.tube([x+.36,1.58,z],[x+.62,1.58,z],.13,M,o);set.tube([x+.62,1.58,z],[x+.78,1.58,z],.17,0x161b28,o);
      set.torus(x+.79,1.58,z,.15,.022,0xcfd8ee,{d:9000,g:1.5},0,Math.PI/2);set.box(.2,.12,.1,x-.46,1.72,z,0x12151f,o);
      set.box(.05,.05,.05,x-.2,1.72,z+.2,0xff2233,{d:9000,g:-1});}
    /* two film lights */
    for(const [x,z,face] of [[-2.7,-.4,1],[2.7,-.2,-1]]){const o={d:5500,g:1};
      for(const [dx,dz] of [[-.35,.25],[.35,.25],[0,-.35]])set.tube([x+dx,.02,z+dz],[x,.55,z],.022,0x8b94aa,o);
      set.tube([x,.55,z],[x,2.55,z],.028,0x8b94aa,o);set.box(.62,.5,.34,x,2.76,z,0x202738,o);
      for(const dx of [-.4,.4])set.box(.04,.52,.3,x+dx,2.76,z+.22,0x161a26,o);
      beam.disc(x,2.76,z+.18,.2,0xfff0c8,{d:6000,g:-1});halo(x,2.76,z+.25,0xffd890,1.5,.7);cone([x,2.72,z+.2],[x+face*2.0,.1,z+1.3],1.25,0xcf9a45,2000,.04);}
    /* director chair + slate */
    {const x=1.65,z=1.45,o={d:5500,g:.6};for(const dx of [-.3,.3]){set.tube([x+dx,0,z-.25],[x+dx,.68,z+.2],.025,0x8c6a45,o);set.tube([x+dx,0,z+.25],[x+dx,.68,z-.2],.025,0x8c6a45,o);set.tube([x+dx,.68,z-.22],[x+dx,1.35,z-.26],.025,0x8c6a45,o);}
      set.box(.66,.05,.46,x,.7,z,0x8f2430,o);set.box(.66,.26,.04,x,1.2,z-.25,0x8f2430,o);
      set.box(.78,.52,.05,-1.75,.3,1.55,0x11141d,o);set.text('NYC',-1.75,.27,1.585,.26,0xf4f7ff);
      for(let i=0;i<6;i++)set.box(.13,.11,.06,-2.08+i*.13,.63,1.55,i%2?0x11141d:0xe8ecf6,{d:7000,g:0});}
    set.done();const bon=beam.done();
    /* 255 frames = 255 projects (17 x 15), far to the side of the set */
    const grid=[];const GX=40;for(let k=0;k<15;k++){const s=solid();for(let i=0;i<17;i++){const x=GX+(i-8)*.5,y=6.1-k*.34;
        s.box(.4,.25,.02,x,y,0,R()<.5?0xf5a623:0xffc861,{d:2600,g:-1,jit:.25});
        for(const dy of [-.145,.145])for(let h=0;h<5;h++)s.box(.035,.022,.02,x-.16+h*.08,y+dy,0,0x7d8db2,{d:2500,g:-1});}grid.push(s.done());}
    const lab=solid();lab.text('255 PROJECTS',GX,.62,0,.5,0xf2f5ff);lab.text('998 PERMITS · OCTOBER',GX,.05,0,.27,0xffbf55);const labOn=lab.done();
    air(18,6,10,4);stars();
    tick=(u,f)=>{bon.value=.85+.15*sm(f*6);grid.forEach((g,k)=>g.value=.08+.92*sm((f-.5-k*.018)/.07));labOn.value=sm((f-.72)/.14);};
    plates=[
      {t:0,  a:{c:[.15,1.65,.75],w:1.7,yaw:.3,pitch:.03},b:{c:[0,1.8,-.3],w:6.4,yaw:-.1,pitch:.1}},
      {t:.52,a:{c:[GX,3.4,0],w:8.4,yaw:.16,pitch:-.02},b:{c:[GX,2.85,0],w:11.0,yaw:0,pitch:0},ap:50}];
  };

  /* 4 — elevated station with empty tracks; tilt down to the shuttle bus at the kerb */
  S.shuttle=()=>{const set=solid(),bus=solid({mirror:true}),sig=solid();ground(set,60,-24,18);
    const ST=0x39465e,o={d:900,g:.6};
    for(let x=-12;x<=12;x+=4){for(const z of [-5.4,-3.0]){set.box(.24,4.1,.24,x,2.05,z,ST,o);set.box(.4,.06,.4,x,4.08,z,0x6b7890,{d:2000});}
      set.box(.2,.2,2.7,x,4.0,-4.2,ST,o);set.tube([x,3.0,-3.0],[x+1.1,4.0,-3.0],.06,ST,o);set.tube([x,3.0,-3.0],[x-1.1,4.0,-3.0],.06,ST,o);}
    set.box(30,.34,.12,0,4.24,-2.85,0x33415a,{d:900,g:.8});for(let x=-14;x<14;x+=.45)set.box(.05,.3,.05,x,4.24,-2.77,0x7d8aa4,{d:2500});
    for(const z of [-3.4,-4.5])set.box(30,.07,.07,0,4.5,z,0xc3ccdf,{d:3000,g:1.6});
    for(let x=-14;x<14;x+=.55)set.box(.2,.08,1.8,x,4.41,-3.95,0x352c28,{d:900,jit:.3});
    set.box(30,.18,1.5,0,4.65,-6.0,0x242b3c,{d:420});set.box(30,.04,.12,0,4.76,-5.28,0xe0b52c,{d:2600,g:-1});
    for(let x=-9;x<=9;x+=3.6){set.tube([x,4.7,-6.4],[x,6.6,-6.4],.05,ST,{d:2600,g:.8});set.box(3.4,.09,1.5,x,6.65,-6.1,0x2a3347,{d:420});set.box(.9,.05,.2,x,6.55,-5.9,0xdce8ff,{d:2000,g:-1});halo(x,6.45,-5.9,0xaac4ff,1.2,.35);}
    set.disc(-1.7,5.72,-5.2,.5,0xd5232f,{d:7000,g:-1});set.text('3',-1.7,5.7,-5.17,.64,0xffffff);
    set.box(2.5,.52,.06,.55,5.7,-5.22,0x0b0d14,{d:2000});set.text('NO TRAINS',.55,5.69,-5.17,.3,0xffd21f);
    set.box(.18,.5,.18,2.5,4.95,-3.0,0x10131c,{d:4000,g:.8});
    lamp(set,5.4,-1.4,4.0,-1.0);
    /* bus stop sign */
    set.tube([-3.55,0,1.0],[-3.55,2.5,1.0],.035,0x9aa4bc,{d:7000,g:1});set.box(.72,.5,.05,-3.55,2.55,1.0,0x1252c4,{d:5000,g:.5});set.text('B99',-3.55,2.55,1.04,.26,0xffffff);
    set.box(40,.16,.3,0,.08,1.35,0x555d72,{d:600});
    set.done();sig.ball(2.5,5.06,-2.9,.07,.07,.05,0xff1f2f,{d:9000,g:-1});sig.done();halo(2.5,5.06,-2.85,0xff2030,.8,.8);
    /* shuttle bus, front to the left */
    {const x=.1,z=-.2,WT=0xcfd6e6,BL=0x1747b8,p={d:2600,g:.8};
      const arch=cx=>Array.from({length:13},(_,i)=>{const a=i*Math.PI/12;return [cx+Math.cos(a)*.52,.42+Math.sin(a)*.52];});
      bus.side([[-2.85,.45],[-2.9,1.15],[2.9,1.15],[2.88,.45],...arch(1.85),...arch(-1.85)],1.7,.1,x,0,z,BL,p);
      bus.side([[-2.9,1.14],[-2.82,2.45],[-2.6,2.7],[2.75,2.7],[2.9,2.5],[2.9,1.14]],1.7,.12,x,0,z,WT,p);
      for(let i=0;i<6;i++)bus.box(.62,.72,.03,x-1.55+i*.75,1.82,z+.86,0xb98a52,{d:1700,g:-1,jit:.4});
      for(let i=0;i<7;i++)bus.box(.07,.78,.05,x-1.93+i*.75,1.82,z+.875,0x1a2133,{d:4000,g:1});
      bus.box(.55,1.75,.03,x-2.42,1.35,z+.865,0x24344f,{d:3000,g:1.6});bus.box(.02,1.75,.02,x-2.42,1.35,z+.89,0xaab6ce,{d:9000});
      bus.box(2.5,.34,.05,x+.1,2.46,z+.87,0x080a10,{d:2500});bus.text('B99 SHUTTLE',x+.1,2.45,z+.91,.23,0xffb02a);
      bus.box(.06,.16,.3,x-2.92,.78,z+.55,0xfff0cc,{d:9000,g:-1});bus.box(.06,.3,.16,x+2.92,.9,z+.7,0xd5161f,{d:9000,g:-1});
      for(const dx of [-1.85,1.85]){wheel(bus,x+dx,.45,z+.76,.45,.12);}}
    bus.done();cone([-2.9,.8,.35],[-6.2,.1,.8],.7,0xd8c48a,1200,.07);air(22,8,12,4);stars();
    plates=[
      {t:0,  a:{c:[-1.5,5.72,-5.2],w:2.1,yaw:-.1,pitch:-.05},b:{c:[0,5.1,-4.4],w:6.4,yaw:.04,pitch:-.02}},
      {t:.42,a:{c:[-1.6,1.4,.3],w:4.6,yaw:-.36,pitch:.03},b:{c:[-.3,1.95,-.8],w:8.6,yaw:-.12,pitch:.07}}];
  };
  if(!S[cfg.scene])throw new Error('kenburns: unknown scene "'+cfg.scene+'" (have: '+Object.keys(S).join(', ')+')');
  S[cfg.scene]();

  const mix=document.createElement('canvas');mix.width=1440;mix.height=2560;const mx=mix.getContext('2d');
  function shot(gl,P,q){const k=.65*cl(q,-.2,1.2)+.35*sm(q),l=(a,b)=>a+(b-a)*k,A=P.a,B=P.b;
    const c=[0,1,2].map(i=>l(A.c[i],B.c[i])),w=Math.exp(l(Math.log(A.w),Math.log(B.w))),yaw=l(A.yaw,B.yaw),pitch=l(A.pitch,B.pitch);
    const dist=w/(2*TAN*W/H);cam.position.set(c[0]+dist*Math.sin(yaw)*Math.cos(pitch),c[1]+dist*Math.sin(pitch),c[2]+dist*Math.cos(yaw)*Math.cos(pitch));
    cam.position.y=Math.max(.25,cam.position.y);cam.lookAt(c[0],c[1],c[2]);
    cam.setViewOffset(W,H,0,170,W,H);cam.updateProjectionMatrix();U.uFocus.value=cam.position.distanceTo(new THREE.Vector3(...c));U.uAp.value=P.ap||1.6;
    gl.render(sc,cam);}
  /* returns a canvas holding the finished (possibly dissolving) frame */
  return {kb:true,render(gl,u,t,dur){
    const f=cl(u/Math.max(1,dur)),X_=Math.min(.35,dur*.09)/dur;U.uT.value=t;tick(u,f);
    const q=i=>{const s=plates[i].t,e=plates[i+1]?plates[i+1].t:1;return (f-(i?s-X_:s))/((plates[i+1]?e+X_:e)-(i?s-X_:s));};
    let i=plates.length-1;while(i>0&&f<plates[i].t-X_)i--;
    const w=i?sm((f-(plates[i].t-X_))/(2*X_)):1;
    mx.globalAlpha=1;
    if(w<1){shot(gl,plates[i-1],q(i-1));mx.drawImage(gl.domElement,0,0);mx.globalAlpha=w;}
    shot(gl,plates[i],q(i));mx.drawImage(gl.domElement,0,0);mx.globalAlpha=1;
    return mix;}};
};}
