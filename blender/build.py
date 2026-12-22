"""Blender --background --python blender/build.py -- [category ...]. Metres, +Y north."""
import bpy, bmesh, json, sys, random
from math import *
from mathutils import Vector as V
from pathlib import Path
root=Path(__file__).resolve().parent
parts=json.loads((root.parent/'data/architecture/white-model-v0.2.json').read_text(encoding='utf-8-sig'))['parts']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0
cats='ancestral_hall stone_lions horse_head_walls roof_tiles wood_carvings stone_carvings interior vegetation surroundings'.split()
targets=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
cols={}
for c in cats:
    (root/c).mkdir(exist_ok=True)
    if targets and c not in targets:
        with bpy.data.libraries.load(str(root/c/(c+'.blend'))) as (src,dst): dst.collections=[c]
        col=dst.collections[0]
    else: col=bpy.data.collections.new(c)
    cols[c]=col
    scene.collection.children.link(col)
def xyz(a):return V((a[0],-a[2],a[1]))
def rings(rows,closed=True,cap=True):
    n=len(rows[0]); i=len(verts)
    for row in rows: verts.extend(row)
    if cap: faces.append(tuple(reversed(range(i,i+n))))
    for k in range(len(rows)-1):
        for j in range(n if closed else n-1):
            a=i+j;b=i+(j+1)%n
            faces.append((a,b,b+n,a+n))
        i+=n
    if cap: faces.append(tuple(range(i,i+n)))
def tube(path,r,n=8):
    path=list(map(V,path)); rows=[];u=None
    for i,p in enumerate(path):
        t=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        u=t.orthogonal().normalized() if u is None else (u-t*u.dot(t)).normalized()
        v=t.cross(u);a=r[i] if isinstance(r,list) else r
        rows.append([p+a*(u*cos(tau*j/n)+v*sin(tau*j/n)) for j in range(n)])
    rings(rows)
def arc(x,y,z,w,h,r,a=0,b=tau,N=24):
    tube([(x+w*cos(a+(b-a)*j/N),y,z+h*sin(a+(b-a)*j/N)) for j in range(N+1)],r,6)
def block(x,y,z,w,d,h,e=.012,jitter=0):
    e=min(e,w*.2,d*.2,h*.24)
    offsets=[random.uniform(-jitter,jitter) for _ in range(8)]
    def row(t,q):
        a=w/2-q;b=d/2-q;l=e*.7
        return [(x+i+offsets[k],y+j+offsets[7-k],z+t) for k,(i,j) in enumerate([(-a+l,-b),(a-l,-b),(a,-b+l),(a,b-l),(a-l,b),(-a+l,b),(-a,b-l),(-a,-b+l)])]
    rings([row(-h/2,e),row(-h/2+e,0),row(h/2-e,0),row(h/2,e)])
def profile(x,y,z,rz,n=24):
    rings([[(x+r*cos(tau*i/n),y+r*sin(tau*i/n),z+t) for i in range(n)] for r,t in rz])
def flush(name,smooth=False):
    if not verts:return
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,[],faces);m.update()
    if m.validate():print('repaired',name)
    if smooth:m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    o=bpy.data.objects.new(name,m);cols[cat].objects.link(o)
    o.location=origin;o.rotation_euler.z=angle
    o['partId']=p['id'];o['layer']=layer;o['space']=s;o['category']=cat
    if cat=='vegetation':o['wind']=0.;o['rain']=0.
    key=layer+'_'+mat; material=bpy.data.materials.get(key) or bpy.data.materials.new(key)
    tone=dict(roof=.34,ridge=.29,wood=.44,woodLight=.54,carving=.49,water=.42,plant=.47,plaster=.83,neighbor=.76,ground=.49).get(mat,.65)
    material.diffuse_color=(tone,tone,tone,1);material.roughness=.92
    m.materials.append(material)
    if s!='ENV' and (cat in ('roof_tiles','horse_head_walls','stone_lions') or s=='M01' or mat=='plaster' or (s!='M06' and cat in ('interior','wood_carvings','stone_carvings'))):
        finish(o)
    verts.clear();faces.clear()
    return o
