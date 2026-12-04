"""TONY hologram + arcs engine. Needs numpy, Pillow, scipy, ffmpeg. Each *_scene returns frame(t,i)->PIL image 1080x1920."""
import os, json, math, functools, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from scipy import ndimage
W,H,FPS=1080,1920,30
WHITE=(245,245,245); RED=(242,29,47); AMBER=(245,166,35); CYAN=(120,200,255)
def clamp(x,a=0.,b=1.): return max(a,min(b,x))
def ease(x): x=clamp(x); return x*x*(3-2*x)
def prog(t,st,d=0.4): return 1-(1-clamp((t-st)/d))**3
def mix(a,b,k): return tuple(int(x+(y-x)*k) for x,y in zip(a,b))
@functools.lru_cache(None)
def font(sz,head=False):
    q='Roboto Condensed:black' if head else 'Inter:bold'
    p='/usr/share/fonts/truetype/google-fonts/ofl/roboto/Roboto[wdth,wght].ttf' if head else '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
    if not os.path.exists(p): p=subprocess.run(['fc-match','-f','%{file}',q],capture_output=True,text=True).stdout
    f=ImageFont.truetype(p,sz)
    if head:
        try: f.set_variation_by_name('Condensed Black')
        except Exception: pass
    return f
def text(img,xy,s,f,fill=WHITE,a=1.0,anchor='la'):
    if a<=0.01 or not s: return
    m=Image.new('L',img.size,0); ImageDraw.Draw(m).text(xy,s,font=f,fill=int(255*min(a,1)),anchor=anchor)
    img.paste((0,0,0),(0,0),m.filter(ImageFilter.GaussianBlur(6))); img.paste(fill,(0,0),m)
def box(img,r,col,a,fill=(6,12,22)):
    d=ImageDraw.Draw(img,'RGBA'); d.rounded_rectangle(r,14,fill=fill+(int(225*a),),outline=col+(int(255*a),),width=3)
def chrome(img,label=None,t=9):
    d=ImageDraw.Draw(img); d.ellipse([60,162,77,179],fill=RED); text(img,(86,140),'TONY.',font(56,True))
    if label:
        f=font(25); w=f.getlength(label)+40; a=prog(t,0.2); box(img,(1018-w,148,1018,200),CYAN,a)
        text(img,(1018-w/2,174),label,f,WHITE,a,'mm')
