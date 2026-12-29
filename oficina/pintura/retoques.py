# retoques à mão em algumas figuras já recortadas (sempre parte da original guardada em fig_orig/)
import cv2,os,shutil,numpy as np,sys
os.makedirs('fig_orig',exist_ok=True)
def abre(k):
    o=f'fig_orig/{k}.png'
    if not os.path.exists(o): shutil.copy(f'fig/{k}.png',o)
    return cv2.imread(o,cv2.IMREAD_UNCHANGED)
def grava(k,a): cv2.imwrite(f'fig/{k}.png',a)
P=lambda *q:np.array(q,np.int32)
def miguel(): # tira a segunda lança, atrás da asa
    a=abre('miguel'); h,w=a.shape[:2]; m=np.zeros((h,w),np.uint8); cv2.fillPoly(m,[P((268,96),(287,96),(286,101),(248,200),(243,204),(233,196),(234,188))],255)
    rgb=cv2.inpaint(a[...,:3],cv2.dilate(m,np.ones((3,3),np.uint8)),5,cv2.INPAINT_TELEA); br=np.full_like(rgb,(246,246,248)); k=cv2.GaussianBlur(m,(0,0),1.2)[...,None]/255.; rgb=(rgb*(1-k*.75)+br*k*.75).astype(np.uint8); a[...,:3]=rgb
    fora=np.zeros((h,w),np.uint8); cv2.fillPoly(fora,[P((255,0),(w,0),(w,90),(294,91),(280,99),(266,107),(262,104))],255); a[...,3]=np.where(fora>0,0,a[...,3]); a[96:204,233:290,3]=np.maximum(a[96:204,233:290,3],m[96:204,233:290]*(fora[96:204,233:290]==0))
    cv2.polylines(a,[P((263,109),(272,104),(282,98),(293,92))],False,(28,20,34,255),2,cv2.LINE_AA); grava('miguel',a)
def discipulos_fogo(): # chamas sem auréola cinza e uma para cada um
    a=abre('discipulos.fogo'); hsv=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV); ch=[]
    for x0,x1,y0,y1 in [(80,138,4,80),(355,448,0,86),(682,740,8,80)]:
        s=hsv[y0:y1,x0:x1,1]; ok=cv2.morphologyEx((s>78).astype(np.uint8),cv2.MORPH_OPEN,np.ones((4,4),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(ok); g=1+int(np.argmax(st[1:,4])); ok=(l==g).astype(np.uint8)
        fecha=cv2.morphologyEx(cv2.copyMakeBorder(ok,20,20,20,20,cv2.BORDER_CONSTANT),cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(25,25)))[20:-20,20:-20]; ok=((ok>0)|((fecha>0)&(s>30))).astype(np.uint8); ct,_=cv2.findContours(ok,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); ct=[max(ct,key=cv2.contourArea)]; ok=np.zeros_like(ok); cv2.drawContours(ok,ct,-1,255,-1)
        a[y0:y1,x0:x1,3]=np.minimum(a[y0:y1,x0:x1,3],cv2.GaussianBlur(ok,(0,0),.8)); ch.append((a[y0:y1,x0:x1].copy(),x0,y0))
    for i,dx,dy in [(0,151,9),(2,-159,15)]:
        f,x0,y0=ch[i]; x=x0+dx; y=y0+dy; hh=min(f.shape[0],100-y) if False else f.shape[0]; d=a[y:y+hh,x:x+f.shape[1]]; k=f[:hh,:,3:]/255.; k=np.where(d[...,3:]>200,k,k); d[...,:3]=(f[:hh,:,:3]*k+d[...,:3]*(1-k)).astype(np.uint8); d[...,3]=np.maximum(d[...,3],f[:hh,:,3])
    grava('discipulos.fogo',a)
def sem_halo(k,claro=165,sat=70): # tira o clarão/disco claro que ficou em volta da figura (para no contorno escuro)
    a=abre(k); h,w=a.shape[:2]; hsv=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV); livre=((a[...,3]<40)|((hsv[...,2]>claro)&(hsv[...,1]<sat))).astype(np.uint8); p=cv2.copyMakeBorder(livre,1,1,1,1,cv2.BORDER_CONSTANT,value=1)
    m=np.zeros((h+4,w+4),np.uint8); cv2.floodFill(p,m,(0,0),2,flags=4); fora=(p[1:-1,1:-1]==2).astype(np.uint8); fora=cv2.dilate(fora,np.ones((3,3),np.uint8)); so=cv2.GaussianBlur(((1-fora)*255).astype(np.uint8),(0,0),.7)
    n,l,st,_=cv2.connectedComponentsWithStats((so>60).astype(np.uint8)); g=1+int(np.argmax(st[1:,4])); so[(l!=g)&(l>0)]=0; a[...,3]=np.minimum(a[...,3],so); grava(k,a)
TODOS={'miguel':miguel,'discipulos.fogo':discipulos_fogo,'saulo.cai':lambda:sem_halo('saulo.cai')}
if __name__=='__main__':
    for k in sys.argv[1:] or TODOS:
        if os.path.exists(f'fig/{k}.png'): TODOS[k](); print('retocado',k)