def pave(w,d,L,B):
    ny=max(1,round(d/B));b=d/ny
    for j in range(ny):
        x=-w/2
        while x<w/2-.001:
            a=L*random.uniform(.84,1.16)
            if w/2-x<a+.45:a=w/2-x
            block(x+a/2,-d/2+b*(j+.5),h/2-.026+random.uniform(-.002,.002),a-.009,b-.009,.063,.005,.002)
            x+=a
exec(compile((root/'exterior.py').read_text(encoding='utf8'), 'exterior.py', 'exec'))
def roof():
    m=p['meta'];hip=m['hip'];fine=s!='ENV'
    if s=='M01':
        # Retain each base centre and ridge datum. Wings taper toward the central tower.
        def pt(u,t,b,off=0):
            span=w*.5*(1-hip*(1-t))
            if z<6:
                return (u*min(10.76,span),b*t*d*.5, h*(1-t)**1.39+.13*u**6+off)
            outside=max(0,u*copysign(1,x)) if x else abs(u)
            sweep=outside**4.4*t**3.2
            return (u*span*(.76 if x else .99),b*t*d*.5, h*(1-t)**1.39+1.78*sweep+.39*outside**5*(1-t)**3+off)
    else:
        def pt(u,t,b,off=0):
            return (w*.5*u*(1-hip*(1-t)),b*t*d*.5,h*(1-t)**1.45+u**4*(m['upturn']*t**3.5+m.get('ridgeUpturn',.2)*(1-t)**3)+off)
    n=round(w/(.238 if fine else .32));N=max(4,round(d/(.56 if fine else 1.9)))
    if s=='M01':
        N=round(d/.392)
        n=round(w/(.24 if x else .211))
    for b in (-1,1):
        if s=='M01' and z>6:wing(pt,b)
        for j in range(N):
            a=j/N;t=(j+1)/N
            # Clay pans and arched covers, flared skirt at each exposed course.
            rows=[]
            for f,H in [(a,.008),(t,.035),(t,.009)]:
                rows.append([pt(-1+2*i/n,f,b,H) for i in range(n+1)])
            rings(rows[::b],False,False)
        for i in range(n+1):
            u=2*i/n-1
            rows=[]
            for j in range(N):
                if s=='M01' and j:
                    # Undercut previous lip and tuck this tile back under its neighbour.
                    rows.append([pt(u+.114*cos(pi*k/6)/w,(j-.105)/N,b,.017+.057*sin(pi*k/6)) for k in range(7)])
                for t,r in ([(j/N,.061),((j+.96)/N,.076),((j+1)/N,.079)] if fine else [(j/N,.07),((j+1)/N,.071)]):
                    rows.append([pt(u+2*r*cos(pi*k/6)/w,t,b,.026+r*sin(pi*k/6)) for k in range(7)])
            rings(rows[::-b],False,False)
            if fine:
                A=V(pt(u,1,b,.027));tube([A,A+V((0,.045*b,0))],.081,12)
                if s=='M01':
                    A.y+=b*.046
                    arc(A.x,A.y,A.z,.066,.066,.009,N=14)
                    tube([A,A+V((0,b*.014,0))],.024,9)
                    for k in range(6):
                        K=V((cos(k*pi/3),0,sin(k*pi/3)))
                        tube([A+K*.018,A+K*.043,A+K*.06],[.005,.014,.004],5)
                if i<n:
                    A=V(pt(u+1/n,1,b,.015))
                    tube([A,A-V((0,0,.072)),A-V((0,0,.126))],[.066,.052,.009],5)
            if i%2==0:tube([pt(u,j/N,b,-.154) for j in range(N+1)],.056,6)
        for side in (-1,1):
            tube([pt(side,j/N,b,.105) for j in range(N+1)],.115,10)
        tube([pt(2*i/n-1,1,b,-.098) for i in range(n+1)],.084,8)
    # Closed roof deck and profiled ridge
    for j in range(-N,N+1):
        t=abs(j/N);b=1 if j>=0 else -1
        row=[pt(i/16,t,b,.002) for i in range(-16,17)]
        row+= [pt(i/16,t,b,-.14) for i in range(16,-17,-1)]
        if j==-N:deck=[]
        deck.append(row)
    rings(deck)
    for dz,r in [(.112,.16),(.262,.091)]:
        tube([pt(i/24,0,1,dz) for i in range(-24,25)],r,12)
    for side in (-1,1):
        A=V(pt(side,0,1,.19))
        tube([A+V((side*x,0,z)) for x,z in [(-.28,-.04),(-.06,0),(.08,.095),(.14,.27),(.11,.39),(.036,.45)]],[.105,.16,.14,.088,.066,.018],10)
    if s=='M01' and z<6:
        # Recess the low slope below the overlying wings instead of running a fourth eave across the facade.
        for i,(X,Y,Z) in enumerate(verts):
            f=min(1,max(0,(8.18-abs(X))/.52))
            verts[i]=(X,Y*(1-.31*f),Z)
    o=flush(p['id'],True)
    mod=o.modifiers.new('Clay thickness','SOLIDIFY');mod.thickness=.009;mod.show_viewport=False
    return pt

