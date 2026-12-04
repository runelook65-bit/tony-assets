cd ~/tony/out; o=$1; shift; python3 - "$o" "$@" <<'PY'
import sys
from PIL import Image,ImageDraw
o=sys.argv[1];fs=sys.argv[2:];n=len(fs);cols=min(n,4);rows=(n+cols-1)//cols
S=Image.new('RGB',(540*cols,960*rows))
for i,f in enumerate(fs):
    im=Image.open(f'f{f}.jpg').resize((540,960),Image.LANCZOS);ImageDraw.Draw(im).text((500,5),f,fill=(0,255,0));S.paste(im,(540*(i%cols),960*(i//cols)))
S.save(o,quality=90)
PY