def hologram(L,i,t):
    """bloom + moving scanlines + slight flicker. Only for the light layer, never for headlines or captions."""
    bloom=L.resize((W//4,H//4)).filter(ImageFilter.GaussianBlur(5)).resize((W,H))
    a=np.asarray(ImageChops.add(L,bloom.point(lambda v:int(v*0.85)))).astype(np.float32)
    scan=0.86+0.14*((np.sin((np.arange(H)-t*70)*2*np.pi/7)+1)/2)
    a*=scan[:,None,None]*(1-0.06*max(0,math.sin(t*37)*math.sin(t*11.3)))
    return Image.fromarray(a.clip(0,255).astype(np.uint8))
def compose(light,i,t):
    bg=Image.new('RGB',(W,H),(6,6,7)); return ImageChops.add(bg,hologram(light,i,t))
def render(frame,dur,out,parts=4):
    """parallel parts, joined without re-encoding; add sound afterwards with -c:v copy"""
    import multiprocessing as mp
    N=round(dur*FPS); names=[f'{out}.p{k}.mp4' for k in range(parts)]
    def job(k):
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','19','-maxrate','9M','-bufsize','14M','-pix_fmt','yuv420p',names[k]],stdin=subprocess.PIPE)
        for i in range(N*k//parts,N*(k+1)//parts): p.stdin.write(np.asarray(frame(i/FPS,i)).tobytes())
        p.stdin.close(); assert p.wait()==0
    ps=[mp.get_context('fork').Process(target=job,args=(k,)) for k in range(parts)]
    [p.start() for p in ps]; [p.join() for p in ps]; assert all(p.exitcode==0 for p in ps)
    open(out+'.txt','w').write(''.join(f"file '{os.path.abspath(n)}'\n" for n in names))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',out+'.txt','-c','copy',out],check=True)
    [os.remove(n) for n in names+[out+'.txt']]
def rings_of(geom):
    c=geom['coordinates']; return c if geom['type']=='MultiPolygon' else [c]
# ---------- 1. globe with great-circle arcs ----------
def vec(lo,la):
    lo,la=np.radians(lo),np.radians(la); return np.stack([np.cos(la)*np.sin(lo),np.sin(la),np.cos(la)*np.cos(lo)],-1)
def globe_scene(land_geojson,cities,hub=('NEW YORK',-74.0,40.72),zoom_at=2.5,dur=3.7,label='ILLUSTRATION · NOT REAL ROUTES'):
    """cities: [(NAME,lon,lat,start_s,colour)] ; every arc must be a sourced link, otherwise keep the illustration label"""
    mask=Image.new('L',(3600,1800),0); md=ImageDraw.Draw(mask)
    for f in json.load(open(land_geojson))['features']:
        for p in rings_of(f['geometry']):
            for k,r in enumerate(p): md.polygon([((x+180)*10,(90-y)*10) for x,y in r],fill=0 if k else 255)
    mk=np.array(mask); pts=[(lo,la) for la in np.arange(-58,80,0.95) for lo in np.arange(-180,180,0.95/max(0.18,math.cos(math.radians(la)))) if mk[min(1799,int((90-la)*10)),min(3599,int((lo+180)*10))]]
    pts=np.array(pts); dots=vec(pts[:,0],pts[:,1]); b=vec(hub[1],hub[2])
    def frame(t,i):
        k=ease(t/zoom_at); z=ease((t-zoom_at)/(dur-zoom_at))
        a0=math.radians(-36+(hub[1]+36)*k); b0=math.radians(24+(hub[2]-24)*ease(t/3))
        V=np.array([[1,0,0],[0,math.cos(b0),-math.sin(b0)],[0,math.sin(b0),math.cos(b0)]])@np.array([[math.cos(a0),0,-math.sin(a0)],[0,1,0],[math.sin(a0),0,math.cos(a0)]])
        R=455*(2900/455)**(z**1.6); cx,cy=540,990-30*z
        def proj(v,alt=0): q=(v@V.T)*(R*(1+np.asarray(alt)))[...,None]; return np.stack([cx+q[...,0],cy-q[...,1]],-1),q[...,2]
        yy,xx=np.mgrid[0:H//4,0:W//4]; r=np.hypot(xx*4-cx,yy*4-cy)/R
        rim=np.where(r<1,np.clip(r,0,1)**5*0.34,np.exp(-((r-1)/0.045)**2)*0.28)
        L=Image.fromarray((rim[...,None]*np.array([150,175,215])).clip(0,255).astype(np.uint8)).resize((W,H)); d=ImageDraw.Draw(L)
        q,zz=proj(dots); vis=(zz>0)&(q>-5).all(1)&(q[:,0]<W+5)&(q[:,1]<H+5); rad=max(1.7,R*0.0042)
        for (x,y),dz in zip(q[vis],zz[vis]/R):
            s=int(70+165*dz); d.ellipse([x-rad,y-rad,x+rad,y+rad],fill=(int(s*.82),int(s*.88),s))
        fade=1-ease((t-zoom_at-0.2)/0.6); names=[]
        for name,lo,la,st,col in cities:
            if t<st or fade<=0: continue
            a=vec(lo,la); u=np.linspace(0,1,120); w=math.acos(float(np.clip(a@b,-1,1)))
            path=(np.sin((1-u)*w)[:,None]*a+np.sin(u*w)[:,None]*b)/math.sin(w)
            q,zz=proj(path,np.sin(math.pi*u)*(0.05+0.17*w)); n=int(prog(t,st,1.1)*119)
            for j in range(n):
                if zz[j]<-0.05*R: continue
                ph=(u[j]*1.6-(t-st)*1.3)%1; hot=ph>0.72
                d.line([tuple(q[j]),tuple(q[j+1])],fill=tuple(int(c*fade*(1 if hot else .7)) for c in col),width=9 if hot else 4)
            p,pz=proj(a[None])
            if pz[0]>0: x,y=p[0]; d.ellipse([x-7,y-7,x+7,y+7],fill=tuple(int(c*fade) for c in col)); names.append((name,x,y))
        p,_=proj(b[None]); x,y=p[0]
        for j in (0,.33,.66):
            u=(t*.9+j)%1; rr=14+u*95
            d.ellipse([x-rr,y-rr*.8,x+rr,y+rr*.8],outline=tuple(int(c*(1-u)) for c in RED),width=4)
        d.ellipse([x-9,y-9,x+9,y+9],fill=RED)
        img=compose(L,i,t)
        for name,nx,ny in names: text(img,(nx,ny+18),name,font(22),WHITE,fade,'ma')
        text(img,(x+26,y+20),hub[0],font(34),RED,prog(t,1.3))
        chrome(img); text(img,(60,1480),label,font(20),(160,175,200)); return img
    return frame
# ---------- 2. borough hologram map ----------
def city_scene(borough_geojson,highlight,title,focus=None,dur=4.0,source='MAP: NYC OPEN DATA BOROUGH BOUNDARIES'):
    """highlight: boroname ; focus: (lon,lat) from a source, drawn as beam and rings"""
    boro=[(f['properties']['boroname'],np.array(p[0])) for f in json.load(open(borough_geojson))['features'] for p in rings_of(f['geometry']) if len(p[0])>40]
    boro=[(n,r[::max(1,len(r)//500)]) for n,r in boro]
    def frame(t,i):
        k=ease(t/dur); zoom=1900+800*k; pit=math.radians(62-6*k); lon0=-73.975-.012*k; lat0=40.70+.022*k
        def cam(pts,z=0):
            p=np.asarray(pts,float); x=(p[:,0]-lon0)*math.cos(math.radians(40.7))*zoom; y=(p[:,1]-lat0)*zoom
            depth=2400+y*math.sin(pit)-z*math.cos(pit); s=2400/np.maximum(depth,200)
            return [tuple(q) for q in np.c_[540+x*s,1020-(y*math.cos(pit)+z*math.sin(pit))*s]]
        L=Image.new('RGB',(W,H),(0,0,0))
        for j,(n,r) in enumerate(sorted(boro,key=lambda b:-b[1][:,1].max())):
            rise=prog(t,.03*j,.8); hot=prog(t,1.7,.5) if n==highlight else 0
            if rise<=0: continue
            col=mix((185,205,235),RED,hot); c=lambda m: tuple(int(v*m*rise) for v in col)
            g=cam(r); tp=cam(r,(34+34*hot)*rise*zoom/2200)
            fl=Image.new('RGB',(W,H),(0,0,0)); ImageDraw.Draw(fl).polygon(tp,fill=c(.13+.17*hot)); L=ImageChops.add(L,fl); d=ImageDraw.Draw(L)
            d.line(g+g[:1],fill=c(.28))
            for q in range(0,len(r),4): d.line([g[q],tp[q]],fill=c(.22))
            d.line(tp+tp[:1],fill=c(1),width=3)
        a=prog(t,2.1,.5)
        if focus and a>0:
            x,y=cam([focus],70*zoom/2200)[0]; d=ImageDraw.Draw(L)
            d.line([(x,y),(x,y-330*a)],fill=AMBER,width=12)
            for j in (0,.5):
                s=(t*.9+j)%1; rr=18+s*130; d.ellipse([x-rr,y-rr*.45,x+rr,y+rr*.45],outline=tuple(int(v*(1-s)*a) for v in AMBER),width=4)
        img=compose(L,i,t); chrome(img); text(img,(62,240),title,font(84,True),WHITE,prog(t,.1))
        text(img,(60,1480),source,font(20),(160,175,200)); return img
    return frame
# ---------- 3. building hologram from NYC Open Data footprints ----------
def building_scene(footprints_geojson,lon,lat,bin_id,title,source='NYC OPEN DATA BUILDING FOOTPRINTS · SIMPLIFIED MASSING',dur=4.6,radius=520):
    B=[]
    for f in json.load(open(footprints_geojson))['features']:
        p=f['properties']
        try: h=float(p.get('height_roof') or 0)/3.28084
        except ValueError: h=0
        for poly in rings_of(f['geometry']) if h>0 else []:
            r=np.array(poly[0])[:-1]
            B.append((np.stack([(r[:,0]-lon)*111320*math.cos(math.radians(lat)),(r[:,1]-lat)*110950],1),h,str(p.get('bin'))==str(bin_id)))
    top_h=max(h for _,h,m in B if m)
    def frame(t,i):
        k=ease(t/dur); yaw=math.radians(-38+72*k); pit=math.radians(38-18*k); dist=top_h*(5.6-2.0*k); tz=top_h*(.16+.4*k)
        eye=np.array([dist*math.cos(pit)*math.sin(yaw),-dist*math.cos(pit)*math.cos(yaw),tz+dist*math.sin(pit)])
        fw=np.array([0,0,tz])-eye; fw/=np.linalg.norm(fw); rt=np.cross(fw,[0,0,1]); rt/=np.linalg.norm(rt); up=np.cross(rt,fw)
        def cam(xy,z):
            v=np.c_[xy,np.full(len(xy),z)]-eye; d_=np.maximum(v@fw,20); return [tuple(q) for q in np.c_[540+1900*(v@rt)/d_,1010-1900*(v@up)/d_]]
        L=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(L)
        for xy,h,main in sorted(B,key=lambda b:-np.linalg.norm(np.r_[b[0].mean(0),0]-eye)):
            dist_=np.hypot(*xy.mean(0)); rise=prog(t,dist_/900,.9)
            if (dist_>radius and not main) or rise<=0: continue
            hh=h*rise; g=cam(xy,0); tp=cam(xy,hh); s=1.0 if main else 1-clamp((dist_-200)/450)*.7
            col=mix((170,200,235),RED,prog(t,1.5,.5)) if main else (110,140,185)
            c=lambda m: tuple(int(v*m*s) for v in col)
            if main:
                for j in range(len(xy)): n=(j+1)%len(xy); d.polygon([g[j],g[n],tp[n],tp[j]],fill=c(.16))
            for j in range(0,len(xy),1 if len(xy)<20 else 2): d.line([g[j],tp[j]],fill=c(.85 if main else .55),width=2 if main else 1)
            d.line(tp+tp[:1],fill=c(1 if main else .7),width=3 if main else 1)
            if main:
                for z in np.arange(12,hh,12): q=cam(xy,z); d.line(q+q[:1],fill=c(.35))
                q=cam(xy,(t*140)%max(hh,1)); d.line(q+q[:1],fill=AMBER,width=4)
        img=compose(L,i,t); chrome(img); text(img,(62,240),title,font(84,True),WHITE,prog(t,.1))
        text(img,(60,1480),source,font(20),(160,175,200)); return img
    return frame
# ---------- 4. person card scene (only a photo the user attached; subject on pure black) ----------
def person_scene(photo,name,credit,cards,label='AI-STYLIZED PHOTO',draw_rings=True):
    """cards: [(TITLE,[lines],footnote_or_None,start_s)] max 3. The photo is only scaled, never repainted."""
    src=Image.open(photo).convert('RGB'); A=np.asarray(src).max(2)
    ys,xs=np.nonzero(ndimage.binary_opening(A>34,iterations=2)); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max()
    sc=min(900/(x1-x0),1190/(y1-y0)); rs=src.resize((round(src.width*sc),round(src.height*sc)),Image.LANCZOS)
    plate=Image.new('RGB',(W,H),(0,0,0)); plate.paste(rs,(round(480-(x0+x1)/2*sc),round(1530-y1*sc)))
    P=np.asarray(plate).astype(np.float32); lum=P.max(2)
    m=ndimage.binary_fill_holes(ndimage.binary_closing(lum>34,iterations=3)); m=ndimage.binary_opening(m,iterations=2)
    lab,n=ndimage.label(m); m=lab==1+int(np.argmax(ndimage.sum(m,lab,range(1,n+1))))
    solid=ndimage.gaussian_filter(ndimage.binary_erosion(m,iterations=3).astype(np.float32),2.0); alpha=np.maximum(solid,np.clip(lum/150,0,1))
    top=int(np.nonzero(m.any(1))[0][0]); RY=1465; RX=480
    rng=np.random.default_rng(7); py,px=np.nonzero(m&(lum>34)); keep=py<RY-30; py,px=py[keep],px[keep]; N=min(5200,len(px)); ix=rng.choice(len(px),N,replace=False)
    TG=np.c_[px[ix],py[ix]].astype(float); COL=P[py[ix],px[ix]]; ang=rng.random(N)*2*math.pi; rr=np.sqrt(rng.random(N))
    SR=np.c_[RX+np.cos(ang)*rr*360,RY+np.sin(ang)*rr*70]; SW=rng.normal(0,1,N)
    DEL=.35+(1-(TG[:,1]-TG[:,1].min())/np.ptp(TG[:,1]))*.8+rng.random(N)*.25
    slots=[(662,470,1018,636),(668,690,1018,812),(668,872,1018,1122)]; yv=np.arange(H)
    def anchor(y):
        row=np.nonzero(m[y])[0]; return (int(row.max())-22 if len(row) else 600, y)
    anchors=[anchor(max(top+int(f*(RY-top)),top+60)) for f in (.14,.34,.54)]
    def frame(t,i):
        rev=ease((t-1.45)/1.15); cut=RY+60-(RY+60-top)*rev
        vis=np.clip((yv-cut)/24+.5,0,1) if rev<1 else np.ones(H)
        vis=np.maximum(vis,np.clip((yv-RY+110)/80,0,1)*prog(t,.1,.6))
        img=np.full((H,W,3),4.0)*(1-(alpha*vis[:,None])[...,None])+P*vis[:,None,None]
        if 0<rev<1: img+=(np.exp(-((yv-cut)/16)**2)[:,None]*solid)[...,None]*np.array((90,170,255))
        fade=1-prog(t,2.2,.7)
        if fade>0:
            q=np.clip((t-DEL)/.85,0,1); on=t>DEL; q=q*q*(3-2*q); X=SR+(TG-SR)*q[:,None]; X[:,0]+=np.sin(q*math.pi)*SW*55
            col=(np.array(CYAN)*(1-q[:,None]**2)+COL*q[:,None]**2)*fade; xx=X[on,0].astype(int); yy=X[on,1].astype(int)
            for dx in range(3):
                for dy in range(3):
                    a_,b_=np.clip(yy+dy,0,H-1),np.clip(xx+dx,0,W-1); img[a_,b_]=np.maximum(img[a_,b_],col[on])
        out=Image.fromarray(img.clip(0,255).astype(np.uint8))
        if draw_rings:
            L=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(L); g=prog(t,0,.6)
            for rx,sp,k,seg,wd in ((405,.55,60,.45,4),(352,-.9,14,.6,3),(238,1.3,6,.45,4)):
                r=rx*g
                for j in range(k):
                    s=(j/k*360+math.degrees(t*sp))%360; d.arc([RX-r,RY-r*.147,RX+r,RY+r*.147],s,s+360/k*seg,fill=(55,135,215),width=wd)
            out=ImageChops.add(out,ImageChops.add(L,L.filter(ImageFilter.GaussianBlur(5))).point(lambda v:int(v*.75)))
        shade=1-.6*np.exp(-((yv-1335)/75)**2)*prog(t,2.4)
        out=Image.fromarray((np.asarray(out)*shade[:,None,None]).astype(np.uint8))
        chrome(out,label,t)
        for j,(title,lines,note,st) in enumerate(cards[:3]):
            a=prog(t,st,.45)
            if a<=0: continue
            cx0,cy0,cx1,cy1=slots[j]; col=RED if j==2 else CYAN; p=np.array(anchors[j],float); e=np.array((cx0-34,cy0+44.))
            d=ImageDraw.Draw(out,'RGBA'); k=prog(t,st,.35); d.line([tuple(p),tuple(p+(e-p)*min(1,k*1.6))],fill=col+(230,),width=3)
            d.ellipse([p[0]-7,p[1]-7,p[0]+7,p[1]+7],fill=(235,248,255,int(255*a)))
            b=prog(t,st+.2); dx=int((1-b)*50)
            if b<=0: continue
            d.line([tuple(e),(cx0+dx,cy0+44)],fill=col+(int(230*b),),width=3); box(out,(cx0+dx,cy0,cx1+dx,cy1),col,b)
            text(out,(cx0+24+dx,cy0+20),title,font(24),mix(col,WHITE,.35),b)
            for q_,s in enumerate(lines):
                f=font(34)
                while f.getlength(s)>cx1-cx0-40: f=font(f.size-1)
                text(out,(cx0+24+dx,cy0+72+q_*43),s[:int(len(s)*clamp((t-st-.35-.18*q_)/.3))],f,WHITE,b)
            if note:
                f=font(17)
                while f.getlength(note)>cx1-cx0-40: f=font(f.size-1)
                text(out,(cx0+24+dx,cy1-34),note,f,(190,205,225),prog(t,st+1))
        n_=prog(t,2.45,.5)
        if n_>0:
            f=font(124,True)
            while f.getlength(name)>900: f=font(f.size-2,True)
            text(out,(500,1268+int((1-n_)*36)),name,f,WHITE,n_,'ma')
            ImageDraw.Draw(out,'RGBA').line([(60,1408),(940,1408)],fill=RED+(int(235*n_),),width=4)
            cf=font(24)
            while cf.getlength(credit)>940: cf=font(cf.size-1)
            text(out,(500,1424),credit,cf,(220,230,242),prog(t,2.8),'ma')
        return out
    return frame
# ---------- 5. satellite briefing: real top-down imagery, zoom to a sourced point ----------
def ortho_fetch(lon,lat,width_m,out):
    """9:16 NYS ITS orthoimage centred on (lon,lat); width_m = ground width in metres"""
    x=6378137*math.radians(lon); y=6378137*math.log(math.tan(math.pi/4+math.radians(lat)/2))
    hw=width_m/math.cos(math.radians(lat))/2; hh=hw*16/9
    url=('https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export'
         f'?bbox={x-hw},{y-hh},{x+hw},{y+hh}&bboxSR=3857&imageSR=3857&size=2160,3840&format=jpg&f=image')
    subprocess.run(['curl','-sfL','--max-time','90','-o',out,url],check=True); Image.open(out).verify(); return out
def satellite_scene(levels,lon,lat,title,place,dur=5.0,source='AERIAL IMAGERY: NYS ITS GEOSPATIAL SERVICES · 2022–2025 · NOT LIVE'):
    """levels: [(image_path,width_m)] widest first, all 9:16 and centred on (lon,lat) from a source. Photo is never repainted."""
    ims=[(Image.open(p).convert('RGB'),float(w)) for p,w in levels]
    w0=ims[0][1]; w1=ims[-1][1]*(0.85 if len(ims)>1 else 0.25)
    yv=np.arange(H); shade=1-.62*np.maximum(np.clip((520-yv)/260,0,1),np.clip((yv-1330)/170,0,1))
    def crop(im,iw,vw):
        k=vw/iw; cw,ch=im.width*k,im.height*k
        return im.resize((W,H),Image.BICUBIC,box=((im.width-cw)/2,(im.height-ch)/2,(im.width+cw)/2,(im.height+ch)/2))
    def frame(t,i):
        vw=w0*(w1/w0)**ease(t/(dur*0.75))
        ok=[j for j,(_,w) in enumerate(ims) if w>=vw] or [0]; j=ok[-1]; img=crop(*ims[j],vw)
        if j>0:  # fade the sharper level in so the switch is not visible
            a=clamp((ims[j][1]/vw-1)/0.25)
            if a<1: img=Image.blend(crop(*ims[j-1],vw),img,a)
        A=np.asarray(img).astype(np.float32)*np.array((.78,.86,.98))
        A*=(shade*(0.93+0.07*((np.sin((yv-t*70)*2*np.pi/7)+1)/2)))[:,None,None]
        img=Image.fromarray(A.clip(0,255).astype(np.uint8))
        L=Image.new('RGB',(W,H),(0,0,0)); d=ImageDraw.Draw(L); cx,cy=W//2,H//2; lock=prog(t,dur*0.55,.6)
        for r,sp,n,col in ((330,.5,4,CYAN),(250,-.8,3,CYAN),(150,1.2,2,RED)):
            rr=r*(1.6-.6*lock) if col==RED else r
            for k in range(n):
                s=(k*360/n+math.degrees(t*sp))%360; d.arc([cx-rr,cy-rr,cx+rr,cy+rr],s,s+360/n*.55,fill=col,width=4)
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): d.line([(cx+dx*60,cy+dy*60),(cx+dx*380,cy+dy*380)],fill=(70,130,190),width=2)
        sw=1-clamp((t-dur*0.55)/0.4)
        if sw>0:
            y=(t*620)%H; d.line([(0,y),(W,y)],fill=tuple(int(c*sw) for c in CYAN),width=3)
        if lock>0:
            u=(t*.9)%1; rr=14+u*110; d.ellipse([cx-rr,cy-rr,cx+rr,cy+rr],outline=tuple(int(c*(1-u)*lock) for c in RED),width=4)
        d.ellipse([cx-9,cy-9,cx+9,cy+9],fill=RED)
        img=ImageChops.add(img,ImageChops.add(L,L.filter(ImageFilter.GaussianBlur(6))))
        chrome(img,'SATELLITE BRIEFING',t); text(img,(62,240),title,font(84,True),WHITE,prog(t,.1))
        if lock>0:
            f=font(34); bw=f.getlength(place)+48; box(img,(cx-bw/2,1360,cx+bw/2,1428),RED,lock); text(img,(cx,1394),place,f,WHITE,lock,'mm')
            text(img,(cx,1322),f'{lat:.5f}, {lon:.5f}',font(24),mix(CYAN,WHITE,.5),lock,'mm')
        sf=font(20)
        while sf.getlength(source)>960: sf=font(sf.size-1)
        text(img,(60,1465),source,sf,(200,215,235)); return img
    return frame
# ---------- 6. fixed daily opening: spinning globe, USA blue, New York red, zoom in ----------
def intro_scene(land_geojson,countries_geojson,date,dur=5.0,hub=(-74.006,40.7128)):
    """date: e.g. 'NOVEMBER 30, 2026'. dur follows the opening voice clip. Arcs are decoration, so the label stays."""
    def raster(feats):
        m=Image.new('L',(3600,1800),0); d=ImageDraw.Draw(m)
        for f in feats:
            for p in rings_of(f['geometry']):
                for k,r in enumerate(p): d.polygon([((x+180)*10,(90-y)*10) for x,y in r],fill=0 if k else 255)
        return np.array(m)
    usf=[f for f in json.load(open(countries_geojson))['features'] if f['properties'].get('ADM0_A3')=='USA']
    land=raster(json.load(open(land_geojson))['features']); us=raster(usf)
    def grid(mask,step):
        pts=[(lo,la) for la in np.arange(-58,80,step) for lo in np.arange(-180,180,step/max(.18,math.cos(math.radians(la))))
             if mask[min(1799,int((90-la)*10)),min(3599,int((lo+180)*10))]]
        p=np.array(pts); return p,vec(p[:,0],p[:,1])
    lp,ld=grid(land,.95); ld=ld[us[((90-lp[:,1])*10).astype(int).clip(0,1799),((lp[:,0]+180)*10).astype(int).clip(0,3599)]==0]
    _,ud=grid(us,.55)
    borders=[vec(*np.array(p[0]).T) for f in usf for p in rings_of(f['geometry']) if len(p[0])>20]
    b=vec(*hub); starts=[(-122.42,37.77),(-87.63,41.88),(-80.19,25.76),(-0.12,51.5),(-46.63,-23.55)]
    def frame(t,i):
        u=t/dur; spin=ease(u/.55); z=ease((u-.55)/.45)
        lon=70+(-96-70)*spin+(hub[0]+96)*ease((u-.5)/.3); lat=18+(38-18)*spin+(hub[1]-38)*ease((u-.5)/.3)
        a0,b0=math.radians(lon),math.radians(lat)
        V=np.array([[1,0,0],[0,math.cos(b0),-math.sin(b0)],[0,math.sin(b0),math.cos(b0)]])@np.array([[math.cos(a0),0,-math.sin(a0)],[0,1,0],[math.sin(a0),0,math.cos(a0)]])
        R=445*(3400/445)**(z**1.5); cx,cy=540,985
        def proj(v,alt=0): q=(v@V.T)*(R*(1+np.asarray(alt)))[...,None]; return np.stack([cx+q[...,0],cy-q[...,1]],-1),q[...,2]
        yy,xx=np.mgrid[0:H//4,0:W//4]; r=np.hypot(xx*4-cx,yy*4-cy)/R
        rim=np.where(r<1,np.clip(r,0,1)**5*.34,np.exp(-((r-1)/.045)**2)*.28)
        L=Image.fromarray((rim[...,None]*np.array([120,165,235])).clip(0,255).astype(np.uint8)).resize((W,H)); d=ImageDraw.Draw(L)
        blue=prog(t,dur*.18,.7)
        for dots,rad,isus in ((ld,max(1.7,R*.0042),False),(ud,max(1.5,R*.0028),True)):
            q,zz=proj(dots); vis=(zz>0)&(q>-20).all(1)&(q[:,0]<W+20)&(q[:,1]<H+20)
            for (x,y),dz in zip(q[vis],zz[vis]/R):
                s=int(55+120*dz); col=(int(s*.7),int(s*.74),int(s*.8))
                if isus: col=mix(col,(15,int(40+60*dz),255),blue)
                d.ellipse([x-rad,y-rad,x+rad,y+rad],fill=col)
        if blue>.02:
            for v in borders:
                q,zz=proj(v)
                for j in range(len(q)-1):
                    if zz[j]>0 and zz[j+1]>0: d.line([tuple(q[j]),tuple(q[j+1])],fill=tuple(int(c*blue) for c in (40,110,255)),width=4)
        fade=1-ease((u-.72)/.15)
        for n,(lo,la) in enumerate(starts):
            st=dur*(.3+.05*n)
            if t<st or fade<=0: continue
            a=vec(lo,la); s_=np.linspace(0,1,100); w=math.acos(float(np.clip(a@b,-1,1)))
            path=(np.sin((1-s_)*w)[:,None]*a+np.sin(s_*w)[:,None]*b)/math.sin(w)
            q,zz=proj(path,np.sin(math.pi*s_)*(.05+.17*w))
            for j in range(int(prog(t,st,.9)*99)):
                if zz[j]<-.05*R: continue
                hot=(s_[j]*1.6-(t-st)*1.3)%1>.72
                d.line([tuple(q[j]),tuple(q[j+1])],fill=tuple(int(c*fade*(1 if hot else .6)) for c in (190,225,255)),width=7 if hot else 3)
        p,pz=proj(b[None]); x,y=p[0]; red=prog(t,dur*.38,.5) if pz[0]>0 else 0
        if red>0:
            for j in (0,.33,.66):
                s=(t*.9+j)%1; rr=16+s*(110+150*z); d.ellipse([x-rr,y-rr*.8,x+rr,y+rr*.8],outline=tuple(int(c*(1-s)*red) for c in RED),width=5)
            rr=(11+16*z)*red; d.ellipse([x-rr,y-rr,x+rr,y+rr],fill=RED)
        img=compose(L,i,t)
        if red>0:  # steady red glow, outside the scanline layer
            g=Image.new('RGB',(W,H),(0,0,0)); rr=30+60*z; ImageDraw.Draw(g).ellipse([x-rr,y-rr,x+rr,y+rr],fill=tuple(int(c*red*.8) for c in RED))
            img=ImageChops.add(img,g.filter(ImageFilter.GaussianBlur(35)))
        sh=1-.75*np.maximum(np.clip((620-np.arange(H))/170,0,1),np.exp(-((np.arange(H)-1492)/45)**2))*ease(z*2)
        img=Image.fromarray((np.asarray(img)*sh[:,None,None]).astype(np.uint8)); chrome(img)
        text(img,(540,240),'WHAT HAPPENED IN',font(90,True),WHITE,prog(t,.2),'ma')
        text(img,(540,340),'NEW YORK TODAY?',font(116,True),WHITE,prog(t,.5),'ma')
        text(img,(540,480),date,font(34),RED,prog(t,.9),'ma')
        if z>.6: text(img,(x,y+80),'NEW YORK',font(46,True),WHITE,(z-.6)/.4,'ma')
        text(img,(60,1480),'ILLUSTRATION · NOT REAL ROUTES',font(20),(160,175,200),fade)
        return img
    return frame
