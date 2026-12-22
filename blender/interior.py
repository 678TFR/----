"""I05/I07 and W07-W11. Local X along the bay, local Z up. All infill dimensions provisional."""
def bay(space,key,pos,kind='timber',finish_name='wood',rotation=0):
    global s,p,origin,cat,mat,layer,angle
    s=space;origin=V(pos);angle=rotation;layer=kind;mat=finish_name
    cat={'carvings':'wood_carvings','stone':'stone_carvings'}.get(kind,'interior')
    p={'id':s+'.'+key}
    random.seed(p['id'])

def save_bay():
    if not targets or cat in targets:flush(p['id'])
    else:verts.clear();faces.clear()

def moon(span,z,r):
    # Cambered, flattened section with widened shoulders and pierced spandrels.
    rows=[]
    for i in range(25):
        u=i/12-1
        k=1+.21*abs(u)**6
        rows.append([(span*u/2,r*.83*k*cos(tau*j/16),z+r*(k*1.24*sin(tau*j/16)-.83*u*u)) for j in range(16)])
    rings(rows)
    for a in (-1,1):
        x=a*(span/2-r)
        block(x,0,z-1.93*r,2.6*r,2*r,.72*r)
        tube([(x-a*r*t,0,z-r*(4.6-3.3*sin(pi*t/7))) for t in range(5)],r*.31)
        for t in (1.2,2.3):
            arc(x-a*t*r,0,z-r*(3.12-.52*t),.52*r,.48*r,.14*r,N=12)

def grille(width,height):
    for a in (-1,1):
        block(a*(width/2-.035),0,0,.07,.12,height)
        block(0,0,a*(height/2-.045),width,.12,.09)
    n=max(2,round(width/.32));b=width/n
    for j in range(n):
        x=(j+.5)*b-width/2
        for dx in (-.25,.25):tube([(x+dx*b,0,-height/2+.05),(x+dx*b,0,height/2-.05)],.014,5)
        for t in (-1,1):
            tube([(x-b/2,0,0),(x,0,t*.15),(x+b/2,0,0)],.018,5)

def deer():
    block(0,0,0,.76,.05,1.2)
    for a in (-1,1):
        block(.344*a,-.03,0,.037,.042,1.15)
        block(0,-.03,.55*a,.72,.042,.04)
    a=1 if x>0 else -1
    def line(pts,r):tube([(a*i,-.049,j) for i,j in pts],r,8)
    line([(-.23,-.06),(-.16,-.06),(.065,-.04),(.15,.15),(.18,.22),(.28,.2)],[.024,.085,.072,.034,.048,.021])
    for i in [-.16,.06]:
        for j in [-1,1]:line([(i,-.08),(i+j*.04,-.21),(i+j*.08,-.37)],[.025,.017,.009])
    for j in [-1,1]:
        line([(.17,.24),(.14+j*.065,.34),(.12+j*.11,.45)],.011)
        line([(.14+j*.065,.34),(.15+j*.04,.41)],.009)
    line([(-.28,-.4),(-.1,-.36),(.13,-.41),(.29,-.35)],.016)

