"""Build V0.6 from the archived V0.5 master. Blender metres, +Y north."""
import bpy, json, random, gzip, struct
from pathlib import Path
from math import *
from mathutils import Vector as V
from mathutils.geometry import tessellate_polygon
root=Path(__file__).resolve().parent
geo=root.parent/'data/geospatial'
site=json.loads((geo/'local.json').read_text(encoding='utf8'))
ways=site['ways']
bpy.ops.wm.open_mainfile(filepath=str(root/'ancestral_hall/Longchuan.blend'))
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
trees=[]
for o in list(scene.objects):
    if o.get('space')=='ENV':
        if o.get('category')=='vegetation':trees.append(o)
        else:bpy.data.objects.remove(o,do_unlink=True)
col=bpy.data.collections.new('environment')
scene.collection.children.link(col)
random.seed(601)
R=random.uniform
verts=[];faces=[];colors=[]
wall=(.78,.756,.69);tile=(.102,.116,.127);rock=(.31,.315,.3);wood=(.15,.086,.052)
def shade(c,k):return tuple(v*k for v in c)
def add(points,c):
    a=len(verts);verts.extend(points);colors.extend([(*c,1)]*len(points));return a
def face(points,c):
    a=add(points,c);faces.append(tuple(range(a,len(verts))))
def solid(lo,hi,c):
    n=len(lo);a=add(lo+hi,c)
    faces.extend([tuple(reversed(range(a,a+n))),tuple(range(a+n,a+2*n))])
    for i in range(n):
        j=(i+1)%n;faces.append((a+i,a+j,a+j+n,a+i+n))
