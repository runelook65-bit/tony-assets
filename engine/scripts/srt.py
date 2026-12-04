import re
s=open('three/index.html').read()
block=s[s.index('const CAP={'):s.index('const GROUPS')]
SEG={'s1':(1.86,125),'s2':(9.43,362),'s3':(18.86,656),'s4':(28.27,949),'s5':(40.76,1336),'s6':(50.47,1636),'s7':(51.92,1714)}
cues=[(0.6,2.46,'What happened in New York today?')]
for k,(seg,f0) in SEG.items():
    b=re.search(rf"\n {k}:\[(.*?)\](?:,\n|\n\}};)",block,re.S).group(1)
    groups=[g for g in b.split("'|'")]
    G=[]
    for g in groups:
        it=re.findall(r"\[([\d.]+),'((?:[^'\\]|\\.)*)'",g)
        if it: G.append([(float(a)-seg+.1+f0/30,w) for a,w in it])
    for i,g in enumerate(G):
        st=g[0][0]; en=G[i+1][0][0]-.02 if i+1<len(G) else g[-1][0]+0.9
        cues.append((st,en,' '.join(w for _,w in g)))
def ts(t):
    ms=int(round(t*1000)); return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
open('out/TONY_NYC_Morning_2026-12-04.srt','w').write(''.join(f'{i+1}\n{ts(a)} --> {ts(min(b,61.63))}\n{w}\n\n' for i,(a,b,w) in enumerate(cues)))
print(len(cues))
