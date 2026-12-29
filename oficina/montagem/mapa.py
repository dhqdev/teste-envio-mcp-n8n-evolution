# gera mapa/*.md no GitHub: as 52 semanas com a capa, as cenas (miniaturas), os textos e a pergunta
import json,os,glob,datetime,cv2
W=os.path.dirname(os.path.abspath(__file__))+'/'; R='/home/user/teste-envio-mcp-n8n-evolution/mapa/'
for d in ('cenas','capas'): os.makedirs(R+d,exist_ok=True)
T=json.load(open(W+'tabelas.json')); CEN={c['ref']:c for c in T['cenas']}; novas=0
def mini(o,d,w):
    global novas
    if not os.path.exists(o): return False
    if not os.path.exists(d) or os.path.getmtime(d)<os.path.getmtime(o): a=cv2.imread(o); cv2.imwrite(d,cv2.resize(a,(w,round(w*a.shape[0]/a.shape[1])),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,80]); novas+=1
    return True
SEM={}
for p,nome in (('cronologica','ordem cronológica'),('alfabetica','ordem alfabética')):
    L=[f'# Mapa das 26 semanas: {nome}','','Cada semana vira um desenho animado, pronto no sábado. Aqui dá para conferir a capa, as cenas, as falas, a lição e a pergunta do debate.','','[Voltar para o começo](../README.md) · '+('[Ver a ordem alfabética](alfabetica.md)' if p[0]=='c' else '[Ver a ordem cronológica](cronologica.md)'),'']; tot=ok=0
    for s in [s for s in T['semanas'] if s['plano']==p]:
        n=s['semana']; sab=datetime.date(2027,1,9)+datetime.timedelta(days=7*(n-1)); k=('c' if p[0]=='c' else 'a')+str(n); refs=[r.strip() for r in s['cenas'].split(';')]
        L+=[f"## Semana {n}: {s['titulo']}",'',f"Sábado, {sab:%d/%m/%Y} · {s['lido']} · dias {s['dias']}",'']; cel=[]
        if mini(W+f'lab/capas/{k}.jpg',R+f'capas/{k}.webp',360): cel.append(f'<img src="capas/{k}.webp" width="180"><br><b>Capa</b>')
        for r in refs:
            c=CEN[r]; tot+=1; b=c['arquivo'][2:-5]; foi=c['pronta'] and mini(W+f'lab/fotos/c_{b}.jpg',R+f'cenas/{b}.webp',300); ok+=bool(foi)
            cel.append((f'<img src="cenas/{b}.webp" width="180"><br>' if foi else '🎨 <i>sendo pintada</i><br>')+f"<b>{c['capitulo']}</b><br>{c['fala']}")
        L.append('<table>')
        for i in range(0,len(cel),3): L.append('<tr>'+''.join(f'<td width="33%" valign="top">{x}</td>' for x in cel[i:i+3])+'</tr>')
        L+=['</table>','',f"**O que fica para nós:** {s['licao']}",'',f"**Pergunta para o debate:** {s['pergunta']}",'']
    SEM[p]=(ok,tot); open(R+p+'.md','w',encoding='utf8').write('\n'.join(L)+'\n')
usados={os.path.basename(f) for f in glob.glob(R+'cenas/*.webp')}
print('mapa: miniaturas novas',novas,'| cenas prontas',SEM)