def tree():
    small=s=='M02';H=2.62 if small else 4.65
    for j in range(7):
        a=j*tau/7
        tube([(0,0,.31),(.15*cos(a),.15*sin(a),.055),(.41*cos(a),.41*sin(a),0)],[.069,.061,.005])
    def branch(P,D,r,level):
        tip=P+D
        bend=P+D*.49+V([random.uniform(-1,1)*D.length*.09 for _ in range(3)])
        tube([P,bend,tip],[r,r*.77,r*.52],8 if level>=2 else 5)
        if level:
            for j in range(3 if level<4 else 6):
                a=j*2.4+random.uniform(-.45,.45)
                U=V((cos(a),sin(a),random.uniform(-.24,1.1)))
                branch(bend.lerp(tip,1 if j==0 else random.uniform(.04,.96)),(.43*D+.53*D.length*U).normalized()*D.length*random.uniform(.59,.84),r*.56,level-1)
        else:
            for k in range(10 if small else 22):
                a=k*2.4;L=.089 if small else .173
                A=random.choice([(P,bend),(bend,tip)]);A=A[0].lerp(A[1],random.random());B=V((cos(a),sin(a),random.uniform(-.66,.93)))*L
                C=V((-sin(a),cos(a),.21))*L*.31
                i=len(verts);verts.extend([A,A+B*.5-C,A+B,A+B*.5+C,A+B*.51+V((0,0,.012))])
                faces.extend((i+j,i+(j+1)%4,i+4) for j in range(4))
    branch(V((0,0,-.02)),V((.061,-.046,H*.43)),.079 if small else .164,4)
    profile(0,0,0,[(.146,-.01),(.11,.12),(.074,.297)],14)
    flush(p['id'],True)
def lotus(variant):
    # Door in local XZ, viewed from -Y. Hand-positioned leaves and blossom centres from reference 7.
    block(0,0,.808,.786,.079,1.61)
    for X in [-.39,.39]:block(X,0,1.63,.081,.137,3.26)
    for Z in [.065,1.35,1.61,3.22]:block(0,0,Z,.79,.13,.092)
    for X in [-.316,.316]:block(X,-.044,.707,.018,.022,1.15)
    for Z in [.139,1.275]:block(0,-.044,Z,.638,.022,.019)
    for row in range(5):
        for col in [-1,1]:
            X=.176*col;Z=1.805+.305*row
            for sign in [-1,1]:
                tube([(X-.176,0,Z),(X,0,Z+sign*.152),(X+.176,0,Z)],.018,6)
                arc(X,0,Z+sign*.055,.055,.053,.011,0,2*pi,12)
                for hand in [-1,1]:
                    tube([(X+hand*u,0,Z+sign*v) for u,v in [(.053,.05),(.078,.07),(.1,.065),(.115,.043),(.106,.027),(.091,.032)]],.009,5)
            tube([(X-.176,0,Z),(X+.176,0,Z)],.01,6)
    block(0,0,2.414,.026,.041,1.55)
    for sign in [-1,1]:
        tube([(sign*x,-.06,z) for x,z in [(.02,1.46),(.12,1.46),(.12,1.52),(.28,1.52),(.28,1.43),(.215,1.43),(.215,1.47)]],.013,6)
    layouts=[[(.035,.525,.244,.126),(-.066,.84,.21,.09),(-.12,1.115)],[(.04,.65,.26,.136),(-.144,.935,.124,.136),(.128,.89)],[(-.028,.57,.254,.142),(.098,.91,.176,.092),(-.071,1.122)],[(.05,.63,.214,.174),(.054,1.035,.117,.165),(-.136,.865)]]
    layout=layouts[variant%4]
    def stem(x,z):
        tube([(-.187+.147*t+(x+.04)*t*t+.063*sin(t*pi)*cos(variant),-.049,.191+(z-.191)*t) for t in [j/15 for j in range(16)]],.011,6)
    for X,Z,W,H in layout[:2]:
        stem(X,Z)
        tube([(X,-.041,Z),(X,-.084,Z)],.022,10)
        def surface(t,a):
            f=t*(1+.064*sin(9*a+variant)+.043*sin(5*a))
            return V((X+W*f*cos(a),-.068-.036*sin(pi*t)-.006*cos(a*13)*t,Z+H*f*sin(a)+.048*f*cos(a+variant)))
        rows=[[surface(j/8,tau*k/52) for k in range(52)] for j in range(1,9)]
        rings(rows,True,False)
        for k in range(13):tube([surface(j/8,tau*k/13)-V((0,.005,0)) for j in range(9)],.0035,4)
    for X,Z,R in [(*layout[2],.102),(.21,.812,.049)]:
        stem(X,Z)
        for j in range(9):
            a=(j-4)*.367;P=V((X,-.083,Z-.03));D=V((sin(a),-.24,cos(a)))*R*(1+.21*cos(j*3))
            tube([P,P+.42*D,P+.729*D,P+D],[.004,.255*R,.178*R,.001],9)
    o=flush(p['id']+'.lotus.'+str(variant),True)
    mod=o.modifiers.new('Relief polish','SUBSURF');mod.levels=0;mod.render_levels=1
