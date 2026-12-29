# acha rostos e olhos de cada figura -> meta/<chave>.json  {w,h,rostos:[{x,y,r,o:[[x,y,w,h],[...]]}]}
import sys,json,os,glob
import numpy as np, cv2, onnxruntime as ort
D=os.path.dirname(os.path.abspath(__file__)); os.makedirs(D+'/meta',exist_ok=True)
so=ort.SessionOptions(); so.intra_op_num_threads=1; so.inter_op_num_threads=1
S={k:ort.InferenceSession(f'{D}/det/{k}.onnx',so,providers=['CPUExecutionProvider']) for k in('rosto','olho')}
def det(k,im,conf,lado=640):
    h,w=im.shape[:2]; e=min(lado/h,lado/w); n=np.full((lado,lado,3),235,np.uint8); r=cv2.resize(im,(max(1,int(w*e)),max(1,int(h*e))),interpolation=cv2.INTER_CUBIC if e>1 else cv2.INTER_AREA); n[:r.shape[0],:r.shape[1]]=r
    o=S[k].run(None,{S[k].get_inputs()[0].name:(n.astype(np.float32)/255).transpose(2,0,1)[None]})[0][0]
    o=o.T if o.shape[0]<o.shape[1] else o; c=o[:,4:].max(1); q=c>conf; o,c=o[q],c[q]
    if not len(o): return []
    b=np.stack([o[:,0]-o[:,2]/2,o[:,1]-o[:,3]/2,o[:,2],o[:,3]],1)/e; i=cv2.dnn.NMSBoxes(b.tolist(),c.tolist(),conf,.45)
    return [(*b[j],float(c[j])) for j in np.array(i).ravel()]
