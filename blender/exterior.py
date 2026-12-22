"""Exterior detailing pass. Uses build.py's current local part frame and mesh writer."""
import numpy as np

def finish(o):
    # Single primitive per selectable part. Keep colours in the mesh for both Cycles and GLB.
    mesh=o.data
    if cat=='stone_lions':
        # Small, object-space pitting. Leave the base datum intact.
        for v in mesh.vertices:
            X,Y,Z=v.co
            if Z>.03:
                v.co+=v.normal*(.0016*sin(137*X+19*Z)*cos(154*Z-97*Y)+.0008*sin(251*(X+Y+Z)))
        mesh.update()
    n=len(mesh.vertices)
    coords=np.empty(n*3,np.float32)
    mesh.vertices.foreach_get('co',coords)
    X,Y,Z=coords.reshape(-1,3).T
    rng=np.random.default_rng(sum(map(ord,o.name)))
    grain=rng.normal(0,1,n)
    U=X+Y
    variation=.97+.036*np.sin(5*U+2*Z)+.023*np.cos(18*Z+3*X)+.023*grain
    rgb=(.47,.438,.38)
    if mat in ('roof','ridge'):
        rgb=(.114,.121,.126)
        variation+=.108*np.sin(np.floor(X*4.2)*18+np.floor(Y*4)*41)+.062*np.cos(13*X-7*Y)
    elif mat=='plaster':
        rgb=(.836,.809,.743)
        high,low=Z.max(),Z.min()
        fall=high-Z
        streak=(.5+.5*np.cos(6*U+1.7*np.sin(13*U)+.19*Z))**4
        variation-=.24*streak*np.exp(-fall*(.66+.35*np.sin(3*U)))+.13*np.exp(-(Z-low)*1.5)
        variation-=.12*np.exp(-np.abs(Z-high)*1.4)*(.6+.4*np.sin(U*24))
    elif mat in ('wood','woodLight','carving'):
        rgb=(.095,.065,.052) if mat!='woodLight' else (.139,.099,.076)
        variation+=.09*np.sin(71*X+.5*Z)
        if s!='M01':
            rgb={'wood':(.171,.084,.044),'woodLight':(.29,.153,.077),'carving':(.234,.119,.061)}[mat]
            variation+=.086*np.sin(32*U+1.2*np.cos(4*Z))+.05*grain
    elif mat=='silk':rgb=(.66,.036,.018)
    elif mat=='brass':rgb=(.68,.36,.069)
    elif cat=='stone_lions':
        rgb=(.36,.346,.31)
        variation+=.08*np.sin(26*U+20*Z)+.053*grain
    rgba=np.ones((n,4),np.float32)
    rgba[:,:3]=np.clip(variation[:,None]*rgb,0,1)
    if o.name.startswith('M01.paint'):
        rgba[:,:3]=paint
    attr=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',rgba.ravel())
    mesh.color_attributes.active_color=attr
    key='Exterior_'+mat
    m=bpy.data.materials.get(key)
    if not m:
        m=bpy.data.materials.new(key);m.use_nodes=True
        nodes=m.node_tree.nodes
        src=nodes.new('ShaderNodeVertexColor');src.layer_name='Pigment'
        bs=nodes.get('Principled BSDF')
        m.node_tree.links.new(src.outputs[0],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=.89
        m.diffuse_color=(*rgb,1)
    mesh.materials[0]=m

def coping():
    if s=="ENV":return wallcap()
    for t,W,D,H in [(-.069,w-.08,d-.04,.088),(-.019,w,d,.046),(.025,w+.04,d,.052)]:
        block(0,0,t,W,D,H)
    rings([[(x0,y0,z0) for x0,z0 in [(-w*.53,.05),(0,.234),(w*.53,.05)]] for y0 in [-d/2,d/2]])
    count=ceil(d/.165)
    for i in range(count):
        yy=d*((i+.5)/count-.5)
        for a in (-1,1):
            tube([(a*w*t,yy,.24-.32*t) for t in (0,.22,.24,.44,.46,.59)],[.046,.056,.042,.054,.041,.055],9)
            tube([(a*w*.57,yy,.05),(a*w*.59,yy,-.043)],[.053,.009],6)
    for z0,r in [(.237,.078),(.321,.046)]:
        tube([(0,d*(i/24-.5),z0+.076*(i/12-1)**6) for i in range(25)],r,10)
    for a in (-1,1):
        if abs(y+a*d/2-4)<.15 and s=='M01':continue
        tube([(0,a*(d/2+t),v) for t,v in [(-.19,.32),(-.05,.352),(.021,.413),(.064,.526),(.05,.566)]],[.055,.082,.06,.033,.008])
        tube([(0,a*(d/2-.048+.067*cos(i*.31)),.46+.073*sin(i*.31)) for i in range(21)],.015,6)

def wing(pt,b):
    for sign in (-1,1):
        if x*sign<0:continue
        for height,r in [(.16,.078),(.262,.052),(.33,.036)]:
            tube([pt(sign,i/40,b,height) for i in range(41)],r)
        for i in range(18):
            xx,yy,zz=pt(sign,(i+.5)/18,b,.228)
            tube([(xx-.06,yy,zz),(xx+.06,yy,zz)],.064,7)
        A=V(pt(sign,1,b,.1))
        for j in range(3):
            tube([A+V((sign*u,b*u*.42,v-j*.058)) for u,v in [(-.13,.02),(.022,.198),(.087,.37),(.04,.498),(-.032,.542)]],[.077,.064,.043,.031,.006])
        for j in range(5):
            tube([A+V((sign*.035,0,.21+j*.048)),A+V((-sign*(.21-.019*j),0,.35+j*.051))],[.049,.004])
    for offset,r in [(.33,.039),(.19,.036)]:
        tube([pt(i/30,0,b,offset) for i in range(-30,31)],r)
    for i in range(1,32):
        xx,yy,zz=pt(i/16-1,0,b,.26)
        arc(xx,yy+b*.082,zz,.064,.062,.014,N=10)

def frontwall():
    block(0,0,0,w,d,h)
    for t,H,D in [(-1.71,.5,.55),(-1.413,.097,.63),(1.11,.12,.56),(1.31,.23,.51),(1.51,.1,.64),(1.79,.36,.56)]:
        block(0,0,t,w+.03,D,H)
    for a in (-1,1):
        block(a*.76,-.24,-.16,.108,.11,2.47)
        for t in (-1.31,.985):block(a*.76,-.24,t,.185,.16,.129)
    for j in range(13):
        for i in range(7):
            X=(i-3)*.196;Z=(j-6)*.185-.16
            for a in (-1,1):
                tube([(X-.094,-.226,Z-.09*a),(X,-.237,Z),(X+.094,-.226,Z+.09*a)],.009,5)
            arc(X,-.235,Z,.053,.051,.009,N=10)
    for i in range(11):
        X=(i-5)*.157
        tube([(X,-.148,1.704),(X,-.407,1.594)],.052)
        arc(X,-.284,1.815,.072,.103,.013,N=14)

def leaves():
    for a in (-1,1):
        for i in range(8):
            X=a*(i+.5)*w/16
            top=h/2-.51+(.23*cos(i*pi/15) if x*x>40 else 0)
            block(X,0,top*.5-h/4,w/16-.005,d,top+h/2,.006)
            block(X,0,(top+h/2)/2,.062,d,h/2-top)
        for t in (.04,.46,.96):block(a*w/4,0,h*(t-.5),w/2-.018,d+.061,.109)
        for X in (.052,w/2-.049):block(a*X,0,0,.086,d+.057,h)
        tube([(a*.161,-.076,.014),(a*.161,-.155,.014)],[.079,.046],14)
        arc(a*.161,-.16,-.062,.071,.091,.014)
    block(0,0,h/2+.049,w,.18,.102)

def portal():
    global s,cat,layer,mat,p,angle,origin,paint
    s='M01';angle=0;origin=V((0,0,0));cat='interior'
    p=next(q for q in parts if q['id']=='M01.doors.0051')
    mat='wood';layer='doors'
    for a in (-1,1):
        block(a*1.59,.39,2.274,.745,.17,2.641)
        for j in range(6):block(a*(1.27+j*.117),.298,2.321,.059,.086,2.48)
        block(a*1.19,.339,2.315,.089,.216,2.733)
    for Z in (3.625,4.063):block(0,.314,Z,4.112,.23,.114)
    for X in [-1.55,-.53,.53,1.55]:
        for a in (-1,1):arc(X+a*.11,.29,3.84,.178,.17,.027)
    flush('M01.entry.frame')
    # W12 (Siyuwj, CC BY-SA 4.0). Sample only the two painted leaves, perspective corrected.
    im=bpy.data.images.load(str(root.parent/'references/interior/W12.jpg'))
    data=np.array(im.pixels[:],dtype=np.float32).reshape(641,960,4)
    for a in (-1,1):
        for j in range(10):block(a*(j+.5)*.115,.435,2.255,.1145,.106,2.593,.004)
        flush('M01.entry.leaf.'+str(a))
        rows=[];colors=[]
        for j in range(229):
            t=j/228
            rows.append([(a*.005+a*1.14*i/88,.358,.969+t*2.576) for i in range(89)])
            left=480-7*t
            right=(256+34*t if a<0 else 692-32*t)
            colors.extend(data[round(4+602*t),np.linspace(left,right,89).astype(int),:3])
        paint=np.clip(np.array(colors)*1.06+.002,0,1)
        rings(rows,False,False)
        if a<0:faces[:]=[f[::-1] for f in faces]
        flush('M01.paint.'+str(a))
    bpy.data.images.remove(im)
    layer='timber';mat='wood'
    p=next(q for q in parts if q['id']=='M01.timber.0026')
    for X,W in [(0,4.6),(-4,3.4),(4,3.4),(-7.35,3.3),(7.35,3.3)]:
        tube([(X+W*t*.5,.106,4.472-.18*t*t) for t in [j/16 for j in range(-16,17)]],[.225+.071*sin(pi*i/32) for i in range(33)],20)
        for a in (-1,1):
            arc(X+a*(W/2-.404),-.047,4.227,.192,.117,.029)
    flush('M01.moonbeams',True)
    for X in [0,-4,4,-7.35,7.35]:
        mat='silk'
        profile(X,-.138,3.996,[(.079,-.168),(.201,-.132),(.258,-.06),(.27,0),(.255,.07),(.184,.142),(.076,.17)],32)
        flush('M01.lamp.'+str(X),True)
    mat='brass'
    for X in [0,-4,4,-7.35,7.35]:
        for i in range(12):
            A=tau*i/12
            tube([(X+r*cos(A),-.138+r*sin(A),3.996+v) for r,v in [(.08,-.168),(.201,-.132),(.26,-.06),(.271,0),(.256,.07),(.185,.142),(.08,.17)]],.004,5)
        profile(X,-.138,3.996,[(.026,-.308),(.017,-.227),(.084,-.221),(.084,-.155),(.062,-.152),(.062,.17),(.076,.171),(.076,.205),(.013,.207),(.013,.341)])
    flush('M01.lamp.mounts')
    mat='wood'
    for X,H in [(0,7.84),(-1.55,7.84),(1.55,7.84),(-3,7.84),(3,7.84),(-5.2,6.04),(5.2,6.04),(-6.7,6.04),(6.7,6.04)]:
        Y=.569 if H>7 else -.047
        for i in range(5):
            Z=H-.747+.155*i
            block(X,Y+.237,Z,.186+.171*i,.617+.083*i,.137)
            for a in (-1,1):
                block(X+a*(.088+.082*i),Y+.07,Z+.079,.151,.418,.087)
                tube([(X,Y+.04,Z-.123),(X+a*(.107+.087*i),Y-.124,Z+.07)],[.06,.072])
        block(X,Y+.59,H-.375,.176,1.052,.764)
        for a in (-1,1):
            for i in range(3):
                arc(X+a*(.092+i*.086),Y-.147,H-.607+.159*i,.083,.068,.018,N=16)
    for Z,W,Y in [(5.435,15.6,.036),(6.868,5.92,.527)]:
        block(0,Y,Z,W,.28,.435)
        for a in (-1,1):block(0,Y-.075,Z+a*.223,W+.066,.246,.058)
        count=round(W/.38)
        for i in range(count):
            X=W*((i+.5)/count-.5)
            for a in (-1,1):
                tube([(X+a*(.171-.151*j/24)*cos(j*.31),Y-.154,Z+(.167-.149*j/24)*sin(j*.31)) for j in range(25)],.021,6)
    flush('M01.eave.joinery')
    mat='plaster'
    block(0,.979,7.322,5.94,.15,1.05)
    block(0,.74,6.141,6.26,.15,1.064)
    for a in (-1,1):block(a*3.055,.443,6.141,.225,.691,1.064)
    for a in (-1,1):block(a*5.52,.49,5.761,4.81,.146,.47)
    flush('M01.eave.infill')

def cub():
    # Reclining cub below the west forepaw. Torso, curled legs and jaws are separate lofts.
    def form(X,Y,Z,W,D,H):
        rings([[(X+W*r*cos(tau*i/18),Y+D*r*sin(tau*i/18),Z+H*t) for i in range(18)]
               for t,r in [(-1,.41),(-.74,.87),(-.12,1),(.57,.91),(.93,.61),(1,.26)]])
    form(.243,-.27,.576,.171,.124,.115)
    form(.14,-.365,.612,.127,.103,.126)
    form(.14,-.451,.584,.097,.05,.052)
    form(.14,-.493,.615,.041,.023,.024)
    for a in (-1,1):
        form(.14+a*.048,-.458,.649,.024,.021,.019)
        form(.14+a*.106,-.381,.693,.04,.038,.053)
        form(.21+a*.129,-.373,.504,.058,.069,.038)
    for j in range(10):
        t=j*.38-.13
        arc(.14+.123*cos(t),-.405,.61+.122*sin(t),.026,.024,.012,N=14)
    tube([(.346,-.28,.526),(.415,-.267,.59),(.411,-.253,.684),(.37,-.27,.698),(.374,-.282,.641)],[.026,.023,.021,.02,.008])

def brocade():
    C=V((-.237,-.301,.596))
    def P(t,u,r):return C+V((cos(t)*cos(u),sin(t)*cos(u),sin(u)))*r
    rings([[P(tau*i/32,(j-8)*.185,.137) for i in range(32)] for j in range(17)])
    for j in range(8):
        for a in (-1,1):
            tube([P(j*pi/4+a*sin(i*pi/12)*.37,(i-12)*.122,.144) for i in range(25)],.009,6)
    for j in (-1,0,1):
        tube([P(tau*i/48,j*.63,.144) for i in range(49)],.011,7)
    for j in range(8):
        t=j*pi/4
        tube([P(t+.183*cos(i*pi/10),.176*sin(i*pi/10),.147) for i in range(21)],.01,6)

def stonework():
    if w==22:
        block(0,0,0,w,d,h)
        for j in range(3):
            n=14+j%2
            for i in range(n):
                block((i+.5)*w/n-w/2,-d/2-.023,(j-1)*.307,w/n-.008,.066,.301,.009,.002)
    else:
        block(0,0,-.027,w,d,h-.054)
        for j in range(3):block((j-1)*w/3,-.009,h/2-.031,w/3-.005,d+.018,.062,.009)
        for a in (-1,1):
            block(a*2.694,0,0,.182,d,h)
            block(a*2.694,0,h/2+.042,.209,d,.104)
            if y< -2:
                for i in range(3):arc(a*2.694,-.273,.018*i,.064,.077,.008,N=16)
def plaster():
    # Gridded long faces allow mortar mottling and runoff without a texture dependency.
    L=max(w,d)
    N=ceil(L/.09)
    M=ceil(h/.17)
    rows=[]
    for j in range(M+1):
        Z=h*(j/M-.5)
        row=[]
        for a in (-1,1):
            for i in range(N+1):
                t=a*(.5-i/N)
                row.append((w*t,a*d*.5,Z) if w>d else (-a*w*.5,d*t,Z))
        rows.append(row)
    rings(rows)

def gable(pt):
    # Close only the triangular end above the existing eave line.
    for a in (-1,1):
        X=a*(10.85 if s in ('M03','M05') else (abs(pt(1,0,1)[0])-.18))
        limit=11 if s=='M01' else 16
        for i in range(-limit,limit):
            def end(k):
                t=abs(k/16)
                return d*k/32,max(.012,pt(0,t,1)[2]-.09)
            Y,A=end(i);T,B=end(i+1)
            bottom=-.35 if s=='M01' else -.04
            rings([[(xx,Y,bottom),(xx,T,bottom),(xx,T,B),(xx,Y,A)] for xx in (X-.09,X+.09)])

def wallcap():
    block(0,0,-.039,w-.08,d-.04,.095)
    block(0,0,.018,w,d,.045)
    for sign in [-1,1]:
        tube([(0,sign*(d/2-.18),.085),(0,sign*d/2,.14),(0,sign*(d/2+.048),.245)],[.092,.076,.039])
    for j in range(ceil(d/.16)):
        y=-d/2+(j+.5)*d/ceil(d/.16)
        tube([(-w*.55,y,.06),(0,y,.15),(w*.55,y,.06)],.052,7)
    tube([(0,-d/2,.15),(0,d/2,.15)],.066)
