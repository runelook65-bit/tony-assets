"""Bake the static vehicle models into three/vehicles.bin, keeping their colours (GLB files are not kept in the repo).
usage: python3 scripts/vehicles.py ambulance.glb car.glb ebike.glb fire_truck.glb police_car.glb taxi.glb
uint32 header length, JSON header, then per model int16 data: points x,y,z (metres * 1000) followed by r,g,b (* 1000)."""
import json, struct, sys
import numpy as np
from poses import read, acc, world

SETS = (('ambulance', 7000), ('car', 6000), ('ebike', 3500), ('fire_truck', 9000), ('police_car', 6500), ('taxi', 6500))

def bake(path, total, seed, keep_ground=False):
    j, d = read(path)
    w = world(j, d, 0)
    pos, col = [], []
    for ni, node in enumerate(j['nodes']):
        if 'mesh' not in node:
            continue
        for pr in j['meshes'][node['mesh']]['primitives']:
            p = acc(j, d, pr['attributes']['POSITION']).reshape(-1, 6, 3).mean(1)     # one particle = 6 vertices
            pos.append((np.c_[p, np.ones(len(p))] @ w[ni].T)[:, :3])
            base = j['materials'][pr['material']].get('pbrMetallicRoughness', {}).get('baseColorFactor', [1, 1, 1, 1])
            col.append(acc(j, d, pr['attributes']['COLOR_0'])[::6, :3] * base[:3])
    pos, col = np.concatenate(pos), np.concatenate(col)
    pick = np.random.RandomState(seed).permutation(len(pos))[:total]
    lo, hi = pos.min(0), pos.max(0)
    pos = pos - [(lo[0] + hi[0]) / 2, 0 if keep_ground else lo[1], (lo[2] + hi[2]) / 2]
    return pos[pick], np.clip(col[pick], 0, 1), hi - lo

if __name__ == '__main__':
    assert len(sys.argv) == 7, __doc__
    models, blobs, off = {}, [], 0
    for k, ((name, total), path) in enumerate(zip(SETS, sys.argv[1:])):
        pos, col, size = bake(path, total, 51 + k)
        models[name] = {'points': len(pos), 'offset': off}
        arr = np.round(np.concatenate([pos, col]) * 1000).astype('<i2')
        blobs.append(arr.tobytes())
        off += arr.size
        print(name, len(pos), 'size', size.round(2))
    head = json.dumps(models).encode()
    head += b' ' * (-len(head) % 4)
    open('three/vehicles.bin', 'wb').write(struct.pack('<I', len(head)) + head + b''.join(blobs))