def pupilas(im,fx,fy,fw,fh,mod):
    """procura as pupilas dentro do rosto; devolve [[cx,cy,rx,ry,[r,g,b] da pele, nota]]"""
    h,w=im.shape[:2]; x0,x1=max(0,int(fx-fw*.55)),min(w,int(fx+fw*.55)); y0,y1=max(0,int(fy-fh*.42)),min(h,int(fy+fh*.11)); rc=im[y0:y1,x0:x1]
    if rc.size<300: return []
    E=max(2,min(6,int(round(260/max(20,fw))))); g=cv2.resize(rc,None,fx=E,fy=E,interpolation=cv2.INTER_CUBIC).astype(np.float32); V=g.max(2); mn=g.min(2); fE=fw*E
    esc=(V<92).astype(np.uint8); branco=((mn>185)&(V-mn<45)).astype(np.uint8); esc=cv2.morphologyEx(esc,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    n,lb,st,ce=cv2.connectedComponentsWithStats(esc,connectivity=4); C=[]
    for q in range(1,n):
        x,y,ww,hh,a=st[q]; dm=np.sqrt(a*1.27)
        if not(.035*fE<dm<.24*fE) or a/(ww*hh)<.52 or not(.42<ww/hh<2.0): continue
        cx,cy=ce[q]; r=int(max(ww,hh)*.95)+2; X0,X1,Y0,Y1=max(0,int(cx-r)),min(g.shape[1],int(cx+r)),max(0,int(cy-r)),min(g.shape[0],int(cy+r)); an=(lb[Y0:Y1,X0:X1]!=q); b=branco[Y0:Y1,X0:X1]; fb=b[an].mean() if an.any() else 0
        esq=b[:,:max(1,int(cx-X0))].mean(); dire=b[:,int(cx-X0):].mean()
        px,py=x0+cx/E,y0+cy/E; mb=max([0]+[m[4] for m in mod if m[0]-2<=px<=m[0]+m[2]+2 and m[1]-2<=py<=m[1]+m[3]+2])
        C.append(dict(cx=cx,cy=cy,d=dm,ww=ww,hh=hh,fb=float(fb),mb=mb,q=q,n=float(fb)*2.2+mb*1.2+(.25 if a/(ww*hh)>.66 else 0)))
    bons=[]
    for i,a in enumerate(C):
        for b in C[i+1:]:
            A,B=(a,b) if a['cx']<b['cx'] else (b,a); dx=(B['cx']-A['cx'])/fE; dy=abs(B['cy']-A['cy'])/fE; rz=min(A['d'],B['d'])/max(A['d'],B['d'])
            if .13<dx<.62 and dy<.17 and rz>.5: bons.append((A['n']+B['n']+rz*.7-dy*3-abs(dx-.34)*1.2,[A,B]))
    bons.sort(key=lambda t:-t[0]); esc_=[]
    if bons and bons[0][0]>1.15: esc_=bons[0][1]
    else:
        so=[c for c in C if c['n']>.95]; so.sort(key=lambda c:-c['n']); esc_=so[:1]
    sai=[]
    for c in esc_:
        # olho inteiro = pupila + branco ligado a ela
        R=int(max(c['ww'],c['hh'])*1.25)+3; X0,X1,Y0,Y1=max(0,int(c['cx']-R)),min(g.shape[1],int(c['cx']+R)),max(0,int(c['cy']-R*.9)),min(g.shape[0],int(c['cy']+R*.9)); z=((branco[Y0:Y1,X0:X1]>0)|(lb[Y0:Y1,X0:X1]==c['q'])).astype(np.uint8); z=cv2.morphologyEx(z,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); n2,l2,s2,_=cv2.connectedComponentsWithStats(z,connectivity=4); k=l2[min(z.shape[0]-1,int(c['cy']-Y0)),min(z.shape[1]-1,int(c['cx']-X0))]
        if k: x,y,ww,hh=s2[k][:4]; x+=X0;y+=Y0
        else: ww,hh=c['ww']*1.5,c['hh']*1.2; x,y=c['cx']-ww/2,c['cy']-hh/2
        ex,ey,rx,ry=x0+(x+ww/2)/E,y0+(y+hh/2)/E,ww/2/E,hh/2/E; rx=max(rx,c['ww']/2/E); ry=max(ry,c['hh']/2/E)
        # cor da pele em volta
        yy,xx=np.mgrid[0:h,0:w]; an=((xx-ex)/(rx*2.1))**2+((yy-ey)/(ry*2.3))**2; m=(an<1)&(((xx-ex)/(rx*1.25))**2+((yy-ey)/(ry*1.3))**2>1); px=im[m].astype(int); s=px[(px[:,0]>px[:,2]+18)&(px.max(1)>120)&(px[:,0]>=px[:,1])]
        pele=np.median(s,0).astype(int).tolist() if len(s)>6 else [214,160,122]
        sai.append([round(float(ex),1),round(float(ey),1),round(float(rx),1),round(float(ry),1),pele,round(float(c['n']),2)])
    return sai
def segundo(im,fx,fy,fw,fh,e):
    """achou um olho só: procura o outro, parecido com ele, do outro lado do rosto. Sem certeza, não pisca (melhor que piscar com um olho só)"""
    ex,ey,rx,ry=e[:4]; h,w=im.shape[:2]; mx,my=max(4,rx*1.25),max(4,ry*1.25); cinza=cv2.cvtColor(im,cv2.COLOR_RGB2GRAY); T=cinza[max(0,int(ey-my)):int(ey+my)+1,max(0,int(ex-mx)):int(ex+mx)+1]; melhor=None
    for lado in(-1,1):
        xa,xb=sorted((ex+lado*fw*.17,ex+lado*fw*.6)); X0,X1=int(max(0,xa-mx,fx-fw*.56)),int(min(w,xb+mx,fx+fw*.56)); Y0,Y1=int(max(0,ey-fh*.13-my)),int(min(h,ey+fh*.13+my))
        for esc in(1,.85,.7):
            for vira in(0,1):
                t=cv2.resize(T[:,::-1] if vira else T,None,fx=esc,fy=esc,interpolation=cv2.INTER_AREA)
                if X1-X0<=t.shape[1] or Y1-Y0<=t.shape[0]: continue
                r=cv2.matchTemplate(cinza[Y0:Y1,X0:X1],t,cv2.TM_CCOEFF_NORMED); _,v,_,q=cv2.minMaxLoc(r); v-=.04*(1-esc)
                if melhor is None or v>melhor[0]: melhor=(v,X0+q[0]+t.shape[1]/2,Y0+q[1]+t.shape[0]/2,esc)
    if melhor is None or melhor[0]<.58: return []
    v,x,y,esc=melhor
    if max(abs(x-fx),abs(ex-fx))>.36*fw or not .24<abs(x-ex)/fw<.52 or abs(y-ey)>.07*fh: return []
    o=[round(float(x),1),round(float(y),1),round(rx*esc,1),round(ry*max(esc,.85),1),e[4],round(float(v),2)]; return sorted([e,o],key=lambda q:q[0])
def analisa(ch):
    a=cv2.imread(f'{D}/fig/{ch}.png',cv2.IMREAD_UNCHANGED); h,w=a.shape[:2]; al=a[...,3:]/255; im=(a[...,:3]*al+235*(1-al)).astype(np.uint8)[...,::-1].copy(); ro=[]
    for x,y,ww,hh,c in sorted(det('rosto',im,.25),key=lambda t:-t[4]):
        if ww*hh<120: continue
        m=int(max(ww,hh)*.45); x0,y0,x1,y1=max(0,int(x-m)),max(0,int(y-m)),min(w,int(x+ww+m)),min(h,int(y+hh+m))
        ol=[(ex+x0,ey+y0,ew,eh,ec) for ex,ey,ew,eh,ec in det('olho',im[y0:y1,x0:x1],.2)]
        ro.append(dict(x=float(x+ww/2),y=float(y+hh/2),w=float(ww),h=float(hh),c=float(c),o=pupilas(im,x+ww/2,y+hh/2,ww,hh,ol)))
        if len(ro[-1]['o'])==1: ro[-1]['o']=segundo(im,x+ww/2,y+hh/2,ww,hh,ro[-1]['o'][0])
    j=dict(k=ch,w=w,h=h,rostos=ro); json.dump(json.loads(json.dumps(j,default=float),parse_float=lambda s:round(float(s),2)),open(f'{D}/meta/{ch}.json','w')); return j,im
if __name__=='__main__':
    al=[a for a in sys.argv[1:]] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(D+'/fig/*.png'))]; vis=[]
    for ch in al:
        j,im=analisa(ch); im=im.copy()
        for r in j['rostos']:
            cv2.rectangle(im,(int(r['x']-r['w']/2),int(r['y']-r['h']/2)),(int(r['x']+r['w']/2),int(r['y']+r['h']/2)),(0,160,255),1)
            for e in r['o']:
                if os.environ.get('FECHA'):
                    cv2.ellipse(im,(int(e[0]),int(e[1])),(int(round(e[2]*1.12+1)),int(round(e[3]*1.12+1))),0,0,360,e[4],-1,cv2.LINE_AA); cv2.ellipse(im,(int(e[0]),int(e[1]+e[3]*.1)),(int(round(e[2])),int(round(e[3]*.6))),0,15,165,(70,42,30),1,cv2.LINE_AA)
                else: cv2.ellipse(im,(int(e[0]),int(e[1])),(int(e[2]+1),int(e[3]+1)),0,0,360,(255,0,0),1)
        cv2.putText(im,ch[:22],(2,im.shape[0]-4),0,.36,(200,0,160),1); vis.append(im); print(ch,j['w'],j['h'],[(r['c'],len(r['o'])) for r in j['rostos']])
    H=300; ls=[]; cur=[];W=0
    for im in vis:
        e=H/im.shape[0]; im=cv2.resize(im,(max(8,int(im.shape[1]*e)),H),interpolation=cv2.INTER_AREA)
        if W+im.shape[1]>1500 and cur: ls.append(cur); cur=[];W=0
        cur.append(im); W+=im.shape[1]+4
    ls.append(cur); c=np.full((len(ls)*(H+4),1504,3),250,np.uint8)
    for i,l in enumerate(ls):
        x=0
        for im in l:
            ww=min(im.shape[1],1504-x); c[i*(H+4):i*(H+4)+H,x:x+ww]=im[:,:ww]; x+=im.shape[1]+4
    cv2.imwrite(D+'/olhos.jpg',c[...,::-1],[1,85])