def box(x,y,z,w,d,h,c):
    def row(t):return [(x+i*w/2,y+j*d/2,t) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    solid(row(z-h/2),row(z+h/2),c)
def rod(a,b,r,c,n=6,end=None):
    u,v=V(a),V(b);t=(v-u).normalized();p=t.orthogonal().normalized();q=t.cross(p)
    def row(m,s):return [tuple(m+s*(p*cos(i*tau/n)+q*sin(i*tau/n))) for i in range(n)]
    solid(row(u,r),row(v,end or r),c)
def flush(name,origin=(0,0,0),limit=0,kind='fabric',rotation=0):
    if not verts:return
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    if name.startswith(('canopy','grove','forest','garden','shrubs')):
        m.polygons.foreach_set('use_smooth',[True]*len(faces))
    assert not m.validate(),name
    attr=m.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',[x for c in colors for x in c])
    key='Exterior_env_'+kind
    mat=bpy.data.materials.get(key)
    if not mat:
        mat=bpy.data.materials.new(key);mat.use_nodes=True
        nodes=mat.node_tree.nodes;shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
        color=nodes.new('ShaderNodeVertexColor');color.layer_name='Color'
        mat.node_tree.links.new(color.outputs[0],shader.inputs['Base Color'])
        shader.inputs['Roughness'].default_value=.29 if kind=='water' else .91
    m.materials.append(mat)
    o=bpy.data.objects.new('ENV.'+name,m);col.objects.link(o)
    o.location=origin;o.rotation_euler.z=rotation
    for k,v in dict(partId=o.name,space='ENV',layer='environment',category='environment',lod=limit).items():o[k]=v
    verts.clear();colors.clear();faces.clear()
    return o
def center(x):
    for (a,b),(u,v) in zip(site['stream'],site['stream'][1:]):
        if x<=u:return b+(x-a)*(v-b)/(u-a)
    return -38
def polygon(path,z,c):
    ring=[V((x,y,z)) for x,y in path]
    for tri in tessellate_polygon([ring]):face([tuple(ring[i]) for i in tri],c)
def inside(x,y,path):
    return sum((v>y)!=(b>y) and x<(a-u)*(y-v)/(b-v)+u for (u,v),(a,b) in zip(path,path[1:]))%2
# Skadi 1 arc second, big-endian signed samples. Flatten settlement, blend to the actual valley.
hgt=gzip.open(geo/'N30_N30E118.hgt.gz','rb').read()
lon,lat=site['locator']
def elev(x,y):
    i=round((lon-118+x/96400)*3600);j=round((31-lat-(y-site['offsetNorth'])/110850)*3600)
    return struct.unpack_from('>h',hgt,2*(j*3601+i))[0]
base=elev(0,0)
print('DEM datum',base)
def hill(x,y):
    t=min(1,max(0,(hypot(x,y)-300)/175))
    return -1.65+max(0,elev(x,y)-base)*t
for j in range(-108,109):
    for i in range(-108,109):
        x=i*27;y=j*31;z=hill(x,y)
        c=shade((.169,.239,.153),R(.83,1.11)*(1+max(0,z)*.00065))
        a=add([(x,y,z)],c)
        if i>-108 and j>-108:faces.append((a-218,a-217,a,a-1))
flush('DEM',kind='terrain').data.polygons.foreach_set('use_smooth',[True]*(216**2))
# Cut the stream out of a pair of built-up terraces. River polygon follows the OSM shoreline.
stream=site['stream'][:-1]
polygon([(x,y+4) for x,y in stream]+[(75,4),(150,60),(120,240),(-320,260)],-.085,(.365,.365,.317))
polygon([(x,y-4) for x,y in stream]+[(8,-56),(-68,-130),(-212,-192),(-320,-190)],-.085,(.342,.344,.301))
# Fields, back lanes and orchard margins distinguish the cultivated bank from stone paving.
for k in ('788774983','788774984'):
    polygon(ways[k][:-1],-.069,(.238,.298,.137))
flush('terraces')
river=ways['788774994']
polygon(river[:-1],-1.08,(.123,.218,.196))
polygon(ways['788735830'][:-1],-.035,(.135,.224,.19))
for (x,y),(u,v) in zip(site['stream'],site['stream'][1:]):
    face([(x,y-4.4,-1.04),(u,v-4.4,-1.04),(u,v+4.4,-1.04),(x,y+4.4,-1.04)],(.098,.174,.148))
flush('water',kind='water')
def pathstrip(path,width,z,c):
    for (x,y),(u,v) in zip(path,path[1:]):
        t=atan2(v-y,u-x);a=width*sin(t)/2;b=width*cos(t)/2
        face([(x+a,y-b,z),(u+a,v-b,z),(u-a,v+b,z),(x-a,y+b,z)],c)
roads=['788792712','788792709','788792710','788774988','788774987','587620215','788786718','788786715','788786716']
for k in roads:pathstrip(ways[k],2.3 if k.startswith('78879') else 3.6,-.025,(.45,.428,.38))
pathstrip(ways['788735808'][-6:],2.45,-.032,rock)
pathstrip(ways['788774989'][:14],2.3,-.028,rock)
flush('lanes')
# Broken arrises and slightly unequal top surfaces, each flag physically separate.
def flag(x,y,w,d,z,c,warp=True):
    e=R(.009,.024);ch=R(.012,.047)
    pts=[(-w/2+ch,-d/2),(w/2-ch,-d/2),(w/2,-d/2+ch),(w/2,d/2-ch),(w/2-ch,d/2),(-w/2+ch,d/2),(-w/2,d/2-ch),(-w/2,-d/2+ch)]
    def row(q,h):return [(x+a*(1-2*q/w),y+b*(1-2*q/d)+(center(x+a)-center(x) if warp else 0),h) for a,b in pts]
    solid(row(0,z-.085),row(e,z),shade(c,R(.79,1.17)))
for side in (-1,1):
    for left,right in [(-295,-60),(-60,0),(0,38)]:
        near=left>=-60
        x=left
        while x<right:
            u=min(right,x+(R(.51,1.03) if near else 2))
            y=center(x)+side*4;v=center(u)+side*4
            def strip(l,r,z,c):
                face([(x,y+l,z),(u,v+l,z),(u,v+r,z),(x,y+r,z)],c)
            strip(min(0,side*4.2),max(0,side*4.2),-.048,shade(rock,.74 if near else 1.22))
            face([(x,y,-1.45),(u,v,-1.45),(u,v,0),(x,y,0)],shade(rock,.65))
            if near:
                for j in range(6):
                    z=-.111-j*.193
                    # Stagger the bed joints without changing the upper paving footprint.
                    offset=side*R(.043,.116);depth=R(.28,.39);height=R(.168,.193)
                    tone=shade(rock,R(.4,1.03))
                    rng=random.Random((x+123)*47+j)
                    leftShift=.185*(j%2) if x>left else 0
                    rightShift=.185*(j%2) if u<right and u-x>.25 else 0
                    start=x+leftShift;end=u+rightShift
                    if end-start<.08:continue
                    def course(q):
                        return [(a,center(a)+side*4+offset+b,z+q+rng.uniform(-.019,.019)) for a,b in
                            [(start+.009,-depth/2),(end-.009,-depth/2),(end-.009,depth/2),(start+.009,depth/2)]]
                    solid(course(-height/2),course(height/2),tone)
                flag((x+u)/2,(y+v)/2+side*.19,u-x-.012,.52,R(.012,.019),rock)
            x=u
        if near:
            for j in range(7):
                x=left
                while x<right:
                    u=min(right,x+R(.78,1.61));m=(x+u)/2
                    if u-x>.13:flag(m,center(m)+side*(4.733+j*.553),u-x-.012,.54,R(.001,.009),(.407,.417,.399))
                    x=u
        flush('bank.%s.%s'%(side,left),kind='slate')
# Gate forecourt, side lanes and opposite public space.
for n,(l,r,b,t) in enumerate([(-42,36,-6.98,.02),(-17,14,-25,-20.56),(-13,-11,0,27),(11,13,0,27),(-13,13,55,58)]):
    box((l+r)/2,(b+t)/2,-.09,r-l,t-b,.091,shade(rock,.77))
    rows=ceil((t-b)/.59);d=(t-b)/rows
    for j in range(rows):
        x=l
        while x<r:
            u=min(r,x+R(.86,1.51))
            if u-x>.12:flag((x+u)/2,b+(j+.5)*d,u-x-.013,d-.011,R(-.022,-.014),(.391,.381,.355),False)
            x=u
    flush('court.'+str(n),kind='slate')
# S02/S04 single open arch, segmented voussoirs, stair flights and stone parapets.
def arch(x,index):
    rise=site['archRise'];run=site['archRun']
    def deck(v):return rise*min(1,max(0,(run-abs(v))/3.8))
    for j in range(32):
        a=-4+j*.25;b=a+.245
        def row(v):
            h=1.01-1.93*(v/4)**2
            return [(-1,v,h),(-1,v,deck(v)-.05),(1,v,deck(v)-.05),(1,v,h)]
        solid(row(a),row(b),shade(rock,R(.76,1.18)))
        for side in [-1,1]:
            def wedge(v):
                h=1.01-1.93*(v/4)**2
                return [(side+u,v,h+z) for u,z in [(-.1,0),(-.1,.255),(.1,.255),(.1,0)]]
            solid(wedge(a),wedge(b),shade(rock,R(.93,1.37)))
    for side in [-1,1]:
        box(0,side*3.94,-.472,2.2,.54,1.37,rock)
        for j in range(10):
            v=side*(run-(j+.5)*.38);h=rise*(j+1)/10
            box(0,v,h-.131,2.12,.376,.262,shade(rock,R(1,1.24)))
        for k in range(7):
            v=(k-3)*1.86
            box(.924*side,v,deck(v)+.33,.18,.185,.84,rock)
            box(.924*side,v,deck(v)+.77,.223,.22,.085,shade(rock,1.25))
            if k<6:
                for h,r in [(.32,.104),(.59,.064)]:
                    rod((side*.924,v,deck(v)+h),(side*.924,v+1.86,deck(v+1.86)+h),r,rock,8)
    for j in range(8):box(0,(j-3.5)*.55,rise-.082,2.12,.541,.164,shade(rock,R(1,1.19)))
    flush('arch.'+str(index),(x,center(x),0),kind='slate')
for i,b in enumerate(site['bridges']):
    x=b['x']
    if i in [0,3]:arch(x,i)
    else:
        for j in range(15):box(0,(j-7)*.61,.037,1.7,.60,.153,shade(rock,R(.8,1.2)))
        flush('crossing.'+str(i),(x,center(x),0))
x=site['plankX']
for j in range(36):box(0,(j-17.5)*.25,.084,1.14,.24,.09,shade(wood,R(.85,1.3)))
for a in [-.4,.4]:
    box(a,0,-.05,.13,9,.19,wood)
    for b in [-2,2]:rod((a,b,-1.38),(a,b,-.06),.07,wood)
flush('plank',(x,center(x),0))
for a in [-1,1]:
    box(a*17,-1.61,.404,9,3.32,.95,rock)
    for j in range(6):box(a*(21.68+.32*j),-2.37,.072*(6-j),.318,1.78,.144*(6-j),shade(rock,R(.9,1.24)))
    for j in range(9):box(a*(13+j),-3.26,.885,.99,.35,.079,shade(rock,1.25))
    for j in range(7):
        x=a*(23.75+j*.315)
        box(x,center(x)+3.51,-.145*j-.102,.31,.94,.201,rock)
    box(25.1*a,center(25.1*a)+3.39,-.935,2.35,1.12,.156,rock)
    box(a*10,-21.3,.49,2.6,.43,.11,rock)
    for j in [-1,1]:box(a*10+j*.95,-21.3,.22,.22,.38,.48,rock)
flush('steps',kind='slate')
# Residential envelopes. Keep detail as a camera-distance layer on each near shell.
lots=[]
def house(x,y,w,d,rot=0,base=0):
    start=len(verts)
    i=len(lots);lots.append([x,y,w,d,rot,base])
    far=hypot(x,y-13)>88
    h=R(4.6,6.83) if random.random()>.16 else R(3.26,4.33)
    rise=d*R(.147,.211);a=w/2;b=d/2;pitch=rise/b
    plaster=shade(wall,R(.85,1.07));roof=shade(tile,R(.77,1.26))
    loc=(x,y,base)
    box(0,0,h/2-.068,w,d,h+.136,plaster)
    box(0,0,.282,w+.085,d+.085,.72,shade(rock,R(.74,1.09)))
    for s in [-1,1]:
        # Pitched slabs overhang the long elevations.
        def row(t):
            z=h+rise-abs(t)*pitch
            return [(-a-.08,t,z-.137),(-a-.08,t,z),(a+.08,t,z),(a+.08,t,z-.137)]
        solid(row(min(0,s*(b+.46))),row(max(0,s*(b+.46))),roof)
        box(0,s*(b+.36),h-.265,w+.12,.117,.143,wood)
    rod((-a-.23,0,h+rise+.058),(a+.23,0,h+rise+.058),.129,roof,8)
    count=random.choice([3,5,5,7]) if not far else 3
    step=(d+.38)/count
    for s in [-1,1]:
        for j in range(count):
            v=(j-(count-1)/2)*step
            top=h+rise+.33-pitch*max(0,abs(v)-step*.5)
            box(a*s,v,(h+top)/2-.15,.24,step,top-h+.31,plaster)
            box(a*s,v,top,.44,step+.095,.16,roof)
            if not far:
                box(a*s,v,top-.159,.336,step+.063,.108,shade(rock,.74))
                rod((a*s,v-step*.5-.08,top+.093),(a*s,v+step*.5+.08,top+.093),.079,roof,6)
    if far:
        for k,(X,Y,Z) in enumerate(verts[start:],start):verts[k]=(x+X*cos(rot)-Y*sin(rot),y+X*sin(rot)+Y*cos(rot),Z+base)
        return
    for s in [-1,1]:
        for v in [-d*.24,d*.24]:
            box(s*(a+.144),v,h-.97,.044,.39,.69,wood)
            box(s*(a+.18),v,h-.57,.19,.66,.088,tile)
        bays=max(3,round(w/2.23))
        for j in range(bays):
            u=w*((j+.5)/bays-.5)
            for level in range(2 if h>4.96 else 1):
                door=j==bays//2 and not level
                if not door and not level and i%3==0:continue
                z=1.18 if door else (h-1.36 if level else 1.68)
                W,H=(1.42,2.36) if door else (.94,1.16)
                box(u,s*(b+.037),z,W,.094,H,wood if door else (.046,.043,.035))
                box(u,s*(b+.137),z+H/2+.09,W+.38,.504,.091,roof)
                for k in [-1,1]:
                    box(u+k*W/2,s*(b+.067),z,.1,.146,H+.1,wood)
                    box(u,s*(b+.076),z+k*H/2,W+.17,.16,.089,wood)
    flush('home.%03d'%i,loc,rotation=rot)
    for s in [-1,1]:
        for j in range(bays):
            u=w*((j+.5)/bays-.5)
            for level in range(2 if h>4.96 else 1):
                door=j==bays//2 and not level
                if not door and not level and i%3==0:continue
                z=1.18 if door else (h-1.36 if level else 1.68)
                for k in range(-3,4):box(u+k*(.18 if door else .123),s*(b+.1),z,.028,.036,2.31 if door else 1.13,shade(wood,1.55))
                if not door:box(u,s*(b+.105),z,.95,.05,.055,wood)
        for j in range(ceil(w/.246)):
            u=(j+.5)*w/ceil(w/.246)-a
            rod((u,0,h+rise),(u,s*(b+.51),h-pitch*.51),.057,shade(roof,R(.88,1.51)),6)
        for j in range(1,ceil(b/.37)):
            v=j*.37
            box(0,s*v,h+rise-v*pitch,w,.055,.038,shade(roof,1.28))
    flush('joinery.%03d'%i,loc,63,rotation=rot)
for s in [-1,1]:
    house(s*17,4.62,8.64,9.21,0,.87)
    house(s*27,4.1,8.55,10.81)
    house(s*37,5.4,8.45,10.2)
for x,y,w,d in [(-20,18,8,11),(-31,20,9,12),(26,17,8,10),(37,20,8,13),(-20,49,9,10),(-31,50,8,11),(32,45,9,14),(-8,64,10,10),(4,64,10,10),(18,63,8,6)]:
    house(x,y,w,d)
# Screen wall and courtyard boundaries facing the stream.
for x,y,w,h in [(0,-24,13,3.15),(-12,-25,10.7,2.31),(11,-24.6,8.8,2.49),(-29,-4.38,11,2.34),(31,-3.75,12,2.05)]:
    box(x,y,h/2,w,.34,h,wall);box(x,y,.235,w+.04,.41,.47,rock)
    for s in [-1,1]:
        box(x,y+s*.21,h,w,.42,.145,tile)
        box(x+s*(w/2-.25),y,h/2,.45,.51,h+.18,wall)
    rod((x-w/2-.08,y,h+.15),(x+w/2+.08,y,h+.15),.102,tile)
flush('boundary')
def nearroad(x,y,r):
    for k in roads:
        for (a,b),(u,v) in zip(ways[k],ways[k][1:]):
            dx=u-a;dy=v-b;t=max(0,min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy+.001)))
            if hypot(x-a-t*dx,y-b-t*dy)<r:return True
    return False