def bracket():
    for j in range(3):block(0,0,h*(j/3-.32),w*(.48+.23*j),d*(.52+.23*j),h*.35,.023)
    for sign in [-1,1]:
        for a in [-1,1]:
            tube([(sign*w*t,a*d*.32,h*(-.426+.79*t)) for t in [0,.21,.35,.55,.69]],[.055,.061,.049,.046,.023])
            arc(sign*w*.27,a*d*.38,0,w*.204,h*.219,.027)
            if s=='M03':
                for j in range(3):
                    t=j*.74-.74
                    X=sign*w*(.26+.245*cos(t));Z=h*.31*sin(t)
                    tube([(X+sign*.062*(1-i/24)*cos(i*.46),a*d*.456,Z+.059*(1-i/24)*sin(i*.46)) for i in range(25)],.013,6)
                arc(0,a*d*.483,.035,.107,.107,.019)
                for j in range(6):
                    t=pi*j/3
                    tube([(0,a*d*.476,.035),(.054*cos(t),a*d*.513,.035+.054*sin(t)),(.099*cos(t),a*d*.468,.035+.099*sin(t))],[.012,.027,.008],6)
def lion(side):
    # Continuous sectional sculpt. Different head cant, shoulders and foreleg stance.
    def loft(X,rows,n=36):
        rings([[(X+rx*cos(tau*i/n),Y+ry*sin(tau*i/n),Z) for i in range(n)] for Z,Y,rx,ry in rows])
    for z,w0,h0 in [(.052,.92,.104),(.132,.865,.076),(.235,.78,.15),(.342,.872,.078),(.424,.93,.095)]:
        block(0,0,z,w0,w0,h0,.021)
    for a in [-1,1]:
        for j in range(-2,3):
            arc(j*.151,a*.394,.212,.069,.078,.011,0,pi)
            arc(j*.151,a*.394,.236,.031,.026,.008)
            for dy in [-.037,.037]:
                tube([(a*.384,j*.145+dy,.18),(a*.403,j*.145+dy,.235),(a*.389,j*.145,.303)],[.015,.029,.012])
    loft(0,[(.447,.095,.274,.29),(.55,.084,.353,.322),(.74,.102,.314,.31),(.847,.08,.275,.26),(.99,.014,.314,.274),(1.125,-.04,.366,.292),(1.235,-.045,.31,.24),(1.35,-.035,.214,.21)])
    if side>0:brocade()
    else:cub()
    for a in [-1,1]:
        loft(.238*a,[(.472,.191,.11,.146),(.567,.154,.167,.195),(.685,.154,.156,.186),(.819,.118,.139,.138),(.88,.11,.061,.072)])
        k0=len(verts)
        t=.038 if a==side else 0
        loft(.24*a,[(.467,-.264,.127,.151),(.536,-.275,.145,.156),(.612,-.247,.091,.11),(.774,-.204+t,.086,.097),(.929,-.16,.11,.125),(1.066,-.101,.137,.154),(1.171,-.094,.092,.092)])
        for j in range(4):
            X=.24*a+(j-1.5)*.063
            loft(X,[(.47,-.394,.03,.04),(.517,-.392,.04,.067),(.559,-.371,.033,.044),(.579,-.344,.012,.021)],12)
        if a==-side:
            for idx in range(k0,len(verts)):
                X,Y,Z=verts[idx]
                q=max(0,min(1,(1.08-Z)/.51))
                verts[idx]=(X,Y-.034*q,Z+(.265 if side>0 else .213)*q)
        for j in range(4):
            tube([(a*(.33+.055*sin(i*pi/16)),.041+.033*j+.048*cos(i*pi/14),.554+i*.016) for i in range(15)],[.004+.014*sin(i*pi/14) for i in range(15)])
        tube([(a*.335,-.159,1.212),(a*.243,-.297,1.083),(0,-.314,1.029)],.019)
    tube([(0,.265,.518),(.168,.377,.61),(.211,.382,.817),(.144,.315,.926),(.031,.292,.894),(-.039,.292,.802),(.038,.32,.764)],[.064,.081,.066,.061,.048,.036,.012],14)
    profile(0,-.321,.905,[(.036,0),(.069,.023),(.052,.052),(.043,.111),(.02,.129)])
    for a in [-1,1]:
        for i in range(6):
            X=a*(.134+i*.029);Z=1.21-.013*i
            tube([(X,-.154,Z+.07),(X,-.267+.016*i,Z),(X+a*.024,-.271+.016*i,Z-.051),(X+a*.053,-.235+.016*i,Z-.08)],[.031,.036,.022,.004],10)
    k=len(verts)
    loft(0,[(1.138,-.204,.12,.122),(1.201,-.175,.224,.219),(1.313,-.084,.294,.28),(1.432,-.074,.337,.31),(1.57,-.058,.295,.266),(1.682,-.034,.221,.201),(1.737,-.02,.083,.076)])
    loft(0,[(1.147,-.342,.123,.074),(1.182,-.359,.201,.101),(1.223,-.347,.218,.12),(1.231,-.352,.194,.095)])
    loft(0,[(1.275,-.369,.224,.096),(1.319,-.354,.246,.144),(1.377,-.343,.192,.136),(1.419,-.31,.125,.105)])
    loft(0,[(1.334,-.45,.044,.032),(1.39,-.455,.122,.081),(1.435,-.412,.104,.074),(1.465,-.383,.059,.063)])
    for j in range(-3,4):tube([(j*.044,-.449+.004*j*j,1.297),(j*.044,-.447+.004*j*j,1.258)],[.024,.017])
    for a in [-1,1]:
        arc(a*.068,-.506,1.386,.036,.025,.012)
        arc(a*.142,-.354,1.474,.069,.052,.016)
        loft(a*.142,[(1.431,-.343,.033,.027),(1.466,-.346,.061,.062),(1.517,-.323,.043,.032)],20)
        tube([(a*.026,-.397,1.493),(a*.108,-.387,1.536),(a*.216,-.332,1.559),(a*.283,-.241,1.616)],[.033,.052,.045,.014],12)
        tube([(a*.167,-.431,1.305),(a*.169,-.432,1.233)],[.033,.006])
        tube([(a*.244,-.151,1.469),(a*.327,-.105,1.586),(a*.356,-.085,1.678)],[.073,.083,.011],16)
        tube([(a*.077,-.486,1.323),(a*.192,-.441,1.334),(a*.265,-.341,1.363),(a*.287,-.291,1.418)],[.016,.027,.022,.008])
    for a in [-1,1]:
        for j in range(3):
            tube([(a*x,y+.008*j,z+.024*j) for x,y,z in [(.009,-.399,1.519),(.079,-.388,1.553),(.172,-.355,1.571),(.249,-.286,1.612)]],[.013,.016,.014,.004])
        arc(a*.137,-.398,1.469,.028,.031,.009)
        for j in range(3):
            tube([(a*.161,-.435,1.327+j*.013),(a*.238,-.361,1.319+j*.016),(a*.282,-.261,1.346+j*.021),(a*.303,-.182,1.398+j*.025)],[.011,.013,.014,.003])
    for a in [-1,1]:
        for j in range(5):
            tube([(a*(.051+j*.021+.041*sin(i*.35)),-.418-.044*cos(i*.18)+j*.005,1.197-i*.013) for i in range(12)],[.018-i*.0014 for i in range(12)])
        for j in range(4):
            arc(a*.145,-.406-j*.002,1.468,.015+j*.003,.019+j*.002,.004,N=18)
    for j in range(6):
        phi=-.64+j*.397
        for i in range(15):
            a=i*tau/15+.19*j+.04*side
            if sin(a)<-.52 and j<5:continue
            N=V((cos(a)*cos(phi),sin(a)*cos(phi),sin(phi)))
            T=V((-sin(a),cos(a),0));B=N.cross(T)
            C=V((0,-.054,1.43))+N*.295
            pts=[]
            for l in range(35):
                t=l/34;u=t*5.7*pi
                pts.append(C+(T*cos(u)+B*sin(u))*.089*(1-t)+N*(.079*sin(t*pi*.5)-.009))
            tube([C-N*.069,C,C+N*.027],[.061,.079,.055],12)
            tube(pts,.016,7)
    for i in range(k,len(verts)):
        X,Y,Z=verts[i]
        turn=-.59 if side>0 else .47
        if side<0:X*=.946;Z=1.18+(Z-1.18)*.962
        verts[i]=(X*cos(turn)-Y*sin(turn),Y*cos(turn)+X*sin(turn),Z+.051*X*side)
    o=flush(p['id']+'.guardian',True)
    sub=o.modifiers.new('Stone refinement','SUBSURF');sub.levels=1;sub.render_levels=2
    tex=bpy.data.textures.new(o.name,'CLOUDS');tex.noise_scale=.031
    mod=o.modifiers.new('Weathering','DISPLACE');mod.texture=tex;mod.strength=.003