def infill():
    for sign,name in [(-1,'W'),(1,'E')]:
        for space,start,length,n,top in [(name+'01',8,14,5,4),('M04'+name,39,5,3,4.55)]:
            for i in range(n+1):
                bay(space,'moon.'+str(i),(sign*8.35,start+length*i/n,top-.23))
                moon(3.6,0,.14)
                block(sign*.45,0,.58,.18,.2,1.12)
                block(sign*.45,0,1.12,.46,.21,.14)
                save_bay()
            bay(space,'purlin',(sign*8.8,start+length/2,top))
            for j in [-1,0,1]:
                tube([(j*1.15,-length/2,1.-.73*abs(j)),(j*1.15,length/2,1.-.73*abs(j))],.095,12)
            save_bay()
        for i,Y in enumerate((25.1,34.34)):
            bay('M03','transom.'+name+str(i),(sign*8.68,Y,5.64),'doors','woodLight',-sign*pi/2)
            grille(4.3,.85)
            for a in [-1,1]:
                block(0,0,a*.62,4.4,.2,.41)
                block(a*2.23,0,-1.65,.16,.22,4.88)
            save_bay()
        bay(name+'02','jamb',(sign*10.83,30.225,1.55),'stone','stone',pi/2)
        for a in (-1,1):
            block(a*1.58,0,1.79,.17,.48,3.58,.021,.003)
            for h in (.14,3.32):block(a*1.58,0,h,.26,.54,.24)
        block(0,0,3.54,3.4,.49,.22)
        save_bay()
        bay(name+'02','ceiling',(sign*13,30.4,4.98))
        for j in range(-3,4):block(0,j,0,4.32,.16,.24)
        for j in range(-4,5):block(j*.48,0,.15,.08,7.2,.1)
        save_bay()
        for j,Y in enumerate((27,34)):
            bay('M03','drum.'+name+str(j),(3.4*sign,Y,1.55),'stone','stone')
            profile(0,0,0,[(.49,0),(.5,.05),(.45,.085),(.46,.16),(.42,.217),(.4,.24)],8)
            save_bay()
            bay('M03','petals.'+name+str(j),(3.4*sign,Y,1.79),'carvings','carving')
            for i in range(32):
                a=tau*i/32
                tube([(r*cos(a),r*sin(a),t) for r,t in [(.31,0),(.347,.057),(.348,.11),(.303,.19)]],[.021,.039,.033,.008])
            save_bay()
        bay('M03','altar.'+name,(sign*5.6,35.8,1.55),'furniture','woodLight')
        block(0,0,.82,2.8,.82,.085)
        block(0,0,.752,2.71,.76,.06)
        for a in (-1,1):
            for b in (-1,1):
                tube([(a*u,b*.32,z) for u,z in [(1.25,0),(1.2,.08),(1.22,.46),(1.29,.65),(1.25,.75)]],[.054,.038,.045,.083,.069],12)
                tube([(a*(1.24-t*.3),b*.32,.46+.22*sin(t*pi/2)) for t in (0,.25,.5,.75,1)],.039)
            block(0,a*.32,.683,2.48,.067,.09)
            profile(a*.91,0,.86,[(.116,0),(.115,.03),(.05,.071),(.026,.29),(.11,.32),(.116,.35),(.021,.36),(.009,.41)])
        profile(0,0,.86,[(.067,0),(.073,.037),(.14,.128),(.142,.15),(.13,.15),(.087,.083)])
        save_bay()
    for j,Y in enumerate((27,34)):
        bay('M03','cross.'+str(j),(0,Y,7.12))
        moon(6.8,0,.246)
        for sign in [-1,1]:
            block(sign*3.4,0,.31,.84,.56,.16)
            block(sign*3.4,0,.52,.59,.49,.3)
        save_bay()
    for j,X in enumerate((-9.6,-6.2,-3.4,3.4,6.2,9.6)):
        bay('M03','truss.'+str(j),(X,30.5,6.22),rotation=pi/2)
        if abs(X)!=3.4:
            moon(15.96,0,.19)
            for a in (-1,1):
                block(a*3.5,0,.73,.27,.29,1.39)
                block(a*3.5,0,1.35,.62,.38,.16)
            moon(7,1.45,.16)
        block(0,0,1.94,.23,.25,1.19)
        block(0,0,2.52,.57,.31,.17)
        for a in (-1,1):
            tube([(a*1.4,0,1.48),(0,0,2.49)],.089)
            block(a*6.1,0,.46,.19,.2,.89)
        save_bay()
    bay('M03','ridge',(0,30.5,0))
    for j in (0,-2,2,-4.5,4.5,-6.1,6.1):
        H=6.85+2.45*(1-abs(j)/9.2)**1.45-.3
        tube([(-10.5,j,H),(10.5,j,H)],.125,16)
    save_bay()
    for space,Y,Z,xs in [('M01',7.6,4.51,[-9,-5.7,-2.3,2.3,5.7,9]),('M03',22.5,6.14,[-9.6,-6.2,-3.4,3.4,6.2,9.6]),('M05',44.2,5.22,[-9,-5.7,-2.3,2.3,5.7,9])]:
        for j,(a,b) in enumerate(zip(xs,xs[1:])):
            bay(space,'moon.'+str(j),((a+b)/2,Y,Z))
            moon(b-a,0,.185 if space=='M03' else .154)
            save_bay()
    bay('M01','exhibit',(-4.48,7.21,.95),'furniture','woodLight',pi)
    for a in (-1,1):
        block(a*1.26,0,.88,.115,.13,1.76)
        block(a*1.26,0,.064,.18,.54,.128)
        block(0,0,1.02+a*.64,2.54,.115,.09)
    save_bay()
    bay('M01','exhibit.panel',(-4.48,7.21,1.97),'furniture','stone')
    block(0,0,0,2.43,.054,1.2)
    save_bay()
    bay('M03','shrine',(0,38.65,1.55),'furniture','wood')
    for a in (-1,1):
        block(a*2.48,0,1.73,.24,.37,3.46)
        block(a*2.48,0,3.21,.55,.45,.19)
        block(a*2.48,0,3.42,.74,.52,.25)
    block(0,0,3.31,4.96,.27,.21)
    save_bay()
    bay('M05','floorframe',(0,49,5.18))
    for X in [-9.13,-4.35,4.35,9.13]:
        block(X,0,0,.28,9.4,.3)
        for Y in [-2,2]:
            block(X,Y,-.15,.63,.64,.16)
    for i in range(-31,32):block(i*.332,0,.278,.326,9.16,.041)
    save_bay()
    # The rear elevation is an inferred open timber lining, with no new room boundaries.
    bay('M05','lining',(0,53.49,1.85))
    for j in range(-3,4):
        X=j*2.98
        for k in range(13):block(X+.221*(k-6),0,.57,.217,.092,1.14,.006)
        for Z in (.11,1.16,3.12,3.45):block(X,0,Z,2.98,.19,.13)
        for k in (-1,1):block(X+k*1.37,0,2.13,.076,.14,1.92)
    for j in range(8):block((j-3.5)*2.98,0,1.8,.18,.22,3.6)
    save_bay()
    for sign,label in [(-1,'W'),(1,'E')]:
        bay('M05','sideframe.'+label,(sign*4.35,49,1.85),rotation=pi/2)
        for Y in (-3,0,3):
            span=3.96 if not Y else 1.96
            block(Y,0,2.78,span,.15,.18)
            block(Y,0,3.22,span,.15,.1)
            for k in range(-int(span*3),int(span*3)+1):
                block(Y+k*.16,0,3,.031,.05,.38)
        save_bay()
        bay('M03','shrine.leaf.'+label,(sign*1.86,38.65,1.55),'doors','woodLight')
        for k in [-1,1]:
            block(k*.504,0,1.59,.081,.17,3.18)
            block(0,0,.83+k*.73,1,.16,.12)
        block(0,0,.81,.96,.072,1.49)
        for j in range(-5,6):block(j*.084,0,2.38,.035,.07,1.57)
        save_bay()
    for j,X in enumerate((-9.6,-6.2,-3.4,3.4,6.2,9.6)):
        bay('M03','backpost.'+str(j),(X,38.28,1.55))
        profile(0,0,0,[(.26,0),(.27,.17),(.225,.25),(.205,4.46),(.25,4.52)])
        block(0,0,4.44,.65,.57,.21)
        block(0,0,4.75,.41,.42,.53)
        save_bay()
    bay('M03','backtie',(0,38.28,6.48))
    block(0,0,0,20,.39,.31)
    for a in [-1,1]:
        block(a*1.16,.29,-.33,.09,.12,.63)
        block(a*1.16,.14,-.09,.09,.43,.1)
    save_bay()
    bay('M03','plaque.script',(0,38.49,5.73),'carvings','brass')
    # Contemporary typeset indication of the title, not a facsimile.
    font=bpy.data.fonts.load('C:/Windows/Fonts/simkai.ttf')
    curve=bpy.data.curves.new('title','FONT')
    curve.font=font;curve.body='祠  宗';curve.size=.66;curve.align_x='CENTER';curve.align_y='CENTER'
    curve.extrude=.014;curve.resolution_u=5
    obj=bpy.data.objects.new('type',curve);scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh=obj.to_mesh()
    verts.extend((v.co.x,-v.co.z,v.co.y) for v in mesh.vertices)
    faces.extend(tuple(f.vertices) for f in mesh.polygons)
    obj.to_mesh_clear();bpy.data.objects.remove(obj,do_unlink=True)
    save_bay()
    for sign,label in [(-1,'W'),(1,'E')]:
        bay('M03','sidewall.'+label,(sign*8.68,30.5,1.55),'doors','wood',pi/2)
        for a,b in [(22.55,22.95),(27.25,28.6),(31.85,32.19),(36.49,38.56)]:
            n=ceil((b-a)/.2)
            for i in range(n):block(a+(i+.5)*(b-a)/n-30.5,0,2.38,(b-a)/n-.005,.093,4.76)
        block(0,0,4.85,16.15,.29,.29)
        block(-.275,0,4.04,3.28,.12,1.48)
        for Y in (28.6,31.85):block(Y-30.5,0,1.66,.14,.23,3.32)
        block(-.275,0,3.28,3.52,.26,.22)
        save_bay()
