from art import *
W,HH=74,70
OX,OY=10,8
B,D,L=H('#a8714e'),H('#7a4c39'),H('#cf9a6c')
CR=H('#ecd2a8'); INK=H('#1b252c'); TE,TD=H('#4f93a0'),H('#376f7c')
Y,YD,YL=H('#f8e192'),H('#d1a94f'),H('#fff6d2')
q=lambda *a:tuple(v+(OX if i%2==0 else OY) for i,v in enumerate(a))
def pose(arm='rest',eye='open',hat=True,glasses=False,prop=None,brow=False,lean=0):
    im=new(W,HH); d=ImageDraw.Draw(im)
    # paddle tail
    d.ellipse(q(-4,42,19,56),fill=H('#6b4436'))
    for x in range(-4,20,4):
        d.line(q(x,43,x+8,56),fill=H('#543428')); d.line(q(x+8,43,x,56),fill=H('#543428'))
    p=im.load()
    for y in range(HH):
        for x in range(W):
            u,v=(x-OX-7.5)/11.6,(y-OY-49)/7.1
            if x<OX+20 and u*u+v*v>1: p[x,y]=(0,0,0,0)
    d.line(q(2,44,11,43),fill=H('#8a5a45'))
    # far arm
    if arm in('push','up2'): d.line(q(34,36,46,33 if arm=='push' else 24),fill=D,width=5)
    # body
    shade_ell(im,q(14,25,42,57),B,D,L); shade_ell(im,q(25,29,42,54),CR,H('#cda97c'),CR)
    # overalls
    d2=im.load()
    for y in range(41,58):
        for x in range(13,44):
            X,Yy=x+OX,y+OY
            if d2[X,Yy][3] and x>=14: d2[X,Yy]=TD if (y>53 or x<18) else TE
    d.rectangle(q(28,37,38,42),fill=TE); d.line(q(28,37,38,37),fill=H('#7fbcc4')); d.line(q(27,37,22,29),fill=TE,width=2)
    d.rectangle(q(28,38,29,39),fill=Y); d.rectangle(q(37,38,38,39),fill=Y)
    # feet
    for x in(19,31): d.rectangle(q(x,56,x+9,59),fill=D); d.line(q(x,56,x+8,56),fill=B)
    # head
    d.ellipse(q(17,4,25,12),fill=D); d.ellipse(q(19,6,23,10),fill=H('#e9a9a4'))
    shade_ell(im,q(17,5,45,31),B,D,L)
    shade_ell(im,q(31,17,49,30),CR,H('#cda97c'),H('#fbe9c8'))
    d.rectangle(q(42,28,47,33),fill=H('#ffffff')); d.line(q(44,28,44,33),fill=H('#c9ced0'));
    d.line(q(37,27,42,28),fill=D)
    d.rectangle(q(44,16,49,19),fill=INK); d.point(q(45,16),fill=H('#8b8f92'))
    d.rectangle(q(30,20,33,22),fill=H('#ee9c8a'))
    x=37
    if eye=='open': d.rectangle(q(x,11,x+1,15),fill=INK); d.point(q(x,11),fill=H('#ffffff'))
    if eye=='up': d.rectangle(q(x,10,x+1,14),fill=INK); d.point(q(x+1,10),fill=H('#ffffff'))
    if eye=='happy': d.line(q(x-2,14,x,12),fill=INK); d.line(q(x,12,x+2,14),fill=INK)
    if eye=='closed': d.line(q(x-2,13,x-1,14),fill=INK); d.line(q(x-1,14,x+1,14),fill=INK); d.point(q(x+2,13),fill=INK)
    if eye=='worry': d.rectangle(q(x,12,x+1,15),fill=INK); d.point(q(x,12),fill=H('#ffffff')); d.line(q(x-3,10,x,9),fill=D)
    if brow: d.line(q(x-2,8,x+2,10),fill=INK)
    if glasses: d.rectangle(q(33,9,41,17),outline=H('#a8dadc')); d.line(q(25,11,33,11),fill=H('#a8dadc'))
    if hat:
        d.pieslice(q(17,-6,41,16),180,360,fill=Y); d.rectangle(q(16,5,45,7),fill=Y); d.line(q(16,7,45,7),fill=YD); d.rectangle(q(27,-7,30,4),fill=YL); d.line(q(38,0,40,4),fill=YD)
        d.rectangle(q(22,1,23,2),fill=YD); d.rectangle(q(35,1,36,2),fill=YD)
    # near arm + props
    hand={'rest':(35,46),'point':(48,34),'swing':(52,38),'chin':(43,33),'up':(47,24),'push':(50,38),'up2':(50,24),'lap':(38,47)}[arm]
    if prop=='pointer': d.line(q(hand[0]+1,hand[1],hand[0]+9,hand[1]-17),fill=H('#8a6d55'),width=2); d.rectangle(q(hand[0]+8,hand[1]-20,hand[0]+10,hand[1]-17),fill=H('#f28b82'))
    if prop=='hammer':
        a,b=hand; d.line(q(a-1,b+4,a+6,b-15),fill=H('#c79a6a'),width=3); d.rectangle(q(a+1,b-22,a+11,b-15),fill=H('#9fb4b8')); d.rectangle(q(a+1,b-22,a+11,b-20),fill=H('#dbe6e4'))
    if prop=='log':
        d.rounded_rectangle(q(50,18,56,59),2,fill=H('#8a5a45')); d.line(q(52,20,52,57),fill=H('#b07c5c'));
        for a,b in((59,24),(61,34),(59,46)): d.ellipse(q(a,b,a+2,b+3),fill=H('#a8dadc'))
    if prop=='star':
        G=['.....y.....','....yyy....','....yyy....','yyyyyyyyyyy','.ywyyyyyyo.','..yyyyyyo..','..yyyyyyo..','.yyyyyyyyo.','.yyo...ooy.']
        for j,row in enumerate(G):
            for i,c in enumerate(row):
                if c!='.': im.putpixel(q(46+i,10+j),{'y':Y,'w':YL,'o':H('#d1b565')}[c])
    d.line(q(27,34,(27+hand[0])//2,(36+hand[1])//2+2),fill=B,width=6); d.line(q((27+hand[0])//2,(36+hand[1])//2+2,*hand),fill=B,width=6)
    d.ellipse(q(hand[0]-3,hand[1]-3,hand[0]+2,hand[1]+3),fill=D)
    d.line(q(25,37,(27+hand[0])//2-1,(36+hand[1])//2+5),fill=D)
    o=outline(im); d=ImageDraw.Draw(o)
    if prop=='ask':
        for x,y in((52,-2),(53,-3),(54,-3),(55,-3),(56,-2),(56,-1),(55,0),(54,1),(54,2),(54,4)): d.rectangle(q(x,y,x+1,y),fill=Y)
    if prop=='zzz':
        for x,y,s in((50,4,4),(56,-4,5)):
            c=H('#a8dadc'); d.line(q(x,y,x+s,y),fill=c); d.line(q(x+s,y,x,y+s),fill=c); d.line(q(x,y+s,x+s,y+s),fill=c)
    if prop=='sweat': d.rectangle(q(49,6,50,8),fill=H('#a8dadc')); d.rectangle(q(53,10,54,12),fill=H('#a8dadc'))
    return o
S={'idle':pose(),'teach':pose('point',glasses=True,prop='pointer'),'think':pose('chin',eye='up',prop='ask'),'build':pose('swing',prop='hammer',brow=True),
'brace':pose('push',brow=True,prop='log'),'worry':pose('chin',eye='worry',prop='sweat'),'win':pose('up2',eye='happy',prop='star'),'sleep':pose('lap',eye='closed',prop='zzz')}
def hero():
    b=battle(False); im=Image.new('RGBA',(360,200),H('#16303a')); d=ImageDraw.Draw(im); r=random.Random(9)
    for _ in range(70): d.point((r.randint(0,359),r.randint(0,82)),fill=H(r.choice(('#f1f0df','#a8dadc','#f8e192'))))
    im.paste(b,(0,80)); p=im.load(); n=noise(6,12)
    for x in range(360):
        for y in range(140,200):
            if x<196:
                top=150+round(2.2*math.sin(x/9)+1.4*math.sin(x/4.1+1))
                if y<top: continue
                k=y-top; c='#f1f0df' if k==0 else '#a8dadc' if k<3 else '#4f93a0' if k<14+BAYER[y%4][x%4]/3 else '#2f6f7e' if k<32+BAYER[y%4][x%4]/3 else '#235866'
                if k>5 and k%9==0 and n(x,y)>.6: c='#8fc7cb'
                p[x,y]=H(c)
            elif x>=226:
                g=184
                if y<g: continue
                k=y-g; c='#88cca6' if k==0 else '#5fae80' if k<4 else '#4a9372' if n(x,y)>.45 else '#3f8468'
                p[x,y]=H(c)
    # redraw ridge band behind right valley
    for x in range(226,360):
        for y in range(160,184):
            c='#2f545c' if y<174+BAYER[y%4][x%4]/4 else '#3a6a64'
            p[x,y]=H(c)
    # dam of logs
    for i,y in enumerate(range(138,200,8)):
        x0=190-i*2+(i%2)*3; x1=238+i*3-(i%3)*3
        d.rounded_rectangle((x0,y,x1,y+8),3,fill=H('#8a5a45'),outline=OUT); d.line((x0+3,y+2,x1-9,y+2),fill=H('#b88762'))
        d.ellipse((x1-7,y,x1,y+8),fill=H('#e3bd8c'),outline=OUT); d.point((x1-4,y+4),fill=H('#8a5a45')); d.rectangle((x0+7+(i%2)*9,y+4,x0+8+(i%2)*9,y+5),fill=Y)
    for x,y in((186,146),(181,143),(190,140),(178,149)): d.rectangle((x,y,x+1,y+1),fill=H('#f1f0df'))
    im.alpha_composite(S['build'],(188,71)); im.alpha_composite(house(),(306,162)); im.alpha_composite(house(),(272,163))
    for x in(258,298,340): im.alpha_composite(tree(0),(x,163))
    return im
def icon():
    im=Image.new('RGBA',(48,48),H('#a8dadc')); im.alpha_composite(S['idle'].crop((21,0,69,48)),(0,3)); return im
if __name__=='__main__':
    o=OUT_DIR
    for k,v in S.items(): v.save(o+f'r-{k}.png')
    hero().save(o+'r-hero.png'); icon().save(o+'r-icon.png')
    P=Image.new('RGB',(1500,1420),(18,36,43))
    for i,v in enumerate(S.values()): t=v.resize((W*5,HH*5),0); P.paste(t,(i%4*372,i//4*350),t)
    P.paste(hero().resize((1080,600),0),(10,740)); P.paste(icon().resize((336,336),0),(1120,740)); P.save(o+'rsheet.png')
