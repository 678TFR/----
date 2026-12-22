"""Extract local EN metres. Run from project root with standard Python."""
import xml.etree.ElementTree as ET
import json
from pathlib import Path
base=Path('data/geospatial')
r=ET.parse(base/'site.osm')
lon,lat=json.loads((base/'site.geojson').read_text())['features'][0]['geometry']['coordinates']
# Locator is inside the site. Align the creek at the gate to the V0.5 centreline.
pts={n.get('id'):[round((float(n.get('lon'))-lon)*96400,2),round((float(n.get('lat'))-lat)*110850+8.72,2)] for n in r.findall('node')}
ways={w.get('id'):[pts[n.get('ref')] for n in w.findall('nd')] for w in r.findall('way')}
ids='587620221 788735822 788774994 788735830 788735808 788774989 788792708 788792713 788792702 788792704 788792703 788792712 788792709 788792710 788774988 788774987 587620215 788786715 788786716 788786718 788774983 788774984'.split()
stream=[p for p in ways[ids[0]] if p[0]>=-320]
data=dict(locator=[lon,lat],offsetNorth=8.72,credit='© OpenStreetMap contributors · ODbL 1.0',ways={k:ways[k] for k in ids},stream=stream,
          bridges=[dict(way=k,x=round(sum(p[0] for p in ways[k])/2,2)) for k in ids[6:11]],
          halfWidth=4,archRun=6,archRise=1.42,plankX=-18)
(base/'local.json').write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
print(stream,data['bridges'])
