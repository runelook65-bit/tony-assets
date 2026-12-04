"""Bake the static place models into three/props.bin, same layout as vehicles.bin (GLB files are not kept in the repo).
usage: python3 scripts/props.py storefront.glb metro_entrance.glb turnstiles.glb"""
import json, struct, sys
import numpy as np
from vehicles import bake

SETS = (('storefront', 12000), ('metro_entrance', 9000), ('turnstiles', 7000))

if __name__ == '__main__':
    assert len(sys.argv) == 4, __doc__
    models, blobs, off = {}, [], 0
    for k, ((name, total), path) in enumerate(zip(SETS, sys.argv[1:])):
        pos, col, size = bake(path, total, 71 + k, keep_ground=name == 'metro_entrance')   # its stairs go below street level
        models[name] = {'points': len(pos), 'offset': off}
        arr = np.round(np.concatenate([pos, col]) * 1000).astype('<i2')
        blobs.append(arr.tobytes())
        off += arr.size
        print(name, len(pos), 'size', size.round(2))
    head = json.dumps(models).encode()
    head += b' ' * (-len(head) % 4)
    open('three/props.bin', 'wb').write(struct.pack('<I', len(head)) + head + b''.join(blobs))