def valid(x,y,w,d):
    if -17<x<24 and -32<y<60:return False
    if x<44 and abs(y-center(x))<d/2+9:return False
    if any(abs(x-u)<(w+a)/2+1.35 and abs(y-v)<(d+b)/2+1.45 for u,v,a,b,*_ in lots):return False
    for u in (x-w/2,x+w/2):
        for v in (y-d/2,y+d/2):
            if not inside(u,v,ways['788735822']) or inside(u,v,river) or inside(u,v,ways['788735830']):return False
    return not nearroad(x,y,max(w,d)/2+1.45)
for y in range(-122,196,13):
    for x in range(-251,143,11):
        u=x+R(-1,1)+3*sin(y/24);v=y+R(-1,1);w=R(6.7,9.4);d=R(8,11.1)
        if random.random()<.86 and valid(u,v,max(w,d),max(w,d)):
            if hypot(u,v-13)<=88:flush('district.%s.%s'%(x,y))
            house(u,v,w,d,R(-.093,.093) if random.random()<.86 else pi/2)
    flush('district.'+str(y))
print('residential shells',len(lots))
# Re-use V0.5 folded-leaf crowns. A second, light canopy fills the background.
anchors=[(-25,-8.9),(-14,-20.1),(13,-20.9),(-40,-23),(-34,27),(20,54),(-14,56),(37,-6.6)]
for o,(x,y) in zip(sorted(trees,key=lambda o:o.name),anchors):
    o.location=(x,y,0);o['lod']=106
    # Leaf plates are five vertices. Split the canopy tint from the branch wood.
    m=o.data
    leaf=m.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    color=[(.134,.087,.042,1)]*len(m.vertices)
    for poly in m.polygons:
        if len(poly.vertices)==3:
            for j in poly.vertices:color[j]=(.116,.224,.074,1)
    leaf.data.foreach_set('color',[v for c in color for v in c])
    m.materials[0]=bpy.data.materials['Exterior_env_fabric']
    for c in list(o.users_collection):c.objects.unlink(o)
    col.objects.link(o);o['category']='environment'
