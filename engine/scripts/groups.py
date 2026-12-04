"""Bake the animated group scenes (police line, protest crowd) into three/groups.bin (GLB files are not kept in the repo).
usage: python3 scripts/groups.py police_barricade.glb protest_crowd.glb
Same file layout as poses.bin: uint32 header length, JSON header, int16 data. Units: metres * 1000, ground y=0."""
import json, struct, sys
import numpy as np
from poses import read, acc, world

SETS = (('police_line', 14000), ('protest', 18000))
FRAMES = 16

def bake(path, total, seed):
    j, d = read(path)
    dur = float(acc(j, d, j['animations'][0]['samplers'][0]['input']).max())
    parts = [(ni, j['meshes'][n['mesh']]['primitives'], n) for ni, n in enumerate(j['nodes']) if 'mesh' in n]
    parts = [(ni, pr, n) for ni, prs, n in parts for pr in prs]
    count = [j['accessors'][pr['attributes']['POSITION']]['count'] // 6 for _, pr, _ in parts]      # one particle = 6 vertices
    rs = np.random.RandomState(seed)
    picks = [rs.permutation(c)[:round(total * c / sum(count))] for c in count]
    data = []
    for (ni, pr, node), pick in zip(parts, picks):
        at = pr['attributes']
        pos = np.c_[acc(j, d, at['POSITION']).reshape(-1, 6, 3).mean(1)[pick], np.ones(len(pick))]
        skin = None
        if 'skin' in node:
            sk = j['skins'][node['skin']]
            wt = acc(j, d, at['WEIGHTS_0'])[::6][pick]
            skin = (acc(j, d, at['JOINTS_0'])[::6][pick].astype(int), wt / wt.sum(1, keepdims=True),
                    sk['joints'], acc(j, d, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1))
        data.append((ni, pos, skin))
    out = []
    for f in range(FRAMES):
        w = world(j, d, dur * f / FRAMES)
        pts = []
        for ni, pos, skin in data:
            if skin:
                joints, wt, ids, ibm = skin
                ms = np.stack([w[n] @ ibm[k] for k, n in enumerate(ids)])
                p = np.einsum('nab,nb->na', (ms[joints] * wt[:, :, None, None]).sum(1), pos)
            else:
                p = pos @ w[ni].T
            pts.append(p[:, :3])
        out.append(np.concatenate(pts))
    out = np.stack(out)
    out[..., 1] -= out[..., 1].min()
    for a in (0, 2):
        out[..., a] -= (out[0, :, a].min() + out[0, :, a].max()) / 2
    return out, dur

if __name__ == '__main__':
    assert len(sys.argv) == 3, __doc__
    clips, blobs, off = {}, [], 0
    for k, ((name, total), path) in enumerate(zip(SETS, sys.argv[1:])):
        pts, dur = bake(path, total, 31 + k)
        clips[name] = {'frames': len(pts), 'points': pts.shape[1], 'offset': off, 'dur': round(dur, 3)}
        arr = np.round(pts * 1000).astype('<i2')
        blobs.append(arr.tobytes())
        off += arr.size
        print(name, clips[name], 'size m', np.ptp(pts[0], 0).round(2), 'move', round(float(np.abs(pts - pts[0]).max()), 2))
    head = json.dumps(clips).encode()
    head += b' ' * (-len(head) % 4)
    open('three/groups.bin', 'wb').write(struct.pack('<I', len(head)) + head + b''.join(blobs))
