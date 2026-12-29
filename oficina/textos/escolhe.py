import json,re,sys,collections
AB={'Gênesis':'Gn','Êxodo':'Êx','Levítico':'Lv','Números':'Nm','Deuteronômio':'Dt','Josué':'Js','Juízes':'Jz','Rute':'Rt','1 Samuel':'1Sm','2 Samuel':'2Sm','1 Reis':'1Rs','2 Reis':'2Rs','1 Crônicas':'1Cr','2 Crônicas':'2Cr','Esdras':'Ed','Neemias':'Ne','Ester':'Et','Jó':'Jó','Salmos':'Sl','Salmo':'Sl','Provérbios':'Pv','Eclesiastes':'Ec','Cantares':'Ct','Isaías':'Is','Jeremias':'Jr','Lamentações':'Lm','Ezequiel':'Ez','Daniel':'Dn','Oseias':'Os','Joel':'Jl','Amós':'Am','Obadias':'Ob','Jonas':'Jn','Miqueias':'Mq','Naum':'Na','Habacuque':'Hc','Sofonias':'Sf','Ageu':'Ag','Zacarias':'Zc','Malaquias':'Ml','Mateus':'Mt','Marcos':'Mc','Lucas':'Lc','João':'Jo','Atos':'At','Romanos':'Rm','1 Coríntios':'1Co','2 Coríntios':'2Co','Gálatas':'Gl','Efésios':'Ef','Filipenses':'Fp','Colossenses':'Cl','1 Tessalonicenses':'1Ts','2 Tessalonicenses':'2Ts','1 Timóteo':'1Tm','2 Timóteo':'2Tm','Tito':'Tt','Filemom':'Fm','Hebreus':'Hb','Tiago':'Tg','1 Pedro':'1Pe','2 Pedro':'2Pe','1 João':'1Jo','2 João':'2Jo','3 João':'3Jo','Judas':'Jd','Apocalipse':'Ap'}
P=json.load(open('../v2/planos.json'))
def caps(l):
    r=[]
    for p in l.split(';'):
        p=p.strip(); m=re.match(r'^(\d? ?[^\d]+?)\s+(\d+)(?:[–-](\d+))?$',p)
        if not m: print('?? leitura',p); continue
        b=AB[m[1].strip()]; a=int(m[2]); z=int(m[3] or a)
        r+=[(b,c) for c in range(a,z+1)]
    return r
C=[]
for f in 'abcd':
    for ln in open(f'cenas_{f}.txt',encoding='utf8'):
        ln=ln.rstrip('\n')
        if not ln or ln[0]=='#': continue
        q=ln.split('|')
        if len(q)!=6: print('LINHA RUIM',ln); continue
        b,c=q[0].rsplit(' ',1); C.append(dict(id=len(C)+1,ref=q[0],liv=b,cap=int(c),peso=int(q[1]),fundo=q[2],atores=[a for a in q[3].split(',') if a],fx=[a for a in q[4].split(',') if a],fala=q[5]))
sem=lambda d:1 if d<=8 else (d-9)//7+2
def semanas(pl):
    w=collections.OrderedDict()
    for r in P[pl]: w.setdefault(sem(r['dia']),[]).append(r)
    return w
def escolhe(rows,n=8):
    todos=[];ordem=0;porcap={}
    for i,r in enumerate(rows):
        for bc in caps(r['leitura']): porcap[bc]=(i,ordem); ordem+=1
    cand=[(porcap[(c['liv'],c['cap'])],c) for c in C if (c['liv'],c['cap']) in porcap]
    esc=[];nd=len(rows)
    fund=collections.Counter()
    def nota(c,d): return c['peso']*10-fund[c['fundo']]*7-(sum(1 for (di,_),e in esc if di==d))*4
    for d in range(nd):
        op=[x for x in cand if x[0][0]==d]
        if not op: continue
        m=max(op,key=lambda x:(nota(x[1],d),-x[0][1])); esc.append(m); fund[m[1]['fundo']]+=1
    while len(esc)<n:
        op=[x for x in cand if x not in esc]
        if not op: break
        m=max(op,key=lambda x:(nota(x[1],x[0][0]),-x[0][1])); esc.append(m); fund[m[1]['fundo']]+=1
    esc.sort(key=lambda x:x[0][1]); return esc,[d for d in range(nd) if not any(x[0][0]==d for x in cand)],len(cand)
if __name__=='__main__':
    usado=collections.Counter()
    N=int(sys.argv[1]) if len(sys.argv)>1 else 8
    for pl in P:
        for w,rows in semanas(pl).items():
            e,falta,nc=escolhe(rows,N)
            for x in e: usado[x[1]['id']]+=1
            rep=[f for f,k in collections.Counter(x[1]['fundo'] for x in e).items() if k>1]
            if falta or len(e)<7 or rep or '-v' in sys.argv: print(pl[:4],'S%d'%w,'dias',rows[0]['dia'],'-',rows[-1]['dia'],'cand',nc,'esc',len(e),'| dias sem cena:',[rows[d]['leitura'] for d in falta],'| fundo repetido',rep, ('| '+' '.join(x[1]['ref'].replace(' ','') for x in e)) if '-v' in sys.argv else '')
    U=[c for c in C if usado[c['id']]]
    f=collections.Counter(c['fundo'] for c in U); a=collections.Counter(k for c in U for q in c['atores'] for k in q.split('>'))
    print('cenas usadas',len(U),'de',len(C),'| fundos',len(f),'| figuras',len(a))
    json.dump(dict(cenas=U,fundos=f,figuras=a),open('usado.json','w'),ensure_ascii=False)