exec(compile((root/'interior.py').read_text(encoding='utf8'), 'interior.py', 'exec'))
verts=[];faces=[]
for p in parts:
    s=p['space'];layer=p['layer'];shape=p['shape'];mat=p['material']
    origin=xyz(p['position']);x,y,z=origin
    w,h,d=p['size'];angle=p.get('rotation',[0,0,0])[1]
    random.seed(p['id'])
    cat='ancestral_hall'
    if shape=='sphere' or (s=='M01' and y< -1 and layer in ('stone','carvings') and abs(x)>2.9 and w<.9):continue
    if shape=='beam' and layer=='roof':continue
    if s=='M02' and mat=='woodLight' and layer=='stone':continue
    if s=='M01' and w==.95:cat='stone_lions'
    elif shape=='roof':cat='roof_tiles'
    elif shape=='cylinder' and s in ('ENV','M02'):cat='vegetation'
    elif mat=='ridge' or (mat in ('plaster','neighbor') and w<=.43):cat='horse_head_walls'
    elif s=='ENV':cat='surroundings'
    elif layer=='stone':cat='stone_carvings'
    elif layer=='carvings':cat='wood_carvings'
    elif layer in ('doors','timber','furniture'):cat='interior'
    if targets and cat not in targets:continue
    if s=='M03' and (layer=='furniture' or (layer=='stone' and h==.24 and w>1)):continue
    if s=='M03' and layer=='carvings' and w==.76:
        deer();flush(p['id']);continue
    if s=='M05' and layer=='doors' and w==2.45:
        grille(w,h);flush(p['id']);continue
    if s in ('E01','W01','M04E','M04W') and layer=='doors':
        angle=pi/2;grille(d,h);flush(p['id']);continue
    if cat=='stone_lions':
        origin=V((x,1.68,.95));layer='carvings';lion(1 if x>0 else -1);continue
    if cat=='vegetation':
        origin.z=1.31 if s=='M02' else (.08 if y<0 else -.08)
        tree();continue
    if shape=='roof':
        roof_point=roof()
        if s in ('M03','M05') or (s=='M01' and z>6):
            mat='plaster';layer='walls'
            gable(roof_point)
            flush(p['id']+'.gable')
        continue
    if s=='M01' and y<1 and layer=='stone' and w in (22,5.2):stonework()
    elif s=='M01' and w==22 and layer=='stone':stonework()
    elif s=='M01' and mat=='plaster' and w==1.75:frontwall()
    elif s=='M01' and layer=='doors' and mat=='woodLight' and w>2 and y<1:leaves()
    elif s=='M01' and layer=='doors' and mat=='carving' and y<1:
        for a in (-1,1):
            block(a*w/4,0,0,w/2-.093,d,.356)
            for t in (-1,1):block(a*w/4,-.04,t*.168,w/2-.103,.057,.043)
    elif layer=='doors' and w==.095 and s=='M01':
        if y<1:
            arc(0,0,-.16,.167,.151,.023)
            arc(.103,-.015,-.16,.167,.151,.023)
        else:block(0,0,-.081,.066,d,.527)
        block(0,0,.164,.52,.15,.063)
    elif layer=='doors' and w==.095:
        top=3.75 if s=='M01' else 3.31
        h=top-2.77;origin.z=(.95 if s=='M01' else 1.85)+top-h/2
        block(0,0,0,.069,d,h)
    elif mat=='ridge':coping()
    elif mat=='plaster' and s!='ENV' and max(w,d)>1:plaster()
    elif shape=='beam':
        A=xyz(p['from'])-origin;B=xyz(p['to'])-origin
        tube([A,A*.91,A*.89,A*.87,B*.87,B*.89,B*.91,B],[w*r for r in [.49,.49,.538,.49,.49,.538,.49,.49]],16)
    elif shape=='cylinder' and layer=='stone':
        tube([(-.18,0,0),(-.154,0,0),(-.13,0,0),(.13,0,0),(.154,0,0),(.18,0,0)],[.43,.456,.434,.434,.456,.43],40)
        block(0,0,-.392,.42,.79,.218)
    elif shape=='cylinder':
        profile(0,0,0,[(w*r,h*t) for r,t in [(.5,-.5),(.513,-.493),(.5,-.486),(.485,.39),(.497,.398),(.497,.405),(.48,.41),(.473,.5)]],28)
    elif layer=='stone' and h==.24 and w==d:
        block(0,0,-.084,w,d,.072)
        profile(0,0,0,[(w*r,t) for r,t in [(.39,-.054),(.443,-.033),(.452,.003),(.441,.045),(.37,.073),(.365,.09),(.399,.099),(.399,.12)]],24)
    elif mat=='paving' or (layer=='stone' and h==.07):
        if h==.07 and mat=='stone':pave(w,d,w+1,.52)
        else:pave(w,d,1.37,.58)
    elif layer=='environment' and mat=='stone' and w>100:
        block(0,0,0,w,d-.1,h)
        for j in range(4):
            n=153+j%2
            for i in range(n):block((i+.5)*w/n-w/2,0,(j-1.5)*.175,w/n-.009,d,.169,.015,.006)
    elif layer=='carvings' and w<.6 and h<.6:bracket()
    elif layer=='furniture' and d>.6:
        block(0,0,h/2-.065,w,d,.13)
        for a in [-1,1]:
            block(0,a*(d/2-.09),h/2-.169,w-.19,.069,.146)
            for b in [-1,1]:
                profile(b*(w/2-.16),a*(d/2-.105),0,[(.066,-h/2),(.046,-h*.39),(.047,0),(.082,.15),(.077,h/2-.101)],8)
    elif mat=='woodLight' and (layer=='doors' or s=='ENV') and w>.8:
        if s=='M03':
            block(0,0,-h*.26,w,d,h*.48)
            for i in range(11):block(w*(i/10-.5),0,.23*h,.083,d,.54*h)
        else:
            for i in range(ceil(w/.22)):
                n=ceil(w/.22);block(w*((i+.5)/n-.5),0,0,w/n-.006,d,h,.008)
        for a in [-1,1]:
            block(a*(w/2-.043),0,0,.086,d+.066,h)
            block(0,0,a*(h/2-.06),w,d+.063,.12)
        if s=='ENV':
            block(0,-.08,h/2+.073,w+.32,.41,.093)
            for i in range(9):tube([((i-4)*.15,0,h/2+.221),((i-4)*.15,-.31,h/2+.126)],.055)
    elif s=='M01' and layer=='timber' and d>=4:
        for a in [-1,1]:
            block(0,a*(d/2-.07),0,w,.14,h)
            for i in range(5):block(w*(i/4-.5),a*d/2,0,.21,.23,h)
            block(a*(w/2-.068),0,0,.136,d,h)
    else:block(0,0,0,w,d,h,min(.025,min(w,d,h)*.075))
    flush(p['id'],shape in ('beam','cylinder'))
