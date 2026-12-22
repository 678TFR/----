"""Build portable RGB map sets; keep original CC0 maps independent and unmodified."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
PBR = ROOT / 'assets/materials/pbr'
NAMES = ('plaster','wood','tile','stone','paving','soil','brick')

def linear(x):
    return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)

def tile_surface(folder):
    # The roof model already has curved tiles and laps. Quilt only the interior
    # ceramic faces of the CC0 scan, with identical patch positions for every map.
    # This preserves measured microtexture without printing a second tile grid.
    centers=[(32,105),(93,105),(156,105),(220,106),(282,106),(368,112),
             (475,114),(565,99),(623,104),(705,106),(846,107),(930,109),
             (33,327),(152,325),(245,330),(322,327),(440,330),(526,324),
             (627,324),(742,325),(821,322),(918,322),(984,322),
             (31,521),(100,522),(157,518),(249,522),(322,522),(410,521),
             (510,523),(596,529),(704,522),(804,522),(914,522),(978,522),
             (32,825),(100,825),(167,825),(226,823),(309,821),(416,823),
             (524,824),(601,823),(711,822),(822,822),(923,822),(983,825)]
    out_size=2048;stride=64;patch=88;overlap=patch-stride
    ramp=np.sin(np.linspace(0,np.pi/2,overlap))**2
    window=np.ones(patch,np.float32);window[:overlap]=ramp;window[-overlap:]=ramp[::-1]
    window=(window[:,None]*window[None,:])[:,:,None]
    rng=np.random.default_rng(724);selection=rng.integers(0,len(centers),size=(out_size//stride,out_size//stride))
    result={}
    for key in ('basecolor','normal','ao','roughness','height'):
        rgb=key in ('basecolor','normal')
        mode='RGB' if rgb else 'L'
        original=np.asarray(Image.open(folder/(key+'.jpg')).convert(mode),np.float32)
        if not rgb:original=original[...,None]
        accum=np.zeros((out_size,out_size,original.shape[2]),np.float32);weights=np.zeros((out_size,out_size,1),np.float32)
        for iy in range(selection.shape[0]):
            for ix in range(selection.shape[1]):
                x,y=centers[selection[iy,ix]];x*=2;y*=2
                sample=original[y-patch//2:y+patch//2,x-patch//2:x+patch//2].copy()
                if key=='height':sample+=128-sample.mean()
                if key=='normal':
                    sample[:,:,:2]-=sample[:,:,:2].mean(axis=(0,1))-128
                yy=(np.arange(patch)+iy*stride)%out_size;xx=(np.arange(patch)+ix*stride)%out_size
                accum[np.ix_(yy,xx)]+=sample*window;weights[np.ix_(yy,xx)]+=window
        pixels=np.uint8(np.clip(accum/np.maximum(weights,1e-5),0,255))
        if not rgb:pixels=pixels[:,:,0]
        target=folder/('detail-'+key+'.png');Image.fromarray(pixels,mode).save(target)
        result[key]=target.name
    return result

def prepare(name):
    folder = PBR / name
    source_files=tile_surface(folder) if name=='tile' else {key:key+'.jpg' for key in ('basecolor','normal','ao','roughness','height')}
    base = Image.open(folder/source_files['basecolor']).convert('RGB')
    normal = Image.open(folder/source_files['normal']).convert('RGB')
    size = base.size
    height = folder/source_files['height']
    if not height.exists():
        # Fine Grained Wood has no published displacement. Derive a subtle, non-metric
        # pore-height estimate from the supplied color, then keep it as its own map.
        grain = base.convert('L')
        detail = np.asarray(grain,dtype=np.float32)-np.asarray(grain.filter(ImageFilter.GaussianBlur(8)),dtype=np.float32)
        Image.fromarray(np.uint8(np.clip(128+detail*2.5,0,255))).save(folder/'height-derived.png')
        height = folder/'height-derived.png'
    maps = [Image.open(folder/source_files['ao']).convert('L'), Image.open(folder/source_files['roughness']).convert('L'), Image.open(height).convert('L')]
    stats = linear(np.asarray(base.resize((128,128)),np.float32)/255).mean(axis=(0,1)).tolist()
    result = {'mean':stats,'size':list(size),**source_files,'height':height.name}
    for quality,dim in [('near',2048),('far',512)]:
        target = (min(dim,size[0]),min(dim,size[1]))
        out = folder/quality
        out.mkdir(exist_ok=True)
        def scaled(image): return image.resize(target,Image.Resampling.LANCZOS)
        scaled(base).save(out/'color.jpg',quality=93,subsampling=0)
        scaled(normal).save(out/'normal.jpg',quality=95,subsampling=0)
        Image.merge('RGB',tuple(scaled(m) for m in maps)).save(out/'surface.png',optimize=True)
    return result

if __name__ == '__main__':
    catalog = {name:prepare(name) for name in NAMES}
    (ROOT/'data/architecture/pbr-textures.json').write_text(json.dumps(catalog,indent=2),encoding='utf8')
    print(json.dumps(catalog,indent=2))

