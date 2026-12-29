# python ver.py saida.jpg largura arquivos...  -> folha de contato
import sys,os
from PIL import Image,ImageDraw
out=sys.argv[1]; W=int(sys.argv[2]); fs=[f for f in sys.argv[3:] if os.path.exists(f)]
ims=[]
for f in fs:
    i=Image.open(f).convert('RGBA'); b=Image.new('RGBA',i.size,(255,255,255,255)); b.alpha_composite(i); i=b.convert('RGB'); i=i.resize((W,int(i.height*W/i.width)),Image.LANCZOS); d=ImageDraw.Draw(i); d.rectangle((0,0,8*len(os.path.basename(f)),14),fill=(0,0,0)); d.text((2,1),os.path.basename(f)[:-4],fill=(255,255,0)); ims.append(i)
n=max(1,min(len(ims),int(os.environ.get('COL','5')))); L=[ims[i:i+n] for i in range(0,len(ims),n)]
H=sum(max(i.height for i in l) for l in L); c=Image.new('RGB',(W*n,H),(90,90,90)); y=0
for l in L:
    for k,i in enumerate(l): c.paste(i,(k*W,y))
    y+=max(i.height for i in l)
c.save(out,quality=84); print(out,c.size,len(ims))