if not targets or 'interior' in targets:
    portal()
    cat='interior';layer='timber';mat='wood';angle=0
    for s,Y,H,B in [('M03',30.5,7.6,7),('M01',4,5.86,5.3),('M05',49,9.07,5.6)]:
        p=next(q for q in parts if q['space']==s and q['layer']=='timber')
        origin=V((0,Y,0))
        if s=='M03':
            for a in [-1,1]:
                block(a*3.4,0,H, .37,14.76,.36)
                for b in [-1,1]:
                    block(a*3.4,b*3.5,H+.381,.37,.37,.48)
                    block(a*3.4,b*6.95,7.135,.31,.31,.71)
                block(a*3.4,0,8.35,.34,.36,1.24)
            for dy in [-3.5,3.5]:
                block(0,dy,7.95,16.9,.31,.296)
            for dy in [-8,8]:
                block(0,dy,6.574,20.1,.43,.31)
                for i in range(-6,7):
                    block(i*1.54,dy,6.735,.33,.59,.155)
        if s=='M05':
            for i in range(-8,9):block(i*1.21,0,5.386,.176,9.15,.183)
        if s=='M01':
            for a in [1]:
                block(0,a*3.65,4.914,19.1,.34,.36)
                for j in [-1,1]:
                    for i in range(4):
                        arc(j*(3.07+1.49*i),a*3.83,4.434,.412,.186,.034)
        if s=='M03':
            # Clip the inferred blocking to the underside. Keep the surveyed footprint and eave/ridge datums.
            for i,(X0,Y0,Z0) in enumerate(verts):
                limit=6.85+2.45*max(0,1-abs(Y0)/9.2)**1.45-.13
                if Z0>limit:verts[i]=(X0,Y0,limit+(Z0-limit)*.035)
        flush(s+'.joinery')
