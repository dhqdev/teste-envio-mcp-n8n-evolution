# monta o pacote (json) de uma cena: pinturas + posições + câmera
import json,os,base64,re,sys,zlib
import numpy as np, cv2
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; IA=B+'pintura/'
U=json.load(open(B+'textos/usado.json')); CENAS={c['ref']:c for c in U['todas']}
LUZ={l.split('|')[0]:l.split('|')[1] for l in open(B+'textos/fundos.txt',encoding='utf8') if l[0]!='#'}
AJ=json.load(open(B+'motor/ajustes.json')) if os.path.exists(B+'motor/ajustes.json') else {}
b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
fila={i['n']:i for i in json.load(open(IA+'fila.json'))}; DONO={c:i['n'] for i in fila.values() for c in i.get('cel',[])}
LIVROS={'Gn':'Gênesis','Êx':'Êxodo','Lv':'Levítico','Nm':'Números','Dt':'Deuteronômio','Js':'Josué','Jz':'Juízes','Rt':'Rute','1Sm':'1 Samuel','2Sm':'2 Samuel','1Rs':'1 Reis','2Rs':'2 Reis','1Cr':'1 Crônicas','2Cr':'2 Crônicas','Ed':'Esdras','Ne':'Neemias','Et':'Ester','Jó':'Jó','Sl':'Salmo','Pv':'Provérbios','Ec':'Eclesiastes','Ct':'Cantares','Is':'Isaías','Jr':'Jeremias','Lm':'Lamentações','Ez':'Ezequiel','Dn':'Daniel','Os':'Oseias','Jl':'Joel','Am':'Amós','Ob':'Obadias','Jn':'Jonas','Mq':'Miqueias','Na':'Naum','Hc':'Habacuque','Sf':'Sofonias','Ag':'Ageu','Zc':'Zacarias','Ml':'Malaquias','Mt':'Mateus','Mc':'Marcos','Lc':'Lucas','Jo':'João','At':'Atos','Rm':'Romanos','1Co':'1 Coríntios','2Co':'2 Coríntios','Gl':'Gálatas','Ef':'Efésios','Fp':'Filipenses','Cl':'Colossenses','1Ts':'1 Tessalonicenses','2Ts':'2 Tessalonicenses','1Tm':'1 Timóteo','2Tm':'2 Timóteo','Tt':'Tito','Fm':'Filemom','Hb':'Hebreus','Tg':'Tiago','1Pe':'1 Pedro','2Pe':'2 Pedro','1Jo':'1 João','2Jo':'2 João','3Jo':'3 João','Jd':'Judas','Ap':'Apocalipse'}
def nome(ref):
    if ' ' not in ref: return ''
    l,c=ref.rsplit(' ',1); return LIVROS[l]+' '+c
# altura na tela (mundo de 720 de largura); adulto em pé = 540
BICHO={'cordeiro':210,'ovelhas':230,'camelo':460,'jumento':330,'bode':270,'corca':320,'carneiro':250,'elefante':520,'girafas':640,'lobo_cordeiro':270,'serpente':300,'codorniz':120,'corvo':130,'pomba':120,'pardal':150,'passaros':200,'aguia.voa':300,'aguia.filhotes':330,'formigas':130,'bebe.cesto':190,'bezerro_ouro':330,'vara_florida':420,'serpente_bronze':560,'figos':240,'macas_ouro':170,'frutas_cesto':270,'vasos_luz':300,'idolos':420,'ossos':190,'coroa':150,'pao_vinho':170,'leao':360,'leao.deitado':250,'dragao':560}
CRIANCA=re.compile(r'^(menino\.|criancas|menina_serva|miria\.menina|samuel\.menino|joas|moderna\.menino)')
def ref_folha(k):
    n=DONO[k]; hs=[]
    for c in fila[n]['cel']:
        m=IA+f'meta/{c}.json'
        if os.path.exists(m): hs.append(json.load(open(m))['h'])
    return sorted(hs)[-1] if hs else 560
