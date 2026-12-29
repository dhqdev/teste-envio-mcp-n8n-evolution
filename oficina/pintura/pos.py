# processa só o que é novo: recorta, acha rostos/olhos e faz as camadas de profundidade
import os,sys,json,subprocess
D=os.path.dirname(os.path.abspath(__file__)); fila={i['n']:i for i in json.load(open(D+'/fila.json'))}; t=lambda f:os.path.getmtime(f) if os.path.exists(f) else 0
cort=json.load(open(D+'/cortes.json')) if os.path.exists(D+'/cortes.json') else {}; tc=t(D+'/cortes.json'); est=json.load(open(D+'/pos.json')) if os.path.exists(D+'/pos.json') else {}
S,F,O=[],[],[]
for n,i in fila.items():
    a=f'{D}/arte/{n}.png'
    if not os.path.exists(a) or n=='f_papel': continue
    ch=[round(t(a)),json.dumps(cort.get(n)),i.get('cel')]
    if est.get(n)==ch: continue
    est[n]=ch; (F if n[:2]=='f_' else S).append(n)
    if n[:2]=='s_': O+=[c for c in cort.get(n,{}).get('ordem',i['cel']) if c not in cort.get(n,{}).get('pula',[]) and not c.startswith(('ui.','fx.'))]
P=D+'/venv/bin/python'
if S: subprocess.run([P,'recorta.py']+S,cwd=D)
if O: subprocess.run([P,'olhos.py']+O,cwd=D,stdout=subprocess.DEVNULL)
if F: subprocess.run([P,'camadas.py']+[n[2:] for n in F],cwd=D)
json.dump(est,open(D+'/pos.json','w')); print('novas folhas',S,'\nnovos fundos',F); open(D+'/novas.txt','w').write('\n'.join(O))