def crown(x,y,z,r,c):
    p=R(0,pi)
    def ring(h,m):return [(x+r*m*cos(p+j*tau/7)*R(.78,1.2),y+r*m*sin(p+j*tau/7)*R(.78,1.2),z+r*(h+R(-.14,.14))) for j in range(7)]
    solid(ring(-.53,.59),ring(.08,1),c)
    mid=verts[-7:]
    solid(mid,ring(.78,.34),shade(c,1.19))
for x,y in anchors[:4]:
    for i in range(17):
        crown(x+R(-1.25,1.25),y+R(-.37,.37),R(.21,.53),R(.27,.55),shade((.125,.185,.071),R(.78,1.35)))
flush('shrubs')
# Unequal leaf masses and pendulous sprays on the water-street side.
for idx,(x,y) in enumerate(anchors):
    for j in range(21):
        a=j*2.4;r=R(.5,1.61)
        u=x+r*cos(a);v=y+r*sin(a);z=R(3.36,4.94)-r*.36
        rod((x,y,1.71),(u,v,z),.056,wood,6,.019)
        crown(u,v,z,R(.55,1.01),shade((.089,.168,.052),R(.73,1.42)))
        if idx==0:
            for n in range(9):
                end=z-R(1.2,2.65)
                rod((u,v,z),(u+.28*cos(a),v+.28*sin(a),end),.019,(.15,.20,.059),4,.006)
                for k in range(11):
                    t=k/11
                    crown(u+t*.28*cos(a)+R(-.11,.11),v+t*.28*sin(a)+R(-.11,.11),z+t*(end-z),R(.052,.135),(.162,.246,.064))
    flush('canopy.'+str(idx))
