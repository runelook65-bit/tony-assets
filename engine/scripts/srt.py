import json
E=json.load(open('episode.json',encoding='utf-8'))
f=E['intro']['frames']; SEG={}
for c in E['scenes']: SEG[c['id']]=(c['voStart'],f); f+=c['frames']
END=int(f/30*100)/100
cues=[(E['voice']['introAt'],E['voice']['introAt']+1.86,E['intro']['question'])]
for k,(seg,f0) in SEG.items():
    G=[[]]
    for e in E['captions'][k]:
        if e=='|': G.append([])
        else: G[-1].append((float(e[0])-seg+.1+f0/30,e[1]))
    G=[g for g in G if g]
    for i,g in enumerate(G):
        st=g[0][0]; en=G[i+1][0][0]-.02 if i+1<len(G) else g[-1][0]+0.9
        cues.append((st,en,' '.join(w for _,w in g)))
def ts(t):
    ms=int(round(t*1000)); return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
open(f"out/TONY_NYC_Morning_{E['date']}.srt",'w',encoding='utf-8').write(''.join(f'{i+1}\n{ts(a)} --> {ts(min(b,END))}\n{w}\n\n' for i,(a,b,w) in enumerate(cues)))
print(len(cues))
