import math, random
from pathlib import Path
OUT_DIR=str(Path(__file__).parent/'out')+'/'; Path(OUT_DIR).mkdir(exist_ok=True)
from PIL import Image, ImageDraw

def H(c): c=c.lstrip('#'); return tuple(int(c[i:i+2],16) for i in (0,2,4))+(255,)
OUT=H('#10181d')
BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]

def new(w,h): return Image.new('RGBA',(w,h),(0,0,0,0))
def outline(im,col=OUT):
    w,h=im.size; s=im.load(); o=im.copy(); p=o.load()
    for y in range(h):
        for x in range(w):
            if s[x,y][3]==0:
                for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                    a,b=x+dx,y+dy
                    if 0<=a<w and 0<=b<h and s[a,b][3]>0: p[x,y]=col; break
    return o
def shade_ell(im,box,base,dark,light):
    x0,y0,x1,y1=box; cx,cy=(x0+x1)/2,(y0+y1)/2; rx,ry=(x1-x0)/2+.5,(y1-y0)/2+.5
    p=im.load()
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            u,v=(x-cx)/rx,(y-cy)/ry
            if u*u+v*v<=1:
                l=-(u*.45+v*.9)
                p[x,y]=light if l>.55 else dark if l<-.5 else base

def hati(mood='idle'):
    B,D,L=H('#8fb3c9'),H('#6688a3'),H('#b9d6e2')
    im=new(48,44); d=ImageDraw.Draw(im)
    # far legs
    d.rectangle((13,32,17,40),fill=D); d.rectangle((25,32,29,40),fill=D)
    shade_ell(im,(5,14,32,37),B,D,L)
    d.rectangle((8,31,13,41),fill=B); d.rectangle((21,31,26,41),fill=B)
    for x in (8,21): d.rectangle((x,40,x+5,41),fill=H('#e9ecdf'))
    d.line((5,22,3,27),fill=D); d.point((3,28),fill=D)
    # scarf
    C,CD=H('#f28b82'),H('#c9605c')
    d.rectangle((22,24,33,28),fill=C); d.rectangle((22,28,33,28),fill=CD)
    d.rectangle((21,28,25,34),fill=C); d.rectangle((21,34,25,34),fill=CD)
    # head
    shade_ell(im,(20,4,41,26),B,D,L)
    # trunk
    up = mood=='happy'
    pts=[(39,16),(42,18),(44,15),(44,10),(42,7)] if up else [(39,16),(42,20),(42,26),(43,30),(46,30)]
    for a,b in zip(pts,pts[1:]): d.line((*a,*b),fill=B,width=5)
    for q in pts[1:-1]: d.ellipse((q[0]-2,q[1]-2,q[0]+2,q[1]+2),fill=B)
    if not up: d.line((40,21,40,28),fill=D)
    # ear
    shade_ell(im,(15,6,29,25),H('#7ba0b8'),H('#587892'),H('#9cc0d2'))
    shade_ell(im,(18,10,26,21),H('#e9a9a4'),H('#cf8b88'),H('#e9a9a4'))
    # face
    e=H('#1b252c')
    if up: d.line((33,13,34,12),fill=e); d.line((35,12,36,13),fill=e)
    elif mood=='worried':
        d.rectangle((34,12,35,15),fill=e); d.line((32,10,35,9),fill=e); d.point((34,12),fill=H('#ffffff'))
    else: d.rectangle((34,11,35,14),fill=e); d.point((34,11),fill=H('#ffffff'))
    d.rectangle((31,17,33,18),fill=H('#f2a7a0'))
    d.line((37,21,39,22),fill=H('#f1f0df')); d.point((39,21),fill=H('#f1f0df'))
    if mood=='worried': d.rectangle((25,1,26,3),fill=H('#a8dadc')); d.point((25,0),fill=H('#a8dadc'))
    pad=new(50,46); pad.paste(im,(1,1)); return outline(pad)