# Woodland groups beyond the opposite bank and along the hillside.
# Small garden plots in the remaining residential gaps. Keep river paths and shrine clear.
state=random.getstate()
for i in range(1800):
    x=R(-163,99);y=R(-110,158)
    if -17<x<26 and -25<y<58:continue
    if y<0 and abs(y-center(x))<10:continue
    if not inside(x,y,ways['788735822']) or inside(x,y,river) or nearroad(x,y,3.9):continue
    if any(abs(u-x)<w/2+2.8 and abs(v-y)<d/2+2.8 for u,v,w,d,*_ in lots):continue
    if any(abs(u-x)<3.5 and abs(v-y)<3.5 for u,v in anchors):continue
    w=R(2.6,5.3);d=R(2.2,5.2)
    box(x,y,-.075,w,d,.059,shade((.204,.253,.132),R(.78,1.15)))
    if i%3:
        for j in range(6):
            crown(x+R(-1,1),y+R(-1,1),R(.31,.71),R(.37,.85),shade((.098,.191,.071),R(.67,1.31)))
    else:
        h=R(2.5,4.66)
        rod((x,y,-.2),(x+.1,y,h),.113,wood,6,.048)
        for j in range(6):
            a=j*2.4;u=x+cos(a);v=y+sin(a);t=h*R(.77,1.17)
            rod((x,y,h*.57),(u,v,t),.062,wood,5,.028)
            crown(u,v,t,R(.81,1.5),shade((.123,.191,.068),R(.77,1.28)))
    if len(verts)>14000:flush('garden.'+str(i))
