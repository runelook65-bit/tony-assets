import numpy as np,subprocess,re,os
from scipy import signal
from scipy.ndimage import minimum_filter1d,uniform_filter1d
import json
E=json.load(open('episode.json',encoding='utf-8'))
T={}; f=E['intro']['frames']
for c in E['scenes']: T[c['id']]=f/30; f+=c['frames']
SR=48000; D=f/30; N=int(D*SR)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,ch).astype(np.float64)
A=os.path.expanduser('~/tony_dl_audio/')
vo=load('vo/vo.mp3')
vs=[c['voStart'] for c in E['scenes']]+[E['voice']['end']]
SEG=[(0,vs[0],E['voice']['introAt'])]+[(vs[i],vs[i+1],T[c['id']]+.1) for i,c in enumerate(E['scenes'])]
V=np.zeros((N,2))
def add(buf,x,at,g=1.0,fin=.01,fout=.02):
    x=x.copy(); n=len(x); a=int(fin*SR); b=int(fout*SR)
    x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]
    i=int(at*SR); j=min(N,i+n); buf[i:j]+=x[:j-i]*g
for a,b,at in SEG: add(V,vo[int(a*SR):int(b*SR)],at)
act=uniform_filter1d(np.abs(V).max(1),int(.05*SR))>0.012
V*=0.16/np.sqrt((V[act]**2).mean())
env=uniform_filter1d(minimum_filter1d((~act).astype(float),int(.12*SR)),int(.3*SR))  # 1=no voice
voice=1-env
def trim(x):
    nz=np.argmax(np.abs(x).max(1)>0.01); return x[max(0,nz-240):]
def norm(x,r): 
    a=np.abs(x).max(1); m=a>0.005
    return x*(r/np.sqrt((x[m]**2).mean()))
mus=trim(load(A+'netflix-documentary.wav'))[:N]; print('music s',len(mus)/SR)
mus=norm(mus,0.16*10**(-12/20)*1.15)
M=np.zeros((N,2)); M[:len(mus)]=mus
M[:int(.4*SR)]*=np.linspace(0,1,int(.4*SR))[:,None]; M[-int(1.6*SR):]*=np.linspace(1,0,int(1.6*SR))[:,None]
M*=(1-.55*voice)[:,None]
sos=signal.butter(2,[200,3500],'bandpass',fs=SR,output='sos')
band=signal.sosfiltfilt(sos,M,axis=0); M-=band*(0.4*voice)[:,None]
S=np.zeros((N,2))
def peak(x,p): return x*(p/np.abs(x).max())
def loop(name,start,end,g):
    x=trim(load(A+name)); need=int((end-start)*SR); y=np.tile(x,(need//len(x)+1,1))[:need]
    add(S,peak(y,g),start,1,.4,.6)
SX=E['sound']
for l in SX['loops']: loop(l['file'],T[l['from']],T[l['to']],l['gain'])
ris=peak(load(A+'riser.mp3'),.28)
for k in SX['riserBefore']: add(S,ris,T[k]-2.2)
thud=trim(load(A+'deep-thud.mp3'))[:int(1.6*SR)]; print('thud peak',np.abs(thud).max()); thud=peak(thud,1.0)
last=E['scenes'][-1]['id']
for k in T:
    if k!=last: add(S,thud,T[k],.30,.005,.5)
add(S,thud,T[last],.55,.005,.6)
journey=E.get('flow')!='classic'
if not journey:
    for k,o in SX['extraThuds']: add(S,thud,T[k]+o,.16,.005,.5)
clk=load(A+'clicking.mp3'); nz=np.argmax(np.abs(clk).max(1)>0.02); clk=peak(clk[nz:],1.0)
for k,o in SX['clicks']: add(S,clk[:int(1.1*SR)],T[k]+o,.2,.005,.15)
if journey:   # same timeline as journey() in three/index.html
    for c in E['scenes']:
        st=E['stories'].get(c['id'])
        if not st: continue
        D_=c['frames']/30; q=min(1,D_/9.8); t0=T[c['id']]
        add(S,clk[:int(.35*SR)],t0+1.75*q-.1,.18,.005,.08)                 # pin drops
        add(S,clk[:int(.35*SR)],t0+1.95*q,.14,.005,.08)                    # photo card opens
        add(S,thud,t0+3.05*q,.10,.005,.5)                                  # card fills the screen
        if st.get('particles'):
            tc=D_*.6 if st['overlay']['type']=='line' else 4.8*q
            add(S,thud,t0+tc,.18,.005,.5)                                  # particle scene opens
        add(S,thud,t0+D_-1.7*q,.10,.005,.5)                                # zoom back out
    BN=['manhattan','brooklyn','queens','bronx','staten']
    s6=next(c for c in E['scenes'] if c['id']=='s6')
    for i,n in enumerate(BN):                                              # one click per borough
        said=next((e for e in E['captions']['s6'] if e!='|' and re.sub('[^A-Za-z]','',e[1]).lower()==n),None)
        o=max(0,said[0]-s6['voStart']+.1) if said else .2+i*.55
        add(S,clk[:int(.3*SR)],T['s6']+o,.18,.005,.08)
for c in E['weather']['chips']: add(S,clk[:int(.35*SR)],T['s5']+c['at'],.22,.005,.08)
S*=(1-.45*voice)[:,None]
mix=V+M+S
assert np.isfinite(mix).all()
def lufs(x,path='out/tmp.wav'):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-',*(['-c:a','pcm_f32le']),path],input=x.astype(np.float32).tobytes(),check=True)
    e=subprocess.run(['ffmpeg','-i',path,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1])
def limit(x,ceil=10**(-2/20)):
    p=np.abs(x).max(1); g=np.minimum(1,ceil/np.maximum(p,1e-9))
    g=minimum_filter1d(g,int(.01*SR)); g=uniform_filter1d(g,int(.008*SR))
    return np.clip(x*g[:,None],-ceil,ceil)
gain=10**((-14-lufs(mix))/20)
for it in range(4):
    out=limit(mix*gain); l=lufs(out,'out/mix.wav'); print('LUFS',l)
    if abs(l+14)<.15: break
    gain*=10**((-14-l)/20)
