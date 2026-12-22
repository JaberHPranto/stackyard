from PIL import Image
import numpy as np
from pathlib import Path
HERE=Path(__file__).parent; OUT_DIR=str(HERE/'out')+'/'; (HERE/'out').mkdir(exist_ok=True)
im=Image.open(HERE/'source/chip-sheet.jpg').convert('RGB'); a=np.asarray(im).astype(float); H,W=a.shape[:2]
P=W/320
def phase(ax):
    g=np.abs(np.diff(a,axis=ax)).sum(2).sum(1-ax); i=np.arange(len(g))+1
    return (np.angle(np.sum(g*np.exp(2j*np.pi*i/P)))/(2*np.pi)*P)%P
px,py=phase(1),phase(0); print('P',P,'phase',px,py)
nx=int((W-px)/P)+1; ny=int((H-py)/P)+1
o=np.zeros((ny+1,nx+1,3)); fg=np.zeros((ny+1,nx+1),bool)
for j in range(ny+1):
    for i in range(nx+1):
        x0,x1=px+(i-1)*P,px+i*P; y0,y1=py+(j-1)*P,py+j*P
        xs=[x for x in range(max(0,int(x0)),min(W,int(x1)+1)) if x0+.55<=x+.5<=x1-.55]; ys=[y for y in range(max(0,int(y0)),min(H,int(y1)+1)) if y0+.55<=y+.5<=y1-.55]
        if not xs or not ys: continue
        B=a[np.ix_(ys,xs)].reshape(-1,3); ex=B[:,1]-np.maximum(B[:,0],B[:,2]); solid=ex<70
        if solid.mean()>=.5:
            fg[j,i]=True; o[j,i]=np.median(B[solid&(ex<np.median(ex[solid])+15)],axis=0)
r,g,b=o[...,0].copy(),o[...,1].copy(),o[...,2].copy(); lum=.3*r+.59*g+.11*b
dark=fg&(np.maximum(r,b)<62)&(g<85); o[dark]=(16,24,29)
teal=fg&~dark&(g>np.maximum(r,b)+8); o[...,1]=np.where(teal,np.maximum(r,b)+4,g); o[dark]=(16,24,29)
px_=o[fg]
# palette via kmeans
rng=np.random.default_rng(1); K=30; C=px_[rng.choice(len(px_),1)]
for _ in range(K-1):
    d=((px_[:,None]-C[None])**2).sum(2).min(1); C=np.vstack([C,px_[rng.choice(len(px_),p=d/d.sum())]])
for _ in range(40):
    l=((px_[:,None]-C[None])**2).sum(2).argmin(1); C=np.array([px_[l==k].mean(0) if (l==k).any() else C[k] for k in range(K)])
l=((px_[:,None]-C[None])**2).sum(2).argmin(1); q=np.zeros_like(o); q[fg]=C[l].round()
rgba=np.dstack([q,fg*255]).astype(np.uint8); S=Image.fromarray(rgba,'RGBA')
col=[(29,377),(401,722),(775,1087),(1148,1492)]; row=[(0,315),(323,636)]
names=['idle','teach','think','build','brace','worry','win','sleep']; out={}
for n,k in enumerate(names):
    c=col[n%4]; w=row[n//4]
    box=(int((c[0]-px)/P)-1 if c[0]>5 else 0,max(0,int((w[0]-py)/P)),min(S.width,int((c[1]-px)/P)+3),min(S.height,int((w[1]-py)/P)+2))
    s=S.crop(box); A=np.asarray(s).copy()
    # drop isolated single specks
    al=A[...,3]>0; pad=np.pad(al,1); nb=sum(np.roll(np.roll(pad,dy,0),dx,1) for dy in(-1,0,1) for dx in(-1,0,1) if dx or dy)[1:-1,1:-1]
    A[al&(nb==0)]=0; s=Image.fromarray(A,'RGBA'); bb=s.getbbox(); s=s.crop(bb); print(k,s.size)
    T=Image.new('RGBA',(80,70),(0,0,0,0)); T.paste(s,(2,70-s.height))
    if k=='worry':
        for y in range(0,26):
            for x in range(57,80): T.putpixel((x,y),(0,0,0,0))
        for x,y in((59,13),(63,17)):
            for dx,dy,c in((0,0,'a8dadc'),(0,1,'a8dadc'),(1,1,'f4fbfa'),(0,2,'7dbcc4'),(1,2,'a8dadc')): T.putpixel((x+dx,y+dy),tuple(int(c[i:i+2],16) for i in(0,2,4))+(255,))
    out[k]=T; T.save(OUT_DIR+f'c-{k}.png')
h=out['idle'].crop((20,0,64,44)); h.save(OUT_DIR+'c-head.png'); print('head',h.getbbox())
ic=Image.new('RGBA',(48,48),(168,218,220,255)); ic.alpha_composite(out['idle'].crop((19,0,65,46)),(0,2)); ic.save(OUT_DIR+'c-icon.png')
Z=Image.new('RGB',(4*80*5,2*70*5+340),(70,110,125))
for n,k in enumerate(names): t=out[k].resize((400,350),0); Z.paste(t,(n%4*400,n//4*350),t)
t=h.resize((h.width*7,h.height*7),0); Z.paste(t,(10,720),t); Z.paste(ic.resize((288,288),0).convert('RGB'),(400,730)); Z.save(OUT_DIR+'csheet.png')