def snail(beaten=False):
    im=new(150,100); d=ImageDraw.Draw(im)
    B,D,L=H('#d98a86'),H('#a75f66'),H('#f4b5a6')
    # body
    d.rounded_rectangle((8,76,132,95),9,fill=B); d.rectangle((14,91,128,95),fill=D)
    for x in range(16,128,8): d.line((x,92,x+3,92),fill=B)
    d.line((14,77,124,77),fill=L)
    d.polygon([(10,84),(8,60),(14,44),(28,40),(38,48),(42,78)],fill=B)
    shade_ell(im,(6,36,38,68),B,D,L)
    if not beaten:
        for bx,tx,ty in ((14,8,18),(28,27,14)):
            d.line((bx,42,tx,ty),fill=B,width=5); d.line((bx+2,42,tx+2,ty),fill=D,width=1)
            shade_ell(im,(tx-7,ty-9,tx+7,ty+5),H('#f1f0df'),H('#cfd0c0'),H('#ffffff'))
            d.pieslice((tx-7,ty-9,tx+7,ty+5),180,360,fill=D)
            d.rectangle((tx-5,ty-1,tx-2,ty+2),fill=OUT)
        d.line((10,58,20,56),fill=OUT); d.line((10,59,11,60),fill=OUT)
    else:
        for bx,tx,ty in ((14,2,40),(28,16,32)):
            d.line((bx,46,tx+4,ty),fill=B,width=4)
            shade_ell(im,(tx-1,ty-6,tx+11,ty+6),H('#f1f0df'),H('#cfd0c0'),H('#ffffff'))
            for k in range(5): d.point((tx+3+k,ty-2+k),fill=OUT); d.point((tx+7-k,ty-2+k),fill=OUT)
        d.arc((10,56,22,64),180,360,fill=OUT)
    # shell = giant table of rows
    sh=new(150,100); q=ImageDraw.Draw(sh)
    q.pieslice((36,4,138,132),180,360,fill=H('#3f6670'))
    q.rectangle((36,68,138,80),fill=H('#3f6670'))
    s=sh.load(); rnd=random.Random(4)
    cells={}
    for y in range(4,81):
        for x in range(36,139):
            if s[x,y][3]==0: continue
            r=(y-6)//8; c=(x-36)//17
            if (y-6)%8==0 or (x-36)%17==0: s[x,y]=H('#223c45'); continue
            k=(r,c)
            if k not in cells: cells[k]=rnd.random()
            v=cells[k]
            col='#f8e192' if v<.07 else '#5c8b91' if v<.4 else '#4e7a83'
            if x>116 or y>70: col={'#f8e192':'#d1b565','#5c8b91':'#467078','#4e7a83':'#3d636c'}[col]
            if (y-6)%8==1 and x<100: col={'#f8e192':'#fff3bd','#5c8b91':'#83b3b5','#4e7a83':'#6f9da2'}.get(col,col)
            s[x,y]=H(col)
            if (y-6)%8 in(4,5) and 3<=(x-36)%17<=3+int(v*10): s[x,y]=H('#2c4b55') if v>=.07 else H('#a98a3c')
    if beaten:
        q.line((84,5,78,18),fill=OUT,width=2); q.line((78,18,90,28),fill=OUT,width=2); q.line((90,28,82,44),fill=OUT,width=2); q.line((78,18,66,24),fill=OUT)
    im.alpha_composite(outline(sh))
    pad=new(154,104); pad.paste(im,(2,4)); return outline(pad)

def tree(kind=0):
    im=new(17,24); d=ImageDraw.Draw(im)
    d.rectangle((7,18,9,22),fill=H('#6b4a3f'))
    if kind==0:
        for y,w in((3,3),(7,5),(11,7)):
            d.polygon([(8,y-3),(8-w,y+7),(8+w,y+7)],fill=H('#3f8a72'))
            d.polygon([(8,y-3),(8,y+7),(8+w,y+7)],fill=H('#2c6a5c')); d.point((7,y),fill=H('#88cca6'))
    else: shade_ell(im,(2,4,14,18),H('#5aa682'),H('#367860'),H('#88cca6'))
    return outline(im,H('#1c3b38'))
def house():
    im=new(26,24); d=ImageDraw.Draw(im)
    d.rectangle((5,11,20,21),fill=H('#e8d6ac')); d.rectangle((16,11,20,21),fill=H('#c7ae84'))
    d.polygon([(2,12),(12,2),(23,12)],fill=H('#e07b74')); d.line((12,3,3,12),fill=H('#f7aaa0'))
    d.rectangle((7,14,10,21),fill=H('#6b4a3f')); d.rectangle((14,14,17,17),fill=H('#f8e192')); return outline(im)
