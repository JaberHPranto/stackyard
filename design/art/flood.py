from art import *
def posts(d,x0,n,y0,y1):
    for i in range(n):
        x=x0+i*7; t=y0+(i*5)%7
        d.rounded_rectangle((x,t,x+7,y1),2,fill=H('#8a5a45'),outline=OUT); d.line((x+2,t+3,x+2,y1-3),fill=H('#b88762')); d.point((x+4,t+12),fill=H('#5c3c30')); d.point((x+4,t+13),fill=H('#5c3c30'))
def flood():
    im=new(360,120); p=im.load(); n=noise(31,13)
    def top(x):
        t=(x-176)/184
        return 40-24*math.exp(-((x-222)/34)**2)+5*math.sin(x/11)+2*math.sin(x/4.3)+t*10
    for x in range(176,360):
        t=int(top(x))
        for y in range(max(0,t),104):
            k=y-t; b=BAYER[y%4][x%4]/3
            c='#f1f0df' if k<2 else '#c9ecec' if k<4+b/3 else '#6fb3b5' if k<13+b else '#4f93a0' if k<32+b else '#357786' if k<54+b else '#285f6d'
            band=(y+int(6*math.sin(x/13)))%14
            if k>10 and band==0 and n(x,y)>.45: c='#8fcfd0'
            p[x,y]=H(c)
    d=ImageDraw.Draw(im)
    # curling crest reaching over the wall
    for cx,cy,r in((200,24,15),(190,29,12),(181,37,9),(176,45,6)):
        d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=H('#4f93a0')); 
    for cx,cy,r in((200,24,15),(190,29,12),(181,37,9),(176,45,6)): d.arc((cx-r,cy-r,cx+r,cy+r),150,300,fill=H('#f1f0df'),width=3)
    for cx,cy,r in((196,30,8),(187,35,6)): d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=H('#6fb3b5'))
    r=random.Random(7)
    for _ in range(26):
        x,y=r.randint(160,214),r.randint(2,34); d.rectangle((x,y,x+1,y+1),fill=H(r.choice(('#f1f0df','#c9ecec'))))
    im=outline(im); d=ImageDraw.Draw(im)
    # face
    for ex in(238,272):
        d.ellipse((ex-9,46,ex+9,64),fill=H('#f1f0df'),outline=OUT); d.rectangle((ex-7,54,ex-2,59),fill=OUT); d.point((ex-6,55),fill=H('#ffffff'))
    d.polygon([(226,42),(248,51),(248,55),(226,47)],fill=OUT); d.polygon([(284,42),(262,51),(262,55),(284,47)],fill=OUT)
    d.rounded_rectangle((232,72,280,88),5,fill=H('#143a45'),outline=OUT)
    for x in range(235,270,8): d.polygon([(x,73),(x+6,73),(x+3,78)],fill=H('#f1f0df')); d.polygon([(x+3,87),(x+9,87),(x+6,82)],fill=H('#c9ecec'))
    posts(d,172,2,44,103)
    for x,y in((169,70),(168,84),(170,95)): d.rectangle((x,y,x+2,y+1),fill=H('#a8dadc')); d.point((x+1,y+2),fill=H('#6fb3b5'))
    return im
def beaten():
    im=new(360,120); p=im.load(); d=ImageDraw.Draw(im)
    for x in range(190,360):
        t=90+round(1.2*math.sin(x/9))
        for y in range(t,104):
            k=y-t; p[x,y]=H('#c9ecec' if k==0 else '#6fb3b5' if k<4 else '#4f93a0' if k<9+BAYER[y%4][x%4]/5 else '#357786')
    for x,y in((215,95),(262,98),(310,94),(338,99)): d.line((x,y,x+9,y),fill=H('#8fcfd0'))
    b=new(360,120); e=ImageDraw.Draw(b)
    shade_ell(b,(248,62,290,96),H('#4f93a0'),H('#357786'),H('#8fcfd0')); e.polygon([(262,66),(271,50),(276,66)],fill=H('#4f93a0')); e.line((266,60,271,51),fill=H('#8fcfd0'),width=2)
    b=outline(b); e=ImageDraw.Draw(b)
    for ex in(260,276):
        for k in range(5): e.point((ex-2+k,74+k),fill=OUT); e.point((ex+2-k,74+k),fill=OUT)
    e.arc((262,83,274,91),180,360,fill=OUT); 
    im.alpha_composite(b); d=ImageDraw.Draw(im); posts(d,176,2,58,103); return im
if __name__=='__main__':
    o=OUT_DIR; flood().save(o+'flood.png'); beaten().save(o+'flood-beaten.png'); Z=Image.new('RGB',(1080,740))
    for i,(f,c,cx) in enumerate(((flood(),'brace',104),(beaten(),'win',96))):
        b=battle(); b.alpha_composite(f); b.alpha_composite(Image.open(o+f'c-{c}.png').convert('RGBA'),(cx,30)); Z.paste(b.resize((1080,360),0).convert('RGB'),(0,i*370))
    Z.save(o+'fsheet.png')