flush('garden.end')
random.setstate(state)
for j in range(880):
    x=R(54,388);y=.81*x-R(118,216)
    if inside(x,y,river) or nearroad(x,y,3):continue
    z=hill(x,y);h=R(3,7)
    rod((x,y,z-.4),(x,y,z+h),.154,wood,5,.069)
    for k in range(4):crown(x+R(-1.4,1.4),y+R(-1.4,1.4),z+h+R(-1,1),R(1.24,2.7),shade((.084,.153,.074),R(.66,1.32)))
    if len(verts)>22000:flush('forest.'+str(j))
flush('forest.end')
for i in range(1650):
    x=R(-411,411);y=R(-376,388)
    if hypot(x,y)<42 or inside(x,y,river) or inside(x,y,ways['788735830']):continue
    if x<44 and abs(y-center(x))<9:continue
    if any(abs(u-x)<w/2+1.1 and abs(v-y)<d/2+1.1 for u,v,w,d,*_ in lots):continue
    if nearroad(x,y,2.4):continue
    h=R(2.2,5.9);z=hill(x,y)-.18
    rod((x,y,z),(x,y,z+h),.155,wood,5,.075)
    for j in range(4):
        a=R(0,tau);u=x+cos(a)*h*.21;v=y+sin(a)*h*.21
        t=z+h*R(.81,1.19)
        rod((x,y,z+h*.53),(u,v,t),.076,wood,4,.028)
        crown(u,v,t,h*R(.22,.38),shade((.103,.176,.071),R(.68,1.4)))
    if len(verts)>18000:flush('grove.'+str(i))
