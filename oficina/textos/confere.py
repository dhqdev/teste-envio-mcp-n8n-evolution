import json,collections,re
from escolhe import C,P,caps,semanas
D={c['ref'].replace(' ',''):c for c in C}; assert len(D)==len(C),'ref repetida'
NOME={'c':'cronologica','a':'alfabetica'}; usado=collections.Counter(); S=[]; ruim=0
for ln in open('semanas.txt',encoding='utf8'):
    if ln[0]=='#': continue
    q=ln.rstrip('\n').split('|'); assert len(q)==6,ln; pl,w,refs,ti,li,pe=q; w=int(w); rows=semanas(NOME[pl])[w]
    onde={};o=0
    for i,r in enumerate(rows):
        for bc in caps(r['leitura']): onde[bc]=(i,o);o+=1
    cs=[]
    for r in refs.split():
        if r not in D: print('NAO EXISTE',pl,w,r); ruim+=1; continue
        c=D[r]; k=(c['liv'],c['cap'])
        if k not in onde: print('FORA DA SEMANA',pl,w,r); ruim+=1; continue
        cs.append((onde[k],c)); usado[r]+=1
    if [x[0][1] for x in cs]!=sorted(x[0][1] for x in cs): print('ORDEM',pl,w); ruim+=1
    dias={x[0][0] for x in cs}; f=[rows[i]['leitura'] for i in range(len(rows)) if i not in dias]
    if f: print('DIA SEM CENA',pl,w,f); ruim+=1
    rep=[a for a,k in collections.Counter(x[1]['fundo'] for x in cs).items() if k>1]
    if rep: print('fundo repetido',pl,w,rep)
    for nome,t,mx in(('titulo',ti,32),('licao',li,125),('pergunta',pe,125)):
        if len(t)>mx: print('longo',nome,pl,w,len(t),t)
    S.append(dict(plano=NOME[pl],semana=w,dias=[rows[0]['dia'],rows[-1]['dia']],faixa=rows[0]['leitura']+' … '+rows[-1]['leitura'],cenas=[x[1]['ref'] for x in cs],titulo=ti,licao=li,pergunta=pe))
for c in C:
    if len(c['fala'])>118: print('fala longa',c['ref'],len(c['fala']),c['fala'])
U=[D[r] for r in D if usado[r]]; f=collections.Counter(k for c in U for k in c['fundo'].split('/')); a=collections.Counter(k for c in U for q in c['atores'] for k in q.strip('/').split('>') if k)
print('semanas',len(S),'problemas',ruim,'| cenas usadas',len(U),'| fundos',len(f),'| figuras',len(a)); json.dump(dict(cenas=U,fundos=f,figuras=a,semanas=S,todas=C),open('usado.json','w'),ensure_ascii=False)
print('FUNDOS',' '.join(f'{k}:{v}' for k,v in f.most_common())); print('FIGURAS',' '.join(sorted(a)))
