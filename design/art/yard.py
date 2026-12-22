from riv import *
OUTD=OUT_DIR
def pile(d,cx,base,rows,r=5):
    for j in range(rows):
        n=rows-j; y=base-r-j*(2*r-1)
        for i in range(n):
            x=cx-(n-1)*r+i*2*r
            d.ellipse((x-r,y-r,x+r,y+r),fill=H('#e3bd8c'),outline=OUT); d.ellipse((x-r+2,y-r+2,x+r-2,y+r-2),outline=H('#c4935f')); d.point((x,y),fill=H('#8a5a45'))
            d.line((x-3,y+r-1,x+2,y+r-1),fill=H('#a8714e'))
def planks(d,x0,x1,base,n,h=7):
    for i in range(n):
        y=base-(i+1)*h; a=x0+(i%2)*4; b=x1-((i+1)%2)*4
        c,l=(('#b88762','#dcb189'),('#a8714e','#cf9a6c'),('#c99468','#ecd2a8'))[i%3]
        d.rectangle((a,y,b,y+h),fill=H(c),outline=OUT); d.line((a+2,y+2,b-3,y+2),fill=H(l))
        for x in(a+7,b-8): d.rectangle((x,y+3,x+1,y+4),fill=H('#f8e192'))
def yard():
    b=battle(False); im=Image.new('RGBA',(360,200),H('#16303a')); d=ImageDraw.Draw(im); r=random.Random(9)
    for _ in range(70): d.point((r.randint(0,359),r.randint(0,82)),fill=H(r.choice(('#f1f0df','#a8dadc','#f8e192'))))
    im.paste(b,(0,80)); d=ImageDraw.Draw(im); G=180
    p=im.load(); n=noise(13,8)
    for x in range(360):
        for y in range(176,200):
            v=n(x,y)+BAYER[y%4][x%4]/40
            c='#88cca6' if y==176 else '#5fae80' if y<179 else '#c7a075' if v>.62 else '#a9815d' if v<.38 else '#b89068'
            p[x,y]=H(c)
    for x,y in((14,177),(344,178),(326,177)): im.alpha_composite(tree(0),(x-8,y-22))
    # fence
    for x in range(0,360,18): d.rectangle((x,168,x+3,178),fill=H('#6b4a3f'),outline=OUT)
    d.rectangle((0,171,359,173),fill=H('#8a5a45')); d.line((0,171,359,171),fill=H('#b07c5c'))
    pile(d,60,190,5); pile(d,304,190,4); planks(d,158,240,194,8); planks(d,104,146,196,3); planks(d,250,280,196,2)
    im.alpha_composite(Image.open(OUTD+'c-build.png').convert('RGBA'),(161,69)); im.alpha_composite(S['idle'].crop((0,0,1,1)),(0,0))
    return im
def head():
    im=S['idle'].crop((24,0,62,43)); return im
if __name__=='__main__':
    yard().save(OUTD+'yard2.png'); head().save(OUTD+'chip-head.png')
    for k,v in S.items(): print(k,v.getbbox())
    G=Image.new('RGB',(4*74*8,2*70*8),(0,255,0))
    for i,v in enumerate(S.values()): t=v.resize((74*8,70*8),0); G.paste(t,(i%4*592,i//4*560),t)
    G.save(OUTD+'chip-reference.png')
    P=Image.new('RGB',(1300,620),(18,36,43)); P.paste(yard().resize((1080,600),0),(10,10)); t=head().resize((152,172),0); P.paste(t,(1110,20),t); P.save(OUTD+'ysheet.png')