def figura(k):
    m=json.load(open(IA+f'meta/{k}.json')); aj=AJ.get(k,{}); a=cv2.imread(IA+f'fig/{k}.png',cv2.IMREAD_UNCHANGED); h,w=a.shape[:2]
    if k in BICHO: alt=BICHO[k]
    else:
        alt=540*h/max(ref_folha(k),aj.get('ref',0) or 1)
        if CRIANCA.match(k): alt*=.68
    alt=aj.get('alt',alt); alt=min(alt,(690 if w/h>1.05 else 640)*h/w)
    e=min(1,alt*1.16/h) # não precisa de mais pixel do que aparece
    if e<.97: a=cv2.resize(a,(max(8,int(w*e)),max(8,int(h*e))),interpolation=cv2.INTER_AREA)
    else: e=1
    f=f'/tmp/_{os.getpid()}.webp'; cv2.imwrite(f,a,[cv2.IMWRITE_WEBP_QUALITY,84]); s=b64(f); os.remove(f)
    R=[dict(x=round(r['x']*e,1),y=round(r['y']*e,1),w=round(r['w']*e,1),h=round(r['h']*e,1),o=[[round(v*e,2) for v in o[:4]]+[o[4]] for o in r['o']] if aj.get('pisca',1) else []) for r in m['rostos'] if r['c']>=aj.get('conf',.42)]
    return dict(k=k,img=s,w=a.shape[1],h=a.shape[0],rostos=R),alt,aj
def fundo(k):
    j=json.load(open(IA+f'fundo/{k}.json')); return dict(k=k,img=b64(IA+f'fundo/{k}.webp'),mapa=b64(IA+f'fundo/{k}_m.png'),luzes=j['luzes'],amb=j['amb'],luz=LUZ.get(k,'dia'))
def fund_d(k,x,y):
    m=cv2.imread(IA+f'fundo/{k}_m.png'); h,w=m.shape[:2]; return round(float(m[min(h-1,int(y*h)),min(w-1,int(x*w)),2])/255,2)
FORA=set('jardim arca arcoiris campo arvore_rio montes caminho_vinhas trigo cabanas canaa cidade_refugio dois_caminhos jordao jerico carvalho_pedra palmeira estrada eira arvore_familia riacho pastos ninho natureza estacoes primavera vinha deserto_florido fonte aldeia rio_vida cachoeira monte_galileia estabulo moria torre_vigia muro_obras templo_obras acampamento tabernaculo jerusalem entrada_jerusalem'.split())
MAR=set('mar_aberto galileia porto cosmos mar_tempestade'.split()); RIO=set('arvore_rio jordao riacho rio_vida cachoeira nilo rio_aurora rios_babilonia fonte'.split()); NOITE=set('deserto_noite escada casa_noite muralha_noite acampamento_noite terraco_noite campo_noite caminho_noite belem estabulo rio_aurora rios_babilonia'.split())
def sons_de(c):
    L=[];T=[]; fx=[x for z in c['fx'] for x in z.split('/')]; fs=c['fundo'].split('/'); f=fs[0]; k=' '.join(c['atores']); lz=LUZ.get(f,'dia'); lug=lambda a,v:L.append(dict(k=a,v=v)); toc=lambda a,v,**q:T.append(dict(k=a,v=v,**q))
    if 'chuva' in fx: lug('chuva',.42)
    if 'raios' in fx: toc('trovao',.6,f=.245); toc('trovao',.42,f=.625)
    if 'tremor' in fx: toc('trovao',.5,t=.9)
    if 'ondas' in fx: lug('ondas',.5)
    elif f in MAR: lug('mar',.42)
    elif f in RIO or 'jardim' in fs: lug('riacho',.2)
    if 'fogo' in fx or lz=='fogo': lug('fogo',.5)
    if 'neve' in fx or f=='neve': lug('neve',.22)
    elif 'vento' in fx or f in('ruinas','sinai','deserto','vale_ossos'): lug('vento',.36)
    if f in NOITE: lug('noite',.34)
    elif lz in('dia','dourado') and any(q in FORA for q in fs) and not {'chuva','raios','vento'}&set(fx): lug('passaros',.26)
    if re.search(r'povo|multidao|mercado|corredores|pastores',k) or f in('mercado','praca','atenas','estadio'): lug('povo',.24)
    if re.search(r'festa|danca|criancas|povo\.ramos|jovens|noivos|menino$',k): toc('festa',.3,t=1.3)
    if 'camelo' in k or 'magos' in k: toc('camelo',.22,t=1.6)
    if 'trombet' in k or f=='nova_jerusalem': toc('trombeta',.36,t=.9)
    if 'gloria' in fx: toc('coro',.3,t=.7)
    if 'brilhos' in fx or 'estrelas' in fx: toc('brilho',.36,t=1.05)
    if 'notas' in fx or re.search(r'harpa|cantores|louvor',k): toc('harpa',.3,t=.8)
    if 'coracoes' in fx: toc('sino',.16,t=1.5)
    return dict(lugar=L[:3],toques=T)
