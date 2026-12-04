import numpy as np,subprocess,re,os
from scipy import signal
from scipy.ndimage import minimum_filter1d,uniform_filter1d
SR=48000; D=1849/30; N=int(D*SR)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw,np.float32).reshape(-1,ch).astype(np.float64)
A=os.path.expanduser('~/tony_dl_audio/')
vo=load('vo/vo.mp3')
T={'s1':125/30,'s2':362/30,'s3':656/30,'s4':949/30,'s5':1336/30,'s6':1636/30,'s7':1714/30}
SEG=[(0,1.86,.6),(1.86,9.43,T['s1']+.1),(9.43,18.86,T['s2']+.1),(18.86,28.27,T['s3']+.1),(28.27,40.76,T['s4']+.1),(40.76,50.47,T['s5']+.1),(50.47,51.92,T['s6']+.1),(51.92,55.248,T['s7']+.1)]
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
loop('heartbeat.mp3',T['s1'],T['s2'],.22)
loop('clock-ticking.mp3',T['s3'],T['s4'],.09)
loop('slow-clock.mp3',T['s4'],T['s5'],.16)
ris=peak(load(A+'riser.mp3'),.28)
add(S,ris,T['s1']-2.2); add(S,ris,T['s7']-2.2)
thud=trim(load(A+'deep-thud.mp3'))[:int(1.6*SR)]; print('thud peak',np.abs(thud).max()); thud=peak(thud,1.0)
for k in ('s1','s2','s3','s4','s5','s6'): add(S,thud,T[k],.30,.005,.5)
add(S,thud,T['s7'],.55,.005,.6)
for at in (T['s2']+5.6,T['s4']+9.5): add(S,thud,at,.16,.005,.5)
clk=load(A+'clicking.mp3'); nz=np.argmax(np.abs(clk).max(1)>0.02); clk=peak(clk[nz:],1.0)
for at in (T['s1']+3.5,T['s3']+3.3): add(S,clk[:int(1.1*SR)],at,.2,.005,.15)
for at in (6.82,7.38,8.0): add(S,clk[:int(.35*SR)],T['s5']+at,.22,.005,.08)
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