if not targets or 'wood_carvings' in targets:
    s='M03';layer='carvings';cat='wood_carvings';mat='carving'
    for side in [-1,1]:
        p=next(q for q in parts if q['space']==s and q['layer']==layer and q['position'][0]*side>0)
        angle=-side*pi/2
        for i in range(10):
            origin=V((side*8.68,(23.38 if i<5 else 32.62)+(i%5)*.86,1.55))
            lotus(i+(10 if side==1 else 0))
    angle=0
    for X in [-9.6,-6.2,-3.4,3.4,6.2,9.6]:
        for side in [-1,1]:
            origin=V((X+side*.506,22.5,5.754));w,h,d=.619,.547,.54
            bracket();flush('M03.corbel.'+str(X)+'.'+str(side))
    origin=V((0,38.65,5.73))
    block(0,0,0,3.16,.15,.811)
    for a in [-1,1]:
        block(a*1.56,-.07,0,.074,.12,.86);block(0,-.07,a*.399,3.19,.12,.071)
    flush('M03.plaque')
infill()
bpy.context.view_layer.update()
scene.render.engine='CYCLES'
for c,col in cols.items():
    if targets and c not in targets:continue
    sc=bpy.data.scenes.new(c);sc.collection.children.link(col);sc.unit_settings.system='METRIC';sc.render.engine='CYCLES'
    bpy.data.libraries.write(str(root/c/(c+'.blend')),{sc},compress=True)
    bpy.data.scenes.remove(sc)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'ancestral_hall/Longchuan.blend'),compress=True)
# Export base cages without Cycles-only subdivision or thickening.
for o in scene.objects:
    for mod in list(o.modifiers):o.modifiers.remove(mod)
    if o['category']=='stone_lions':
        mod=o.modifiers.new('Realtime','DECIMATE');mod.ratio=.79
bpy.ops.export_scene.gltf(filepath=str(root.parent/'assets/models/longchuan-detail-v0.5.glb'),export_format='GLB',export_apply=True,export_extras=True,export_yup=True)