MOD=['moderna.pai','moderna.mae','moderna.menina']
FIXAS={
 'ABERTURA':dict(etiqueta='',fundo='sala',atores=MOD,fx=['po'],fala='Oi, gente! Hoje é sábado, e o grupo vai ser aberto para a gente conversar sobre o que leu nesta semana.',extra=dict(titulo=dict(texto='{titulo}',t=2.9,y=150,h=206,tam=70)),toques=[dict(k='harpa',v=.34,t=.35),dict(k='brilho',v=.5,t=2.95)]),
 'LIVRO':dict(etiqueta='Semana {semana}',fundo='livro_biblia',atores=[],fx=['po'],fala='Vamos relembrar juntos? Nesta semana, a leitura foi {trecho}.',extra=dict(tomadas=[dict(de=dict(x=.5,y=.33,z=1.3),ate=dict(x=.5,y=.335,z=1.52),plano=0)]),toques=[dict(k='magia',v=.26,t=.7)]),
 'LICAO':dict(etiqueta='',fundo='licao',atores=[],fx=['po'],fala='{licao}',extra=dict(cartaz=dict(titulo='O que fica para nós',y=352,h=600,ty=108,tam=62),textoY=396,larg=540,tam=47,linhas=6,rodape=dict(texto='Semana {semana}',sub='{de} até {ate}',tam=52,subtam=33),tomadas=[dict(de=dict(x=.5,y=.7,z=1.04),ate=dict(x=.5,y=.7,z=1.1),plano=0)]),toques=[dict(k='folha1',v=.5,t=.3),dict(k='harpa',v=.3,t=.6)]),
 'PERGUNTA':dict(etiqueta='Para conversar',fundo='sala',atores=['moderna.grupo'],fx=['po'],fala='{pergunta}',toques=[dict(k='pop',v=.3,t=.4)]),
 'FINAL':dict(etiqueta='',fundo='sala',atores=['moderna.vovo','moderna.menino'],fx=['confete','coracoes'],fala='Agora é com você! Conte para a gente o que mais falou ao seu coração nesta semana.',extra=dict(titulo=dict(texto='O grupo está aberto!',t=.55,y=150,h=206,tam=74),depois=1.9),toques=[dict(k='festa',v=.34,t=.6),dict(k='brilho',v=.45,t=.6)]),
}
for _k,_v in FIXAS.items(): CENAS[_k]=dict(ref=_k,**{q:w for q,w in _v.items() if q not in('extra','toques','etiqueta')})
from palco import palco,prepara as palco_prep
CUSTO={}
LARGO=set('arcoiris carro_fogo carmelo sinai nova_jerusalem trono_ceu patmos belem calvario candelabro mar_aberto vale_ossos palmeira arvore_familia estacoes'.split())
def tipo_de(a):
    k=a['k']
    if k in BICHO: return 'pequeno' if a['alt']<300 and a['larg']<360 else 'grande'
    return 'grupo' if a['larg']>400 else 'pessoa'
