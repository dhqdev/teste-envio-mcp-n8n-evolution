# gera tabelas.json (semanas, cenas, materiais) e, com "pacotes", grava prontos/c_*.json das cenas que já têm todas as pinturas
import json,os,re,sys,unicodedata,hashlib
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; sys.path.insert(0,B+'motor'); import pacote as P
U=P.U; O=B+'montagem/prontos/'; os.makedirs(O,exist_ok=True)
MUS={'cronologica':'jardim piano voo deserto heroi caminho coracao lago harpa ceu esperanca jardim voo emocao ceu voo harpa piano esperanca heroi voo coracao caminho emocao esperanca graca'.split(),
     'alfabetica':'esperanca coracao caminho heroi ceu voo emocao jardim esperanca harpa piano lago heroi coracao caminho emocao deserto jardim lago harpa ceu voo heroi piano coracao graca'.split()}
def pontas(f):
    a,z=[x.strip() for x in f.split('…')]; i=a.split(';')[0].strip(); g=z.split(';')[-1].strip()
    li,ni=i.rsplit(' ',1); lg,ng=g.rsplit(' ',1); s=lambda l:l.replace('Salmos','Salmo'); return s(li)+' '+ni.split('–')[0],s(lg)+' '+ng.split('–')[-1]
def lido(a,b): # como aparece escrito: "Salmos 45 a 90", "Jó 5 até Êxodo 7"
    la,na=a.rsplit(' ',1); lb,nb=b.rsplit(' ',1); return la.replace('Salmo','Salmos')+' '+na+' a '+nb if la==lb else a+' até '+b
sem=[]
for s in sorted(U['semanas'],key=lambda s:(s['plano']!='cronologica',s['semana'])):
    de,ate=pontas(s['faixa']); tr=('do ' if de.startswith('Salmo') else 'de ')+de+' até '+('o ' if ate.startswith('Salmo') else '')+ate
    sem.append(dict(plano=s['plano'],semana=s['semana'],dias='%d a %d'%tuple(s['dias']),de=de,ate=ate,trecho=tr,lido=lido(de,ate),titulo=s['titulo'],cenas='; '.join(s['cenas']),licao=s['licao'],pergunta=s['pergunta'],musica=MUS[s['plano']][s['semana']-1]))
def arq(r): r=r.replace('Jó ','Job '); return 'c_'+re.sub(r'[^A-Za-z0-9]+','_',unicodedata.normalize('NFD',r).encode('ascii','ignore').decode())+'.json'
usos={}
for s in sem:
    for r in s['cenas'].split('; '): usos.setdefault(r,[]).append(('C' if s['plano'][0]=='c' else 'A')+str(s['semana']))
def tem(r):
    c=P.CENAS[r]; fs=c['fundo'].split('/'); ks=[k for a in c['atores'] for k in a.strip('/').split('>') if k]
    return [f for f in fs if not os.path.exists(P.IA+'fundo/%s.webp'%f)]+[k for k in ks if not os.path.exists(P.IA+'fig/%s.png'%k)]
cen=[]
for r in list(P.FIXAS)+[c['ref'] for c in U['cenas'] if c['ref'] in usos]:
    c=P.CENAS[r]; so=P.sons_de(c) if r not in P.FIXAS else dict(lugar=[],toques=P.FIXAS[r]['toques']); cen.append(dict(ref=r,capitulo=P.nome(r) if r not in P.FIXAS else {'ABERTURA':'Abertura','LIVRO':'Relembrar','LICAO':'O que fica','PERGUNTA':'Pergunta','FINAL':'Final'}[r],fala=c['fala'],semanas=', '.join(usos.get(r,['todas'])),sons=json.dumps(so,ensure_ascii=False,separators=(',',':')),arquivo=arq(r)))
assert len({c['arquivo'] for c in cen})==len(cen)
mat=[dict(nome='base',arquivo='base.json'),dict(nome='som',arquivo='som.json')]+[dict(nome=f[:-4],arquivo=f) for f in sorted(os.listdir(B+'som/m'))]
for c in cen: c['pronta']=not tem(c['ref'])
json.dump(dict(semanas=sem,cenas=cen,materiais=mat),open(B+'montagem/tabelas.json','w'),ensure_ascii=False,indent=0)
if 'pacotes' in sys.argv:
    so=[a for a in sys.argv[2:]]; n=0; E=json.load(open(B+'montagem/feitos.json')) if os.path.exists(B+'montagem/feitos.json') else {}
    for c in cen:
        r=c['ref']; f=tem(r)
        if f or (so and r not in so): continue
        # refaz só se mudou alguma pintura, ajuste ou o texto
        c0=P.CENAS[r]; arqs=[P.IA+'fundo/%s.webp'%x for x in c0['fundo'].split('/')]+[P.IA+'fig/%s.png'%k for a in c0['atores'] for k in a.strip('/').split('>') if k]
        arqs+=[P.IA+'meta/%s.json'%k for a in c0['atores'] for k in a.strip('/').split('>') if k]
        h=hashlib.md5(json.dumps([[os.path.getmtime(a) for a in arqs],c0['fala'],c0['atores'],c0['fx'],[P.AJ.get(k) for a in c0['atores'] for k in a.strip('/').split('>')],P.AJ.get('cena:'+r),os.path.getmtime(B+'motor/pacote.py'),os.path.getmtime(B+'motor/palco.py')],ensure_ascii=False).encode()).hexdigest()
        if E.get(r)==h and os.path.exists(O+c['arquivo']): continue
        p=P.cena(r); json.dump(p,open(O+c['arquivo'],'w',encoding='utf8'),ensure_ascii=False); E[r]=h; n+=1; json.dump(E,open(B+'montagem/feitos.json','w')); print(r,os.path.getsize(O+c['arquivo'])//1024,'KB',P.CUSTO.get(r),[(a['k'],a['x'],a['y'],a['alt']) for q in p['planos'] for a in q['atores']])
    print('novos',n)
pr=[c['ref'] for c in cen if not tem(c['ref'])]; print('cenas',len(cen),'prontas',len(pr)); 
print(' '.join(('C' if s['plano'][0]=='c' else 'A')+str(s['semana'])+':'+str(sum(r not in pr for r in s['cenas'].split('; '))) for s in sem))
