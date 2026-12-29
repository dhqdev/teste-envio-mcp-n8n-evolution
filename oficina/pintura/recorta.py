# recorta as folhas pintadas: cada desenho vira um PNG transparente em fig/<chave>.png
import sys,json,os,glob
import numpy as np, cv2
from scipy import ndimage as nd
D=os.path.dirname(os.path.abspath(__file__)); F=D+'/fig'; os.makedirs(F,exist_ok=True)
fila={i['n']:i for i in json.load(open(D+'/fila.json'))}
manual=json.load(open(D+'/cortes.json')) if os.path.exists(D+'/cortes.json') else {}
def lab(a): return cv2.cvtColor(a.astype(np.float32)/255,cv2.COLOR_RGB2LAB)
def recorta(nome,lim=None,verbo=True):
    it=fila[nome]; m=manual.get(nome,{}); cel=m.get('ordem',it['cel']); n=len(cel); lim=m.get('lim',lim or 5.5)
    a=cv2.cvtColor(cv2.imread(f'{D}/arte/{nome}.png'),cv2.COLOR_BGR2RGB); H,W=a.shape[:2]
    for pol in m.get('apaga',[]): cv2.fillPoly(a,[np.array(pol,np.int32)],tuple(int(v) for v in (a[pol[0][1],pol[0][0]])))
    # caixinhas brancas em volta do desenho: escurece o branco ate virar a cor do fundo e devolve a cor no final
    a0=a.astype(np.float32); bg0=np.median(np.concatenate([a0[:10].reshape(-1,3),a0[-10:].reshape(-1,3)]),0); ganho=np.ones((H,W,3),np.float32); temcaixa=False
    if bg0.min()<236:
        br=(a.min(2)>246); lbx,kx=nd.label(br)
        for sl in nd.find_objects(lbx):
            hh,ww=sl[0].stop-sl[0].start,sl[1].stop-sl[1].start
            if hh*ww<.03*H*W or hh*ww>.5*H*W: continue
            z=br[sl]; per=np.concatenate([z[2],z[-3],z[:,2],z[:,-3]]).mean()
            if per>.8: y0,x0=max(0,sl[0].start-3),max(0,sl[1].start-3); ganho[y0:sl[0].stop+3,x0:sl[1].stop+3]=bg0/254.; temcaixa=True
        if temcaixa:
            grey=np.abs(a0-bg0).max(2)<9; ganho[grey]=1; a=np.clip(a0*ganho,0,255).astype(np.uint8); m={'buraco':0,**m}
    L=lab(cv2.bilateralFilter(a,5,18,5))
    # fundo local: mediana das bordas interpolada de um lado a outro
    b=np.concatenate([L[:10].reshape(-1,3),L[-10:].reshape(-1,3),L[:,:10].reshape(-1,3),L[:,-10:].reshape(-1,3)]); bg=np.median(b,0)
    d=np.sqrt((((L-bg)*np.array([.75,1.35,1.35]))**2).sum(2))
    livre=d<lim; lb,k=nd.label(livre); borda=np.unique(np.concatenate([lb[0],lb[-1],lb[:,0],lb[:,-1]])); borda=borda[borda>0]; fora=np.isin(lb,borda)
    # sombra clara colada no fundo (cinza neutro, um pouco mais escuro) tambem sai, se encostar no fundo e estiver no pe do desenho
    # buracos fechados com a cor do fundo (entre braco e corpo)
    ar=nd.sum(livre,lb,range(1,k+1)); dm=nd.mean(d,lb,range(1,k+1))
    for q in range(1,k+1):
        if q in borda: continue
        if m.get('buraco',1) and ar[q-1]>120 and dm[q-1]<lim*.42: fora|=lb==q
    # sombra pintada no chao: cor do fundo, so que mais escura, encostada no fundo e na parte de baixo do desenho
    cr=np.sqrt(((L[...,1:]-bg[1:])**2).sum(2)); som=(cr<m.get('som',7.5))&(L[...,0]<bg[0]-1)&(L[...,0]>bg[0]-m.get('somL',30)); som=nd.binary_opening(som,iterations=1); lb2,k2=nd.label(som|fora); e2=np.unique(lb2[fora]); jun=np.isin(lb2,e2[e2>0])&som&~fora
    if not m.get('semSombra'):
        dl=nd.binary_dilation(fora,iterations=1); l3,k3=nd.label(jun)
        for q in range(1,k3+1):
            z=l3==q; ar3=z.sum(); ys,xs=np.where(z)
            if ar3>60 and (xs.max()-xs.min())>(ys.max()-ys.min())*1.3: fora|=z
        fora=nd.binary_closing(fora,iterations=1)|fora
    s=~fora; s=nd.binary_opening(s,iterations=1)|(s&nd.binary_dilation(nd.binary_opening(s,iterations=1),iterations=2)); lb,k=nd.label(s,np.ones((3,3))); ar=nd.sum(s,lb,range(1,k+1))
    for q in range(1,k+1):
        if ar[q-1]<90: s[lb==q]=False
    lb,k=nd.label(s,np.ones((3,3))); maior=max([1]+list(nd.sum(s,lb,range(1,k+1))))
    for q,sl in enumerate(nd.find_objects(lb),1): # sombra solta embaixo de quem pula
        z=lb[sl]==q; hh,ww=z.shape; l=L[sl][z]
        if ww>hh*2 and z.sum()<maior*.3 and np.percentile(l[:,0],4)>bg[0]-45 and np.sqrt(((l[:,1:]-bg[1:])**2).sum(1)).mean()<15: s[sl]&=~z
    lb,k=nd.label(s,np.ones((3,3))); obj=nd.find_objects(lb); ar=nd.sum(s,lb,range(1,k+1))
    grade=it['n'] and n==6 and W<1000; lin=2 if grade else 1; col=n//lin
    # agrupa os pedacos em n desenhos
    if 'x' in m: cortes=[0]+m['x']+[W]
    else: cortes=None
    grupo=np.zeros(k+1,int)
    if cortes:
        for q in range(1,k+1):
            sl=obj[q-1]; cx=nd.center_of_mass(lb==q)[1]; grupo[q]=1+max(0,min(n-1,sum(cx>=c for c in cortes[1:-1])))
        # corta quem atravessa
        G=np.zeros_like(lb)
        for g in range(n): G[:,cortes[g]:cortes[g+1]]=g+1
        cruz=[q for q in range(1,k+1) if len(np.unique(G[lb==q]))>1 and ar[q-1]>400]
    else:
        gr=sorted(range(1,k+1),key=lambda q:-ar[q-1]); caixas=[]
        for q in gr:
            sl=obj[q-1]; y0,y1,x0,x1=sl[0].start,sl[0].stop,sl[1].start,sl[1].stop; caixas.append([q,x0,y0,x1,y1,ar[q-1]])
        # junta pecas por proximidade ate sobrarem n grupos
        gs=[dict(q=[c[0]],b=c[1:5],a=c[5]) for c in caixas]
        def dist(A,B):
            dx=max(A[0]-B[2],B[0]-A[2],0); dy=max(A[1]-B[3],B[1]-A[3],0); 
            ov=max(0,min(A[2],B[2])-max(A[0],B[0]))/max(1,min(A[2]-A[0],B[2]-B[0]))
            return dx*1.0+dy*(.35 if lin==1 else 1.0)-(ov*30 if lin==1 else ov*4)
        while len(gs)>n:
            # menor primeiro
            i=min(range(len(gs)),key=lambda z:gs[z]['a']); A=gs.pop(i); 
            j=min(range(len(gs)),key=lambda z:dist(A['b'],gs[z]['b'])); B=gs[j]; B['q']+=A['q']; B['a']+=A['a']; b=B['b']; c=A['b']; B['b']=[min(b[0],c[0]),min(b[1],c[1]),max(b[2],c[2]),max(b[3],c[3])]
        if lin==1: gs.sort(key=lambda g:(g['b'][0]+g['b'][2])/2)
        else:
            gs.sort(key=lambda g:(g['b'][1]+g['b'][3])/2); gs=sorted(gs[:3],key=lambda g:g['b'][0]+g['b'][2])+sorted(gs[3:],key=lambda g:g['b'][0]+g['b'][2])
        for g,z in enumerate(gs):
            for q in z['q']: grupo[q]=g+1
        G=None
    # alfa suave: distancia ao fundo na beirada, com a cor do fundo descontada
    A=a.astype(np.float32); bgc=np.median(np.concatenate([a[:10].reshape(-1,3),a[-10:].reshape(-1,3)]),0).astype(np.float32)
    ds=np.sqrt((((lab(a)-bg)*np.array([.75,1.35,1.35]))**2).sum(2)); dentro=nd.distance_transform_edt(s)
    alfa=np.where(s,1.0,0.0); beira=s&(dentro<=2.2); alfa[beira]=np.clip(ds[beira]/22,.18,1); viz=(~s)&nd.binary_dilation(s,iterations=1); alfa[viz]=np.clip((ds[viz]-2)/26,0,.6)
    cor=A.copy(); sem=(alfa>0.02)&(alfa<1); cor[sem]=np.clip((A[sem]-bgc*(1-alfa[sem])[:,None])/alfa[sem][:,None],0,255)
    if temcaixa: cor=np.clip(cor/ganho,0,255)
    fora_d=[]
    M=grupo[lb] if G is None else np.where(s,G,0)
    M2=nd.grey_dilation(M,size=(3,3))
    for g,ch in enumerate(cel):
        if ch in m.get('pula',[]): continue
        mm=(M==g+1)|((M==0)&(M2==g+1)); ys,xs=np.where(mm&(alfa>.05))
        if len(ys)<300: print('  VAZIO',nome,ch); fora_d.append(ch); continue
        y0,y1,x0,x1=max(0,ys.min()-2),min(H,ys.max()+3),max(0,xs.min()-2),min(W,xs.max()+3)
        o=np.dstack([cor[y0:y1,x0:x1],(alfa*mm)[y0:y1,x0:x1]*255]).astype(np.uint8)
        if ch in m.get('espelha',[]): o=o[:,::-1]
        cv2.imwrite(f'{F}/{ch}.png',cv2.cvtColor(o,cv2.COLOR_RGBA2BGRA))
    if verbo: print(nome,'fundo',bg.round(1),'pecas',k,'grupos',n,'toca borda' if s[:, :2].any() or s[:, -2:].any() or s[:2].any() or s[-2:].any() else '')
if __name__=='__main__':
    alvo=sys.argv[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(D+'/arte/s_*.png'))]
    for n in alvo: recorta(n)
