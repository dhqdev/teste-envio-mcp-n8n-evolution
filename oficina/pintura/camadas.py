# cenario pintado -> fundo/<k>.webp + fundo/<k>_m.png (R profundidade, G agua/ceu que ondula, B folhas/fogo que balanca) + fundo/<k>.json
import sys,json,os,glob
import numpy as np, cv2, onnxruntime as ort
from scipy import ndimage as nd
D=os.path.dirname(os.path.abspath(__file__)); so=ort.SessionOptions(); so.intra_op_num_threads=2
S=None
def prof(a):
    global S
    if S is None: S=ort.InferenceSession(D+'/det/prof.onnx',so,providers=['CPUExecutionProvider'])
    h,w=a.shape[:2]; W=378; H=int(round(h/w*W/14))*14; x=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; x=((x-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
    d=S.run(None,{S.get_inputs()[0].name:x})[0].squeeze(); lo,hi=np.percentile(d,1),np.percentile(d,99); return np.clip((d-lo)/(hi-lo+1e-6),0,1)
AGUA=json.load(open(D+'/agua.json')) if os.path.exists(D+'/agua.json') else {}
def faz(k):
    a=cv2.cvtColor(cv2.imread(f'{D}/arte/f_{k}.png'),cv2.COLOR_BGR2RGB); h,w=a.shape[:2]
    # tira a beirada de papel branco que as vezes sobra (corta igual dos quatro lados)
    m=0
    for q in range(4,34,3):
        b=np.concatenate([a[q-3:q].reshape(-1,3),a[-q:-q+3 if q>3 else None].reshape(-1,3),a[:,q-3:q].reshape(-1,3),a[:,-q:-q+3 if q>3 else None].reshape(-1,3)]); cl=((b.min(1)>222)&(b.max(1)-b.min(1)<28)).mean()
        if cl>.22: m=q+3
    if m: a=cv2.resize(a[int(m*h/w):h-int(m*h/w),m:w-m],(w,h),interpolation=cv2.INTER_LANCZOS4)
    d=prof(a); mw,mh=160,int(160*h/w)
    dm=cv2.GaussianBlur(cv2.resize(d,(mw,mh),interpolation=cv2.INTER_AREA),(0,0),1.6)
    s=cv2.resize(a,(mw,mh),interpolation=cv2.INTER_AREA); hsv=cv2.cvtColor(s,cv2.COLOR_RGB2HSV).astype(int); H_,S_,V_=hsv[...,0]*2,hsv[...,1]/255,hsv[...,2]/255
    folha=((H_>62)&(H_<165)&(S_>.22)&(V_>.12)).astype(np.float32); fogo=((H_<56)&(S_>.5)&(V_>.93)).astype(np.float32)
    azul=((H_>165)&(H_<262)&(S_>.13)).astype(np.float32); y=np.linspace(0,1,mh)[:,None]
    ag=AGUA.get(k); agua=np.zeros_like(azul)
    if ag: agua=azul*((y>ag[0])&(y<ag[1])) if not(len(ag)>2 and ag[2]) else ((y>ag[0])&(y<ag[1]))*np.ones_like(azul)
    ceu=((dm<.1)&(y<.62)).astype(np.float32)*(1-(agua>0))
    G=np.where(agua>0,.55+.45*agua,ceu*.45); G=cv2.GaussianBlur(G.astype(np.float32),(0,0),2.2)
    chao=(y>.72)&(folha>0); B=np.where(fogo>0,1.0,folha*.5*np.where(chao,.35,1)); B=cv2.GaussianBlur(B.astype(np.float32),(0,0),1.6)
    cv2.imwrite(f'{D}/fundo/{k}_m.png',(np.dstack([B,G,dm])*255).clip(0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
    # luzes quentes que piscam (velas, tochas, janelas): manchas pequenas muito claras e amareladas
    g=cv2.GaussianBlur(a,(0,0),3).astype(int); quente=((g[...,0]>236)&(g[...,1]>176)&(g[...,2]<g[...,0]-34)).astype(np.uint8); n,lb,st,ce=cv2.connectedComponentsWithStats(quente); L=[]
    for q in range(1,n):
        ar=st[q][4]
        if 30<ar<w*h*.02: L.append([round(ce[q][0]/w,3),round(ce[q][1]/h,3),round(float(np.sqrt(ar))/w,3)])
    L=sorted(L,key=lambda z:-z[2])[:9]
    amb=[int(v) for v in np.median(a[int(h*.45):int(h*.95)].reshape(-1,3),0)]; brilho=float(cv2.cvtColor(a[int(h*.4):int(h*.9)],cv2.COLOR_RGB2GRAY).mean()/255)
    # profundidade do chao onde os personagens pisam
    cv2.imwrite(f'{D}/fundo/{k}.webp',cv2.cvtColor(a,cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,80])
    j=dict(k=k,luzes=L,amb=amb,brilho=round(brilho,3),borda=m); json.dump(j,open(f'{D}/fundo/{k}.json','w')); print(k,os.path.getsize(f'{D}/fundo/{k}.webp')//1024,'KB mapa',os.path.getsize(f'{D}/fundo/{k}_m.png')//1024,'KB borda',m,'luzes',len(L),'amb',amb,round(brilho,2))
    return a,dm,G,B
if __name__=='__main__':
    al=sys.argv[1:] or [os.path.basename(f)[2:-4] for f in sorted(glob.glob(D+'/arte/f_*.png'))]
    for k in al:
        a,dm,G,B=faz(k)
        if os.environ.get('VER'):
            r=lambda z:cv2.resize((z*255).clip(0,255).astype(np.uint8),(320,568)); v=np.hstack([cv2.resize(a,(320,568)),*[cv2.cvtColor(r(z),cv2.COLOR_GRAY2RGB) for z in(dm,G,B)]]); cv2.imwrite(f'{D}/ver_{k}.jpg',v[...,::-1])
