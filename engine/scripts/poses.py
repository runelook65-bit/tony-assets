"""Bake the posed / animated particle models into three/poses.bin (the GLB files are not kept in the repo).
usage: python3 scripts/poses.py m_standing m_walking m_running m_sitting m_cycling f_standing f_walking f_running f_sitting f_cycling  (.glb paths)
Clips are stored as stand/walk/run/sit/bike (male) and f_stand/... (female).
File: uint32 header length, JSON header (padded), int16 x,y,z data. Units: metres * 1000, facing +z, feet at y=0."""
import json, struct, sys
import numpy as np

BODY, BIKE = 2600, 1300                             # points per figure, points for the bicycle
SCALES = (1.8 / 4.49, 1.72 / 1.82)                  # model units -> metres: male, female
FRAMES = {'stand': 12, 'walk': 20, 'run': 20, 'sit': 1, 'bike': 20}

def read(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    return json.loads(b[20:20 + n]), b[28 + n:]

def acc(j, d, i):
    a = j['accessors'][i]
    v = j['bufferViews'][a['bufferView']]
    t = np.dtype({5126: '<f4', 5121: 'u1', 5123: '<u2', 5125: '<u4'}[a['componentType']])
    k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    size = t.itemsize * k
    st = v.get('byteStride', size)
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    raw = np.frombuffer(d, 'u1', st * (a['count'] - 1) + size, off)
    rows = raw[(np.arange(a['count'])[:, None] * st + np.arange(size))]
    r = np.frombuffer(rows.tobytes(), t).reshape(a['count'], k).astype(float)
    return r / np.iinfo(t).max if a.get('normalized') else r

def trs(t, q, s):
    x, y, z, w = q / np.linalg.norm(q)
    m = np.eye(4)
    m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                          [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                          [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * s
    m[:3, 3] = t
    return m

def world(j, d, time):
    nodes = j.get('nodes', [])
    pose = [{k: np.array(n.get(k, v), float) for k, v in (('translation', [0, 0, 0]), ('rotation', [0, 0, 0, 1]), ('scale', [1, 1, 1]))} for n in nodes]
    for a in j.get('animations', [])[:1]:
        for c in a['channels']:
            s = a['samplers'][c['sampler']]
            keys, val = acc(j, d, s['input'])[:, 0], acc(j, d, s['output'])
            i = int(np.clip(np.searchsorted(keys, time, 'right') - 1, 0, len(keys) - 2))
            u = np.clip((time - keys[i]) / (keys[i + 1] - keys[i]), 0, 1)
            p, q = val[i], val[i + 1]
            if c['target']['path'] == 'rotation' and p @ q < 0:
                q = -q
            pose[c['target']['node']][c['target']['path']] = p + (q - p) * u
    parent = {k: i for i, n in enumerate(nodes) for k in n.get('children', [])}
    done = {}
    def mat(i):
        if i not in done:
            m = trs(pose[i]['translation'], pose[i]['rotation'], pose[i]['scale'])
            done[i] = mat(parent[i]) @ m if i in parent else m
        return done[i]
    return [mat(i) for i in range(len(nodes))]

def bake(path, frames, seed, scale):
    j, d = read(path)
    anim = j.get('animations')
    dur = float(acc(j, d, anim[0]['samplers'][0]['input']).max()) if anim else 0.0
    parts = []
    for ni, node in enumerate(j['nodes']):
        if 'mesh' not in node:
            continue
        for pr in j['meshes'][node['mesh']]['primitives']:
            at = pr['attributes']
            pos = acc(j, d, at['POSITION']).reshape(-1, 6, 3).mean(1)          # one particle = 6 vertices
            skin = None
            if 'skin' in node:
                skin = (acc(j, d, at['JOINTS_0'])[::6].astype(int), acc(j, d, at['WEIGHTS_0'])[::6], j['skins'][node['skin']])
            parts.append((ni, pos, skin))
    rs = np.random.RandomState(seed)
    body, props = parts[0], parts[1:]
    picks = [rs.permutation(len(body[1]))[:BODY]]
    total = sum(len(p[1]) for p in props)
    picks += [rs.permutation(len(p[1]))[:round(BIKE * len(p[1]) / total)] for p in props]
    out = []
    for f in range(frames):
        w = world(j, d, dur * f / frames)
        pts = []
        for (ni, pos, skin), pick in zip(parts, picks):
            h = np.c_[pos[pick], np.ones(len(pick))]
            if skin:
                joints, weights, sk = skin
                ibm = acc(j, d, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
                ms = np.stack([w[n] @ ibm[k] for k, n in enumerate(sk['joints'])])
                wt = weights[pick] / weights[pick].sum(1, keepdims=True)
                m = (ms[joints[pick]] * wt[:, :, None, None]).sum(1)
                p = np.einsum('nab,nb->na', m, h)
            else:
                p = h @ w[ni].T
            pts.append(p[:, :3])
        out.append(np.concatenate(pts) * scale)
    out = np.stack(out)
    out[..., 1] -= out[..., 1].min()
    out[..., 0] -= np.median(out[..., 0])
    out[..., 2] -= np.median(out[..., 2])
    return out, dur

if __name__ == '__main__':
    clips, data, off = {}, [], 0
    names = [(sex, n) for sex in (0, 1) for n in ('stand', 'walk', 'run', 'sit', 'bike')]
    assert len(sys.argv) == 11, __doc__
    for k, ((sex, base), path) in enumerate(zip(names, sys.argv[1:])):
        name = ('f_' if sex else '') + base
        pts, dur = bake(path, FRAMES[base], 11 + k, SCALES[sex])
        clips[name] = {'frames': len(pts), 'points': pts.shape[1], 'offset': off, 'dur': round(dur, 3)}
        arr = np.round(pts * 1000).astype('<i2')
        data.append(arr.tobytes())
        off += arr.size
        print(name, clips[name], 'size m', np.ptp(pts[0], 0).round(2), 'move', round(float(np.abs(pts - pts[0]).max()), 2))
    head = json.dumps(clips).encode()
    head += b' ' * (-len(head) % 4)
    open('three/poses.bin', 'wb').write(struct.pack('<I', len(head)) + head + b''.join(data))