flush('grove.final')
# Sparse strips of low bank growth. The stone edge stays visible.
for x0,s in [(-23,1),(-8,-1),(8,-1),(26,-1),(-37,-1)]:
    for i in range(33):
        x=x0+R(-2.1,2.1)
        crown(x,center(x)+s*3.81,R(-.57,-.09),R(.12,.28),shade((.088,.146,.05),R(.84,1.21)))
flush('shrubs.edge')
(geo/'envelopes.json').write_text(json.dumps(dict(assumedLotsEN=[list(map(lambda v:round(v,3),lot)) for lot in lots],trees=anchors)))
bpy.context.view_layer.update()
sc=bpy.data.scenes.new('environment');sc.collection.children.link(col);sc.unit_settings.system='METRIC';sc.render.engine='CYCLES'
bpy.data.libraries.write(str(root/'environment/environment.blend'),{sc},compress=True)
bpy.data.scenes.remove(sc)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'ancestral_hall/Longchuan-v0.6.blend'),compress=True)
for o in scene.objects:
    for mod in list(o.modifiers):o.modifiers.remove(mod)
    if o['category']=='stone_lions':
        mod=o.modifiers.new('Realtime','DECIMATE');mod.ratio=.79
bpy.ops.export_scene.gltf(filepath=str(root.parent/'assets/models/longchuan-detail-v0.6.glb'),export_format='GLB',export_apply=True,export_extras=True,export_yup=True,export_vertex_color='ACTIVE')


