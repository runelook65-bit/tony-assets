import json,math,subprocess,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
R=6378137
def merc(lo,la): return (R*math.radians(lo), R*math.log(math.tan(math.pi/4+math.radians(la)/2)))
E=json.load(open('episode.json',encoding='utf-8'))
ST=E['stories']
LOC={k:(v['lon'],v['lat'],[(w,) for w in v['aerial']['widths']]) for k,v in ST.items()}
def fetch(a):
    k,lo,la,w=a
    x,y=merc(lo,la); hw=w/math.cos(math.radians(la))/2; hh=hw*16/9
    out=f'assets/aer/{k}_{w}.jpg'
    url=f'https://orthos.its.ny.gov/arcgis/rest/services/wms/Latest/MapServer/export?bbox={x-hw},{y-hh},{x+hw},{y+hh}&bboxSR=3857&imageSR=3857&size=2160,3840&format=jpg&f=image'
    r=subprocess.run(['curl','-sfL','--max-time','150','-o',out,url]).returncode
    if r: return (k,w,'FAIL',r)
    im=Image.open(out).convert('RGB').filter(ImageFilter.UnsharpMask(1.4,110,2)); im.save(out,quality=93)
    return (k,w,os.path.getsize(out))
jobs=[(k,v[0],v[1],w[0]) for k,v in LOC.items() for w in v[2]]
with ThreadPoolExecutor(4) as ex: print(list(ex.map(fetch,jobs)))
# geometry
boro=json.load(open('assets/geo/boro.geojson'))['features']
st=json.load(open('assets/geo/streets.geojson'))['features']
def simp(r,tol):
    out=[r[0]]
    for p in r[1:]:
        if math.hypot(p[0]-out[-1][0],p[1]-out[-1][1])>=tol: out.append(p)
    return out
import re
def build(k,lo,la,boxm):
    ox,oy=merc(lo,la); c=math.cos(math.radians(la))
    B=[]
    for f in boro:
        g=f['geometry']; polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
        for p in polys:
            r=[((m[0]-ox)*c,(m[1]-oy)*c) for m in (merc(*q) for q in p[0])]   # ground metres
            r=simp(r,30)
            if len(r)>20: B.append({'n':f['properties']['boroname'],'r':[[round(a),round(b)] for a,b in r]})
    S={'major':[],'minor':[]}
    if boxm:
        for f in st:
            g=f.get('geometry')
            if not g: continue
            lines=g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]
            name=f['properties'].get('full_street_name') or ''
            maj=bool(re.search(r'\b(AVE|BROADWAY|BLVD|PKWY|EXPY|DR|BRG|CONCOURSE|HWY)\b',name))
            for l in lines:
                m=[merc(*q) for q in l]
                pts=[((a-ox)*c,(b-oy)*c) for a,b in m]
                if abs(pts[0][0])>boxm or abs(pts[0][1])>boxm*1.6: continue
                for a,b in zip(pts,pts[1:]): S['major' if maj else 'minor']+= [round(a[0]),round(a[1]),round(b[0]),round(b[1])]
    json.dump({'boro':B,'streets':S},open(f'assets/geo/{k}.json','w'),separators=(',',':'))
    print(k,len(B),len(S['major'])//4,len(S['minor'])//4)
for k,v in LOC.items(): build(k,v[0],v[1],ST[k]['mapBox'])
build('city',-73.96,40.70,0)
def rel(k,lo,la):
    L=LOC[k]; ox,oy=merc(L[0],L[1]); x,y=merc(lo,la); c=math.cos(math.radians(L[1])); return [round((x-ox)*c),round((y-oy)*c)]
# çizgi uçları: east/north değerlerini bu çıktıdan episode.json'a yaz
for k,v in ST.items():
    for e in v['overlay'].get('ends',[]): print(k,e['label'],rel(k,e['lon'],e['lat']))
