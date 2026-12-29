# fica pintando o que estiver em fila.json (na ordem) e que ainda não existe em arte/
import json,time,os,sys
import numpy as np, openvino_genai as g
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); A=D+'/arte'; os.makedirs(A,exist_ok=True)
cfg={'PERFORMANCE_HINT':'LATENCY'}
p=g.Text2ImagePipeline(D+'/klein8','CPU',**cfg); print('pronto',time.strftime('%H:%M:%S'),flush=True)
falhas={}
while True:
    if os.path.exists(D+'/PARE'): print('parado',flush=True); break
    try: q=json.load(open(D+'/fila.json'))
    except Exception as e: time.sleep(2); continue
    q=[i for i in q if not os.path.exists(f"{A}/{i['n']}.png") and falhas.get(i['n'],0)<2]
    if not q: time.sleep(5); continue
    i=q[0]; t=time.time()
    try:
        im=p.generate(i['p'],num_inference_steps=i.get('passos',4),width=i['w'],height=i['h'],rng_seed=i.get('seed',7),max_sequence_length=i.get('txt',320))
        a=im.data[0]
        if a.std()<8: raise Exception('imagem vazia')
        Image.fromarray(a).save(f"{A}/{i['n']}.tmp.png"); os.replace(f"{A}/{i['n']}.tmp.png",f"{A}/{i['n']}.png"); print(time.strftime('%H:%M:%S'),i['n'],round(time.time()-t),'s | faltam',len(q)-1,flush=True)
    except Exception as e: falhas[i['n']]=falhas.get(i['n'],0)+1; print('ERRO',i['n'],str(e)[:300],flush=True)
