# diretor de cena: acha o lugar de cada um sem tapar rosto de ninguém
import numpy as np, cv2, re
E=6; GW,GH=720//E,1278//E
def prepara(img_rgba,alt,rostos,h0):
    h,w=img_rgba.shape[:2]; H=max(2,int(round(alt/E))); W=max(2,int(round(alt*w/h/E))); m=cv2.resize(img_rgba[...,3],(W,H),interpolation=cv2.INTER_AREA)>90; R=np.zeros((H,W),bool); e=H/h0
    for r in rostos:
        x,y,ww,hh=r['x']*e,r['y']*e,r['w']*e*1.25,r['h']*e*1.35; R[max(0,int(y-hh/2)):int(y+hh/2)+1,max(0,int(x-ww/2)):int(x+ww/2)+1]=True
    if not rostos: R[:max(2,int(H*.36))]=True
    return m,R&m
def cola(m,x,Y):
    H,W=m.shape; o=np.zeros((GH,GW),bool); x0=int(round(x/E-W/2)); y0=int(round(Y*GH-H)); a0,a1=max(0,-x0),min(W,GW-x0); b0,b1=max(0,-y0),min(H,GH-y0)
    if a1>a0 and b1>b0: o[y0+b0:y0+b1,x0+a0:x0+a1]=m[b0:b1,a0:a1]
    return o
def palco(L,seed,n_t=2600):
    """L: lista de dict(alt,larg,masc,rosto,tipo) tipo em pessoa|grande|pequeno|grupo; devolve [(x,Y)]"""
    r=np.random.RandomState(seed); n=len(L); cenas=[]
    fila=[(.915,) if i==0 and a['tipo'] in('pessoa','grupo') else (.93,.94) if a['tipo']=='pequeno' else (.845,.865) if a['tipo'] in('grande','grupo') else (.88,.9) for i,a in enumerate(L)]
    if n==1: fila=[(.915,)]
    melhor=None; ar=[max(1,a['masc'].sum()) for a in L]; af=[max(1,a['rosto'].sum()) for a in L]; peso=[1.5 if i==0 else 1.0 for i in range(n)]
    dentro=np.zeros((GH,GW),bool); dentro[:,2:GW-2]=True
    for k in range(1 if n==1 else n_t):
        P=[]
        for i,a in enumerate(L):
            lo,hi=a['larg']/2+8,712-a['larg']/2; x=360. if lo>=hi or n==1 else r.uniform(lo,hi)
            if a.get('fixo'): P.append(tuple(a['fixo'])); continue
            P.append((x,fila[i][r.randint(len(fila[i]))]))
        ordem=sorted(range(n),key=lambda i:-P[i][1]); tapa=np.zeros((GH,GW),bool); c=0
        for i in ordem:
            m=cola(L[i]['masc'],*P[i]); f=cola(L[i]['rosto'],*P[i]); vis=(m&~tapa).sum()/ar[i]; vf=(f&~tapa).sum()/af[i]; c+=peso[i]*(6*(1-vf)*(1 if L[i]['tipo'] in('pessoa','grupo') else .55)+2.2*(1-vis)); fora=1-(m&dentro).sum()/ar[i]; c+=5*max(0,fora-.02); tapa|=m
        xs=[p[0] for p in P]; w=np.array([a['larg']*a['alt'] for a in L]); c+=1.3*abs((np.array(xs)*w).sum()/w.sum()-360)/360
        for i in range(n):
            for j in range(i):
                d=abs(xs[i]-xs[j]); alvo=.5*(L[i]['larg']+L[j]['larg'])*.9; c+=.7*max(0,1-d/max(60,min(alvo,300)))
        # quem está na beirada não fica colado nela
        for x,a in zip(xs,L): c+=.25*max(0,26-(x-a['larg']/2))/26+.25*max(0,26-(720-x-a['larg']/2))/26
        if melhor is None or c<melhor[0]: melhor=(c,P)
    return melhor
