# junta papel, faixa, pergaminho e enfeites pintados num pacote só (base.json)
import cv2,json,base64,os,sys
import numpy as np
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; IA=B+'pintura/'; o={}
b64=lambda a,ext,q:base64.b64encode(cv2.imencode(ext,a,q)[1].tobytes()).decode()
p=cv2.imread(IA+'arte/f_papel.png'); h,w=p.shape[:2]; p=p[int(h*.006):int(h*.99),int(w*.012):int(w*.985)]; p=cv2.resize(p,(720,1280),interpolation=cv2.INTER_CUBIC).astype(np.float32)
# papel um pouco mais encorpado (creme quente) para o texto e a pintura se destacarem
p=np.clip(p*np.array([.90,.955,.985]),0,255); g=np.random.RandomState(3).normal(0,1.1,(1280,720,1)); p=np.clip(p+cv2.GaussianBlur(g,(0,0),.7)[...,None]*1.6,0,255).astype(np.uint8); o['papel']='data:image/jpeg;base64,'+b64(p,'.jpg',[cv2.IMWRITE_JPEG_QUALITY,88])
def fig(k,maxw):
    f=IA+f'fig/{k}.png'
    if not os.path.exists(f): print('falta',k); return None
    a=cv2.imread(f,cv2.IMREAD_UNCHANGED); e=min(1,maxw/a.shape[1]); a=cv2.resize(a,(int(a.shape[1]*e),int(a.shape[0]*e)),interpolation=cv2.INTER_AREA) if e<1 else a; return b64(a,'.webp',[cv2.IMWRITE_WEBP_QUALITY,90])
o['faixa']=fig('ui.faixa',760); o['pergaminho']=fig('ui.pergaminho',760); o['fx']={}
# floco de neve: metade de baixo espelhada (a de cima veio com uma chama)
_f=cv2.imread(IA+'fig/fx.chama.png',cv2.IMREAD_UNCHANGED)
if _f is not None:
    c=int(_f.shape[0]*.578); m=_f[c:]; cv2.imwrite(IA+'fig/fx.floco2.png',np.vstack([m[::-1],m]))
for k in ['estrela','borboleta1','borboleta2','folha','folha_seca','petala','coracao','nota','floco2','passaro','nuvem']:
    v=fig('fx.'+k,130)
    if v: o['fx'][k.replace('floco2','floco')]=v
json.dump(o,open(B+'motor/base.json','w')); print({k:(len(v)//1024 if isinstance(v,str) else list(v)) for k,v in o.items() if v})