def castle():
    im=new(64,58); d=ImageDraw.Draw(im); S,K,Lt=H('#a9bdbd'),H('#7b9396'),H('#d5e2dc')
    def tw(x,y,w,b,flag):
        d.rectangle((x,y,x+w,b),fill=S); d.rectangle((x+w-3,y,x+w,b),fill=K); d.line((x,y,x,b),fill=Lt)
        for i in range(x-1,x+w+2,4): d.rectangle((i,y-4,i+2,y),fill=S)
        d.rectangle((x-1,y,x+w+1,y+1),fill=Lt); d.rectangle((x+w//2-1,y+7,x+w//2+1,y+12),fill=H('#f8e192'))
        if flag: d.line((x+w//2,y-14,x+w//2,y-4),fill=K); d.polygon([(x+w//2+1,y-14),(x+w//2+9,y-11),(x+w//2+1,y-8)],fill=H('#f28b82'))
    tw(24,16,15,52,True); d.rectangle((9,33,54,54),fill=S)
    for i in range(9,54,4): d.rectangle((i,30,i+2,33),fill=S)
    for y in range(37,54,5):
        for x in range(10+(y%2)*4,52,9): d.line((x,y,x+4,y),fill=K)
    tw(4,28,12,55,False); tw(47,28,12,55,False)
    d.rectangle((26,42,37,55),fill=H('#4d3a38')); d.pieslice((26,36,37,48),180,360,fill=H('#4d3a38'))
    for x in (29,33): d.line((x,40,x,55),fill=H('#7a5b4d'))
    return outline(im)
def peak(w,h,hot=False,seed=1):
    im=new(w+2,h+2); p=im.load(); r=random.Random(seed)
    j=[0]
    for y in range(h): j.append(max(-2,min(2,j[-1]+r.choice((-1,0,0,1)))))
    cx=w//2
    for y in range(h):
        half=int((y/h)**.9*(w/2-2))+(5 if hot else 1)
        for x in range(cx-half+j[y]//2,cx+half+1):
            lit=x<cx+j[y]
            snow=y<h*.3+((x*5)%7)-2
            if hot: c='#8d6470' if lit else '#64485a'
            else: c='#7f9ea3' if lit else '#587880'
            if snow and not hot: c='#f1f0df' if lit else '#bcd3d3'
            if hot and y<h*.5 and abs(x-cx-j[y]*2)<2: c='#f8a07a'
            if hot and y<3: c='#f8e192'
            if 0<=x<w: p[x+1,y+1]=H(c)
    return outline(im,H('#24343c'))
def tower():
    im=new(28,54); d=ImageDraw.Draw(im)
    d.rectangle((7,16,19,50),fill=H('#cfe0dc')); d.rectangle((15,16,19,50),fill=H('#93aeb0'))
    d.polygon([(4,16),(13,2),(23,16)],fill=H('#5aa682')); d.polygon([(13,2),(13,16),(23,16)],fill=H('#367860'))
    for y in (22,32): d.rectangle((10,y,13,y+4),fill=H('#f8e192'))
    d.rectangle((9,43,14,50),fill=H('#6b4a3f')); return outline(im)

def noise(seed,scale):
    r=random.Random(seed); g=[[r.random() for _ in range(80)] for _ in range(80)]
    def f(x,y):
        x/=scale; y/=scale; i,j=int(x),int(y); u,v=x-i,y-j; u=u*u*(3-2*u); v=v*v*(3-2*v)
        return (g[j][i]*(1-u)+g[j][i+1]*u)*(1-v)+(g[j+1][i]*(1-u)+g[j+1][i+1]*u)*v
    return f

NODES=[(50,172),(90,205),(130,168),(178,186),(196,128),(243,92),(288,132),(334,160),(364,112),(428,212)]
def catmull(P,n=60):
    P=[P[0]]+P+[P[-1]]; o=[]
    for i in range(1,len(P)-2):
        a,b,c,e=P[i-1:i+3]
        for k in range(n):
            t=k/n; o.append(tuple(.5*(2*b[z]+(c[z]-a[z])*t+(2*a[z]-5*b[z]+4*c[z]-e[z])*t*t+(3*b[z]-a[z]-3*c[z]+e[z])*t**3) for z in(0,1)))
    return o
def worldmap():
    W,Ht=480,270; im=Image.new('RGBA',(W,Ht)); p=im.load(); n1,n2,n3=noise(3,26),noise(9,9),noise(5,14)
    E=[(100,176,86,72),(66,150,52,44),(232,130,84,82),(180,170,60,50),(352,122,84,82),(330,160,60,46),(430,212,36,34)]
    def land(x,y): return max(1-((x-a)/c)**2-((y-b)/d)**2 for a,b,c,d in E)+(n1(x,y)-.5)*.65+(n2(x,y)-.5)*.3
    L=[[land(x,y) for x in range(W)] for y in range(Ht)]
    for y in range(Ht):
        for x in range(W):
            v=L[y][x]; b=BAYER[y%4][x%4]/16
            if v<0:
                c='#2b6873' if v>-.13 else '#1f525f' if v>-.42+b*.16 else '#19434f'
                if v>-.05: c='#6fb3b5'
                elif (y%9==0) and n2(x,y*2)>.72: c='#3a7f88'
            else:
                if v<.09: c='#e8d6ac'
                else:
                    z=x+(n1(x,y)-.5)*46+(b-.5)*7
                    if z<158: g=('#6fbd8d','#5fae80','#83cb9c')
                    elif z<306: g=('#5a9f8a','#4d907d','#6cb099')
                    elif z<404: g=('#b98f80','#a87e73','#c9a18f')
                    else: g=('#79c3a0','#69b392','#8bd1af')
                    q=n3(x,y); c=g[1] if q<.36+b*.1 else g[2] if q>.68-b*.1 else g[0]
                if y+1<Ht and L[y+1][x]<0: c='#b79c72'
            p[x,y]=H(c)
    d=ImageDraw.Draw(im)
    path=catmull(NODES)
    for x,y in path: d.ellipse((x-3,y-2,x+3,y+3),fill=H('#8a6d55'))
    for x,y in path: d.ellipse((x-2.5,y-2.5,x+2.5,y+1.5),fill=H('#f3dfae'))
    items=[]
    def put(s,x,y): items.append((y,x,s))
    put(house(),44,146); put(house(),80,136); put(castle(),240,158)
    put(peak(46,42,False,2),328,118); put(peak(62,58,True,5),410,128); put(peak(38,32,False,8),350,82); put(peak(30,26,False,3),310,98)
    put(tower(),448,216)
    r=random.Random(12); used=[(44,142),(80,132),(240,140),(240,158),(328,105),(410,112),(350,72),(448,205),(310,90)]
    tries=0
    while tries<2600 and len(items)<78:
        tries+=1; x,y=r.randint(10,468),r.randint(30,258)
        if L[y][x]<.16: continue
        if min(math.hypot(x-a,y-b) for a,b in path)<13: continue
        if min(math.hypot(x-a,(y-b)*1.2) for a,b in used)<(26 if len(used)<10 else 10) and min(math.hypot(x-a,y-b) for a,b in used[:9])<27: continue
        if used[9:] and min(math.hypot(x-a,y-b) for a,b in used[9:])<9: continue
        if any(abs(x-a)<20 and -4<y-b<34 for a,b in NODES): continue
        if abs(x-130)<32 and 118<y<170: continue
        if 300<x<405 and r.random()<.75: continue
        used.append((x,y)); put(tree(0 if x>150 else r.choice((0,1,1))),x,y)
    for y,x,s in sorted(items,key=lambda t:t[0]):
        d.ellipse((x-s.width//3,y-3,x+s.width//3,y+1),fill=H('#3c6f62') if not 306<x<404 else H('#8a665f'))
        im.alpha_composite(s,(int(x-s.width//2),int(y-s.height+1)))
    return im

def battle(trees=True):
    W,Ht=360,120; im=Image.new('RGBA',(W,Ht)); p=im.load()
    sky=['#16303a','#1f4650','#33646a','#5b8c86','#c99a86','#f0b79a']; r=random.Random(2)
    for y in range(Ht):
        for x in range(W):
            t=y/78*(len(sky)-1); i=int(t); f=t-i
            if f>BAYER[y%4][x%4]/16+.03: i+=1
            p[x,y]=H(sky[min(i,len(sky)-1)])
    d=ImageDraw.Draw(im)
    for _ in range(46): d.point((r.randint(0,W-1),r.randint(0,34)),fill=H(r.choice(('#f1f0df','#a8dadc','#f8e192'))))
    d.ellipse((164,10,188,34),fill=H('#f8e192')); d.ellipse((168,17,172,21),fill=H('#dcc276')); d.ellipse((177,24,182,28),fill=H('#dcc276')); d.ellipse((177,14,179,16),fill=H('#dcc276'))
    def ridge(base,amp,col,seed,lit):
        n=noise(seed,34); m=noise(seed+1,9)
        for x in range(W):
            t=int(base-amp*n(x,0)-amp*.3*m(x,0))
            for y in range(t,96): p[x,y]=H(col)
            p[x,t]=H(lit)
    ridge(80,34,'#4a7078',4,'#7da3a0'); ridge(86,22,'#2f545c',11,'#4f7d80')
    g=noise(21,8)
    for y in range(86,Ht):
        for x in range(W):
            v=g(x,y)+BAYER[y%4][x%4]/40
            c='#88cca6' if y==86 else '#5fae80' if y<90 else '#6b4d45' if y>103 else '#4a9372' if v>.5 else '#3f8468'
            if y>103: c='#7d5b4e' if v>.72 else '#5c423d' if v<.4 else '#6b4d45'
            if y==104 or (y==105 and (x*7)%5<2): c='#33695a'
            p[x,y]=H(c)
    for x in range(0,W,3):
        if r.random()<.45: h=r.randint(1,3); d.line((x,86-h,x,86),fill=H('#88cca6'))
    for x in (22,46,338) if trees else (): im.alpha_composite(tree(0),(x-8,65))
    return im

if __name__=='__main__':
    o=OUT_DIR
    A={'map':worldmap(),'battle':battle(),'snail':snail(),'snail-beaten':snail(True)}
    P={'#':OUT,'y':H('#f8e192'),'o':H('#d1b565'),'w':H('#fff6d2'),'m':H('#88cca6'),'g':H('#5a9f7c'),'l':H('#c4ecd2'),'a':H('#a8dadc'),'b':H('#6ba3aa'),'r':H('#f28b82'),'d':H('#b95d5c'),'p':H('#ffc9bd'),'s':H('#2c505b'),'t':H('#5b8791')}
    G={
'star':['.....##.....','....#yy#....','....#yy#....','#####yy#####','#wyyyyyyyyo#','.#wyyyyyyo#.','..#yyyyyo#..','..#yyyyyo#..','.#yyyooyyo#.','.#yoo##ooy#.','.###....###.'],
'gem':['...######...','..#llmmmm#..','.#llmmmmgg#.','#llmmmmmmgg#','#lmmmmmmggg#','.#mmmmmggg#.','..#mmmggg#..','...#mmgg#...','....#gg#....','.....##.....'],
'table':['................','.##############.','.#aaaaaaaaaaaa#.','.#aaaaaaaaaaaa#.','.##############.','.#yyy#bbbbbbbb#.','.#yyy#bbbbbbbb#.','.##############.','.#yyy#bbbbbbbb#.','.#yyy#bbbbbbbb#.','.##############.','.#yyy#bbbbbbbb#.','.#yyy#bbbbbbbb#.','.##############.','................','................'],
'key':['................','...#####........','..#wyyyo#.......','.#wyyyyyo#......','.#yy###yo#......','.#yy#.#yo#......','.#yy###yo#......','.#yyyyyyo#......','..#yyyyyyo#.....','...######yo#....','........#yyo#...','.........#yyo##.','..........#yyyo#','.........#yo#o#.','..........##.#..','................'],
'link':['................','..######........','.#rrrrrr#.......','#rpp##rrr#......','#rp#..#rr#......','#rr#..#rr######.','#rr#..##rrmmmmm#','#rrr##rrrml###m#','.#rrrrrr#mm#.#mm','..#######mm#.#mm','......#mm##..#mg','......#mmm###mgg','.......#mmmmggg#','........######..','................','................'],
    }
    G['star-off']=[x.translate(str.maketrans('ywo','sss')) for x in G['star']]
    G['gem-fail']=[x.translate(str.maketrans('lmg','prd')) for x in G['gem']]
    for k,rows in G.items():
        i=new(max(map(len,rows)),len(rows))
        for y,row in enumerate(rows):
            for x,c in enumerate(row):
                if c!='.': i.putpixel((x,y),P[c])
        A[k]=i
    for m in('idle','happy','worried'): A['hati-'+m]=hati(m)
    for k,im in A.items(): im.save(o+k+'.png')
    S=Image.new('RGB',(1440,1290),(23,40,47))
    S.paste(A['map'].resize((1440,810),0),(0,0))
    b=A['battle'].copy(); b.alpha_composite(A['hati-worried'],(96,52)); b.alpha_composite(A['snail'],(190,-4+0) if False else (196,0))
    S.paste(b.resize((1080,360),0),(0,820))
    x=1090
    for k in('hati-idle','hati-happy'): t=A[k].resize((150,138),0); S.paste(t,(x,820),t); x+=165
    t=A['snail-beaten'].resize((308,208),0); S.paste(t,(1100,970),t)
    x=0
    for k in G: t=A[k].resize((A[k].width*6,A[k].height*6),0); S.paste(t,(x,1184),t); x+=t.width+20
    S.save(o+'sheet.png')
