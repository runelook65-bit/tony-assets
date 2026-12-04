"""Build three/figures.bin from the particle mannequin GLB files (not kept in the repo).
usage: python3 scripts/figures.py female.glb male.glb
Output: 2 x 4000 points (female, male), int16 x,y,z; height 1.0 = 10000, feet at y=0, facing +z."""
import json, struct, sys
import numpy as np

N = 4000

def centres(path):
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    a = j['accessors'][j['meshes'][0]['primitives'][0]['attributes']['POSITION']]
    v = j['bufferViews'][a['bufferView']]
    assert v.get('byteStride', 12) == 12 and a['componentType'] == 5126
    off = 20 + n + 8 + v.get('byteOffset', 0) + a.get('byteOffset', 0)
    p = np.frombuffer(b, '<f4', count=a['count'] * 3, offset=off).reshape(-1, 6, 3).mean(1).astype(float)  # one particle = 6 vertices
    p[:, 1] -= p[:, 1].min()
    p /= p[:, 1].max()
    p[:, 0] -= np.median(p[:, 0])
    p[:, 2] -= np.median(p[:, 2])
    return p

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def lower_arms(p, deg=39.0):
    """The male model is in an A-pose; swing both arms down around the shoulders."""
    q = p.copy()
    for side in (-1, 1):
        x, y = side * p[:, 0], p[:, 1]
        px, py = 0.12, 0.76
        along = (x - px) * 0.759 + (y - py) * -0.651
        arm = (x > 0.095) & (y > 0.48) & ((x > 0.112) | (y > 0.70))
        a = np.radians(deg) * smooth(-0.03, 0.09, along) * arm
        dx, dy = x - px, y - py
        q[arm, 0] = side * (px + dx * np.cos(a) + dy * np.sin(a))[arm]
        q[arm, 1] = (py - dx * np.sin(a) + dy * np.cos(a))[arm]
    return q

if __name__ == '__main__':
    female, male = centres(sys.argv[1]), lower_arms(centres(sys.argv[2]))
    rs = np.random.RandomState(7)
    out = [np.round(p[rs.permutation(len(p))[:N]] * 10000).astype('<i2') for p in (female, male)]
    open('three/figures.bin', 'wb').write(np.concatenate(out).tobytes())
    print('three/figures.bin', 2 * N, 'points')
