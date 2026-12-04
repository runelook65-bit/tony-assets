"""prep.py'den sonra bir kez çalıştır (proje kökünden): NYS karolarında veri olmayan beyaz alanları (New Jersey) yumuşak koyuya boyar."""
from PIL import Image,ImageFilter
import numpy as np,glob
DARK=(11,13,18)
for f in glob.glob('assets/aer/*.jpg'):
    im=Image.open(f).convert('RGB'); m=np.asarray(im).min(2)>=249
    if m.mean()<=0.01: continue
    hard=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(11))
    soft=hard.resize((540,960)).filter(ImageFilter.MaxFilter(31)).filter(ImageFilter.GaussianBlur(14)).resize(im.size)
    mask=Image.fromarray(np.maximum(np.asarray(hard),np.asarray(soft)))
    Image.composite(Image.new('RGB',im.size,DARK),im,mask).save(f,quality=93); print(f)