def cena(ref,c=None):
    c=c or CENAS[ref]; r=np.random.RandomState(zlib.crc32(ref.encode())&0xffff); pls=[]; toms=[]; fs=c['fundo'].split('/'); grupos=[]; at=c['atores']
    # "/" separa o segundo plano (outra pintura)
    g=[[]]
    for a in at:
        if a.startswith('/'): g.append([]); a=a[1:]
        if a: g[-1].append(a)
    while len(g)<len(fs): g.append([])
    fxs=[[y for y in z.split(',') if y] for z in ','.join(c['fx']).split('/')]
    for pi,(f,gs) in enumerate(zip(fs,g)):
        lista=[]; aj=AJ.get('cena:'+ref+(('/%d'%pi) if pi else ''),{})
        for z in gs:
            ps=z.split('>'); F=[figura(p) for p in ps]; p0,alt,a0=F[0]
            for q in F[1:]: q[0]['fator']=round((q[1]/q[0]['h'])/(alt/p0['h']),3)
            lista.append(dict(poses=[q[0] for q in F],alt=round(alt),larg=max(q[1]*q[0]['w']/q[0]['h'] for q in F),olha=a0.get('olha','f'),k=ps[0],**({'fixo':a0['fixo']} if 'fixo' in a0 else {}),**({'semSombra':True} if a0.get('semSombra') else {})))
        n=len(lista); pess=[a for a in lista if tipo_de(a)=='pessoa']
        # quanto menos gente, maior cada um aparece
        for a in lista:
            t=tipo_de(a); e={1:1.13,2:1.04,3:.98}.get(n,.9) if t in('pessoa','grupo') else {1:1.25,2:1.0,3:.92}.get(n,.85) if t=='grande' else {1:1.7}.get(n,1.0)
            if 'fixo' in a: e=1; t='pequeno'
            if t!='pequeno' and a['larg']*e>676: e=676/a['larg']
            if a['alt']*e>760: e=760/a['alt']
            a['alt']=round(a['alt']*e); a['larg']*=e; a['tipo']=t
        if n>1:
            tot=sum(a['larg'] for a in lista if a['tipo']!='pequeno')
            if tot>860:
                e=max(.8,860/tot)
                for a in lista:
                    if a['tipo']!='pequeno': a['alt']=round(a['alt']*e); a['larg']*=e
        for a in lista:
            p=a['poses'][0]; im=cv2.imread(IA+f"fig/{p['k']}.png",cv2.IMREAD_UNCHANGED); a['masc'],a['rosto']=palco_prep(im,a['alt'],p['rostos'],p['h'])
        if n: custo,P=palco(lista,zlib.crc32((ref+str(pi)).encode())&0xffff); CUSTO[ref]=round(custo,2)
        for i,a in enumerate(lista):
            a.update(x=round(P[i][0]),y=round(P[i][1],3)); a.update(aj.get(str(i),{}).get('pos',{}))
            lado='e' if a['x']<330 else 'd' if a['x']>390 else 'c'
            if n>1 and a['olha'] in 'ed' and ((lado=='e' and a['olha']=='e') or (lado=='d' and a['olha']=='d')): a['vira']=1
            fk=a['k']
            if re.search(r'corre|povo\.anda|cativo|voa|corvo|corredores|magos|barco\.vela',fk): a['entra']='junto'
            elif i==0 or a.get('semSombra'): a['entra']='junto'
            elif re.search(r'anjo|gabriel|serafim|pomba',fk): a['entra']='desce'
            elif fk in BICHO and a['alt']<330: a['entra']='pula'
            elif a['larg']>430: a['entra']='junto'
            else: a['entra']='anda'
            a['d']=fund_d(f,a['x']/720,min(.97,a['y'])); a.update({k:v for k,v in aj.get(str(i),{}).items() if k!='pos'}); [a.pop(q,None) for q in('larg','olha','masc','rosto','tipo','fixo')]
        pls.append(dict(fundo=fundo(f),atores=lista,efeitos=fxs[pi] if pi<len(fxs) else aj.get('fx',[x for x in fxs[0] if x in('luz','brilhos','vento','gloria')])))
    # câmera: plano aberto que mostra todo mundo -> aproxima de quem importa -> às vezes um terceiro corte
    MH=1278
    def rosto(a):
        p=a['poses'][-1]; e=a['alt']*(p.get('fator',1) if len(a['poses'])>1 else 1)/p['h']; R=p['rostos']; v=-1 if a.get('vira') else 1
        if not R: return a['x'],a['y']*MH-a['alt']*.62,a['alt']*.3
        m=max(R,key=lambda r:r['h']); xs=[a['x']+v*(r['x']-p['w']/2)*e for r in R]; return float(np.mean(xs)),a['y']*MH-(p['h']-np.mean([r['y'] for r in R]))*e,max(m['h']*e,(max(xs)-min(xs))*.5)
    ALVO=560 if FIXAS.get(ref,{}).get('extra',{}).get('titulo') else 330
    def perto(a,forte=1.55,b=None):
        x,y,t=rosto(a); al=a['alt']*(a['poses'][-1].get('fator',1) if len(a['poses'])>1 else 1); lg=al*a['poses'][-1]['w']/a['poses'][-1]['h']
        if b is not None:
            x2,y2,t2=rosto(b); lg=abs(x-x2)+230; x=(x+x2)/2; y=(y+y2)/2; z=min(1.34,690/max(lg,300))
        else: z=min(forte,690/max(min(lg,a['alt']*1.1)*.92,300))
        z=max(1.1,z); cy=y+(1016/2-ALVO)/z if z>1.2 else y+110; return dict(x=round(x/720,3),y=round(cy/MH,3),z=round(z,3))
    def passeia(a,s): # grupo grande: a câmera passeia pelos rostos, de um lado ao outro
        p=a['poses'][-1]; e=a['alt']*(p.get('fator',1) if len(a['poses'])>1 else 1)/p['h']; v=-1 if a.get('vira') else 1; xs=sorted(a['x']+v*(r['x']-p['w']/2)*e for r in p['rostos']); lg=e*p['w']
        if len(xs)<3 or lg<470: return None
        x,y,t=rosto(a); z=min(1.6,max(1.32,150/max(t if t<120 else 60,40))); m=360/z; x1=max(m,min(720-m,xs[0]+90)); x2=max(m,min(720-m,xs[-1]-90)); 
        if s<0: x1,x2=x2,x1
        cy=round((y+(1016/2-ALVO-40)/z)/MH,3); return dict(de=dict(x=round(x1/720,3),y=cy,z=round(z,3)),ate=dict(x=round(x2/720,3),y=cy,z=round(z*1.03,3)))
    def anda(q,s,k=.05): return dict(de=dict(q,z=round(q['z']*(1-k/2),3),x=round(q['x']+.011*s,3)),ate=dict(q,z=round(q['z']*(1+k/2),3),x=round(q['x']-.011*s,3)))
    p0=pls[0]; A=p0['atores']; tipo=r.randint(0,4); s=-1 if r.rand()<.5 else 1
    if A:
        le=min(a['x']-.5*a['alt']*a['poses'][0]['w']/a['poses'][0]['h'] for a in A); ld=max(a['x']+.5*a['alt']*a['poses'][0]['w']/a['poses'][0]['h'] for a in A); topo=min(a['y']*MH-a['alt'] for a in A); cab=max(1.04,min(690/max(ld-le,300),1.3)); cx=(le+ld)/1440
        if cab<1.1: cx=.5
        zf=min(cab,1.14); fim=dict(x=round(.5+(cx-.5)*.6,3),y=.6,z=round(zf,3))
        ab=[dict(de=dict(x=.5,y=.42,z=1.05),ate=fim),dict(de=dict(x=.5,y=.58,z=1.04),ate=fim),dict(de=dict(x=round(.5-.05*s,3),y=.59,z=max(1.05,zf-.02)),ate=dict(fim,x=round(.5+.04*s,3))),dict(de=dict(x=.5,y=.47,z=1.12),ate=dict(x=.5,y=.59,z=1.04))][tipo]
        if tipo in(0,3): ab['solta']=True
    else: ab=dict(de=dict(x=.5,y=.42,z=1.05),ate=dict(x=.5,y=.56,z=1.2))
    toms=[dict(ab,plano=0)]; longa=len(c.get('fala',''))>72
    if len(pls)>1:
        B2=pls[1]['atores']; toms.append(dict(de=dict(x=.5,y=.57,z=1.05),ate=dict(x=.5,y=.6,z=1.12),plano=1))
        if longa and B2: toms.append(dict(passeia(B2[0],s) or anda(perto(B2[0]),s),plano=1,perto=True))
    elif A:
        ge=[a for a in A if a['k'] not in BICHO]; toms.append(dict(passeia((ge or A)[0],s) or anda(perto((ge or A)[0]),s),plano=0,perto=True))
        if longa:
            if len(ge)>1: toms.append(dict(anda(perto(ge[1]) if r.rand()<.55 else perto(ge[0],b=ge[1]),-s),plano=0,perto=True))
            elif len(A)>1: toms.append(dict(anda(perto([a for a in A if a is not (ge or A)[0]][0],1.4),-s),plano=0,perto=True))
            else: toms.append(dict(de=dict(x=.5,y=.59,z=1.16),ate=dict(x=.5,y=.58,z=1.06),plano=0))
    else: toms.append(dict(de=dict(x=.42,y=.44,z=1.34),ate=dict(x=.56,y=.5,z=1.28),plano=0))
    # cenário com algo importante no alto (arco-íris, trono, estrela...): termina mostrando a pintura toda
    if len(pls)==1 and len(toms)>2 and fs[0] in LARGO: toms[-1]=dict(de=dict(x=.5,y=.57,z=1.1),ate=dict(x=.5,y=.44,z=1.03),plano=0)
    aj=AJ.get('cena:'+ref,{}); toms=aj.get('tomadas',toms)
    o=dict(ref=ref,etiqueta=nome(ref),fala=c['fala'],planos=pls,tomadas=toms,sons=sons_de(c))
    if ref in FIXAS: o['etiqueta']=FIXAS[ref]['etiqueta']; o['sons']=dict(lugar=[],toques=FIXAS[ref]['toques']); o.update(FIXAS[ref].get('extra',{}))
    return o
if __name__=='__main__':
    os.makedirs(B+'motor/pacotes',exist_ok=True)
    for r in sys.argv[1:]:
        p=cena(r); f=B+'motor/pacotes/'+r.replace(' ','_')+'.json'; json.dump(p,open(f,'w'),ensure_ascii=False); print(r,os.path.getsize(f)//1024,'KB',[(a['k'],a['x'],a['y'],a['alt'],a['d'],a['entra'],a.get('vira',0),len(a['poses'][0]['rostos'])) for q in p['planos'] for a in q['atores']])
