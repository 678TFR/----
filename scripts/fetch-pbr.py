"""Fetch only CC0 maps from the Poly Haven files API and verify the published checksums."""
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import hashlib, json, time, urllib.request

ROOT = Path(__file__).resolve().parents[1]
ASSETS = {'plaster': ('grey_plaster', '2k'), 'wood': ('fine_grained_wood', '2k'), 'tile': ('grey_roof_tiles', '2k'), 'stone': ('rock_04', '2k'), 'paving': ('mossy_rock', '2k'), 'soil': ('brown_mud', '1k'), 'brick': ('brick_moss_001', '1k')}
MAPS = {'basecolor':'Diffuse', 'normal':'nor_gl', 'roughness':'Rough', 'ao':'AO', 'height':'Displacement'}
DEST = ROOT/'assets/materials/pbr'
CACHE = ROOT/'references/materials'

def fetch(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent':'Longchuan-material-study/1.0 (CC0 asset cache)'})
            with urllib.request.urlopen(req, timeout=90) as response:
                return response.read()
        except Exception:
            if attempt == 2: raise
            time.sleep(2 ** attempt)

def asset(name, pair):
    identifier, res = pair
    folder = DEST/name
    folder.mkdir(parents=True, exist_ok=True)
    cache = CACHE/(identifier+'-api.json')
    if not cache.exists(): cache.write_bytes(fetch('https://api.polyhaven.com/files/'+identifier))
    doc = json.loads(cache.read_bytes())
    record = {'asset': identifier, 'resolution':res, 'license':'CC0-1.0', 'source':'https://polyhaven.com/a/'+identifier, 'maps':{}}
    def get(entry):
        key, original = entry
        if original not in doc:
            if key == 'height' and 'Bump' in doc: original = 'Bump'
            else: return key, None
        item = doc[original][res]['jpg']
        path = folder/(key+'.jpg')
        if not path.exists() or hashlib.md5(path.read_bytes()).hexdigest() != item['md5']:
            data = fetch(item['url'])
            if hashlib.md5(data).hexdigest() != item['md5']: raise ValueError('checksum: '+item['url'])
            path.write_bytes(data)
        print(name, key, path.stat().st_size, flush=True)
        return key, item
    with ThreadPoolExecutor(max_workers=3) as pool:
        record['maps'] = dict(pool.map(get, MAPS.items()))
    return name, record

if __name__ == '__main__':
    CACHE.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = [pool.submit(asset, k,v) for k,v in ASSETS.items()]
        records = {}
        for future in as_completed(futures):
            try:
                k, r = future.result(); records[k] = r
            except Exception as error: print('FAILED', error, flush=True)
        (CACHE/'pbr-sources.json').write_text(json.dumps(records, indent=2), encoding='utf8')
        if len(records) != len(ASSETS): raise SystemExit(1)
