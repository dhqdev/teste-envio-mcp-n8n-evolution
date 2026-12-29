import json,os,re
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; u=json.load(open(B+'textos/usado.json')); F={}
for l in open(B+'textos/fundos.txt',encoding='utf8'):
    if l[0]!='#': k,lz,d=l.rstrip('\n').split('|'); F[k]=(lz,d)
D={c['ref']:c for c in u['todas']}; ordem=['livro_biblia','sala']; S=sorted(u['semanas'],key=lambda s:(s['semana'],s['plano']!='cronologica'))
cenas=[]
for s in S:
    for r in s['cenas']:
        if r not in cenas: cenas.append(r)
        for k in D[r]['fundo'].split('/'):
            if k not in ordem: ordem.append(k)
EST="Children's picture book illustration, vertical composition, soft gouache painting with visible brush strokes filling the whole page, one single continuous scene: %s, wide empty ground in the center foreground, warm storybook light, no people, no animals, no text"
fila=[dict(n='f_'+k,w=640,h=1136,seed=11,txt=128,p=EST%F[k][1]) for k in ordem]
folhas=[]
if os.path.exists(B+'textos/folhas.txt'):
    CH={}
    for l in open(B+'textos/gente.txt',encoding='utf8'):
        if l.strip() and l[0]!='#': k,d=l.rstrip('\n').split('|'); CH[k]=d
    for l in open(B+'textos/folhas.txt',encoding='utf8'):
        if not l.strip() or l[0]=='#': continue
        q=l.rstrip('\n').split('|'); nome,forma,sd=q[0].split(':') if q[0].count(':')==2 else (q[0].split(':')+['21'])[:3]
        cel=[c.split('=',1) for c in q[1:]]
        for c in cel:
            c[1]=re.sub(r'\{(\w+)\}',lambda m:CH[m[1]],c[1])
        folhas.append((nome,forma,int(sd),cel))
    N={3:'three',4:'four',5:'five',6:'six',2:'two'}
    for nome,forma,sd,cel in folhas:
        n=len(cel)
        if forma in 'puv':
            if forma!='u': 
                a=' Ancient biblical clothing, olive-brown Middle Eastern skin, big friendly eyes, full body from head to feet, complete, nothing cut.' if forma=='p' else ''
                fila.append(dict(n='s_'+nome,w=512 if forma=='v' else 896,h=896 if forma=='v' else 512,seed=sd,p="Children's picture book illustration, watercolor and colored pencil with thin dark brown ink outlines: %s.%s Nothing written on it, no text, no other objects. Plain flat light grey background, no shadows."%(cel[0][1],a),txt=256,cel=[c[0] for c in cel])); continue
            fila.append(dict(n='s_'+nome,w=896,h=512,seed=sd,p="Children's picture book illustration, watercolor and colored pencil with thin dark brown ink outlines: %s. Nothing written on it, no text, no other objects. Plain flat light grey background, no shadows."%cel[0][1],txt=256,cel=[c[0] for c in cel])); continue
        w,h=(1024,640) if forma=='g' else (960,704) if forma=='b' else (1152,640)
        arr='side by side in one row' if forma in 'glm' else 'in a grid of two rows and three columns'
        if forma=='b': p="Plain flat light grey background everywhere, with %s small separate watercolor and colored pencil drawings with thin dark brown ink outlines painted directly on it for a children's picture book, arranged %s, wide empty grey gaps between them, nothing overlapping, each one complete. "%(N[n],arr)
        else: p="Character sheet for a children's picture book, watercolor and colored pencil illustration with thin dark brown ink outlines. %s separate full-body drawings %s, wide empty gaps between them, nothing overlapping. "%(N[n].capitalize(),arr)
        p+=' '.join('Drawing %d: %s.'%(i+1,c[1]) for i,c in enumerate(cel))+(' Modern Brazilian people, big friendly eyes.' if forma=='m' else ' Ancient biblical clothing, olive-brown Middle Eastern skin, big friendly eyes.' if forma!='b' else '')+' Plain flat light grey background, no shadows, no text, no labels.'
        fila.append(dict(n='s_'+nome,w=w,h=h,seed=sd,p=p,txt=304,cel=[c[0] for c in cel]))
dono={c[0]:'s_'+f[0] for f in folhas for c in f[3]}
fila.append(dict(n='f_papel',w=640,h=1136,seed=5,p='Blank page of an old storybook, thick cream watercolor paper texture with subtle fibers and very soft warm stains near the edges, evenly lit, flat scan, completely empty, no drawing, no text, no frame'))
fila.append(dict(n='f_licao',w=640,h=1136,seed=12,txt=128,p="Children's picture book illustration, vertical composition, soft gouache painting with visible brush strokes filling the whole page, one single continuous scene: a very big open old Bible glowing with golden light, lying on a wooden table at the very bottom of the page, two lit candles beside it, and above it a tall calm dark blue wall with soft golden light rays rising from the book and tiny golden sparkles, warm storybook light, no people, no text"))
pri=['f_livro_biblia','f_sala','s_moderna','s_moderna2','f_cosmos','s_jose2','f_arca','s_noe','s_bichos2','f_papel','s_faixa','s_pergaminho','s_efeitos1','s_efeitos2','f_licao','s_adao','s_serpente2','s_adao2','s_adao3']
for s in S:
    for r in s['cenas']:
        for n in ['f_'+k for k in D[r]['fundo'].split('/')]+[dono.get(k,'?') for q in D[r]['atores'] for k in q.strip('/').split('>') if k]:
            if n not in pri: pri.append(n)
print('sem folha:',[k for c in cenas for q in D[c]['atores'] for k in q.strip('/').split('>') if k and k not in dono])

print('nao usadas (fora da fila):',[i['n'] for i in fila if i['n'] not in pri]); fila=[i for i in fila if i['n'] in pri]
fila.sort(key=lambda i:(pri.index(i['n']) if i['n'] in pri else 10**6)); json.dump(fila,open(B+'pintura/fila.json.tmp','w'),ensure_ascii=False); os.replace(B+'pintura/fila.json.tmp',B+'pintura/fila.json'); print('fila',len(fila),'fundos',len(ordem),'folhas',len(folhas)); print(' '.join(ordem[:24]))
