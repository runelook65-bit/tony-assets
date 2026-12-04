import sys,os
from PIL import ImageDraw
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from tony_holo import *
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import json
I=json.load(open(S+'/episode.json',encoding='utf-8'))['intro']; N=I['frames']; D=N/30
base=intro_scene(S+'/assets/geo/land.geojson',S+'/assets/geo/countries.geojson',I['dateLine'],dur=D)
AG=I['agenda']
def tracked(img,cx,cy,s,f,sp,a,fill=WHITE):
    if a<=0.01: return
    w=sum(f.getlength(c) for c in s)+sp*(len(s)-1); x=cx-w/2
    for c in s:
        text(img,(x,cy),c,f,fill,a,'lm'); x+=f.getlength(c)+sp
agw=sum(font(27).getlength(c) for c in AG)+2.2*(len(AG)-1)
HW=int(agw/2)+18
def frame(t,i):
    img=base(t,i)
    if t<1.0:  # headline on screen from the first frame
        text(img,(540,240),'WHAT HAPPENED IN',font(90,True),WHITE,1,'ma'); text(img,(540,340),'NEW YORK TODAY?',font(116,True),WHITE,1,'ma')
    a=prog(t,1.2,.4)
    if a>0:
        ImageDraw.Draw(img,'RGBA').rectangle([540-HW,545,540+HW,601],fill=(8,12,20,int(190*a)))
        tracked(img,540,573,AG,font(27),2.2,a)
    b=prog(t,1.7,.4)
    if b>0:
        ImageDraw.Draw(img,'RGBA').rounded_rectangle([341,1343,739,1411],34,fill=RED+(int(255*b),))
        tracked(img,540,1377,'MORNING EDITION',font(31),4,b)
    return img
if len(sys.argv)>1:
    for t in (0.2,2.0,3.8): frame(t,int(t*30)).save(S+f'/out/intro_{t}.png')
    print(HW)
else: render(frame,D,S+'/out/intro_holo.mp4',parts=2)
