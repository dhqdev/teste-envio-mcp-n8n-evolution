# junta o que é comum a todos os vídeos: base (papel, letras, motor) e som (programas, efeitos)   -> prontos/base_vN.json, prontos/som_vN.json
import json,base64,re,os,glob,sys
B=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; O=B+'montagem/prontos/'; os.makedirs(O,exist_ok=True); b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
def puro(s): return re.sub(r'[\u0100-\uffff]',lambda m:'\\u%04x'%ord(m[0]),re.sub(r'[\U00010000-\U0010ffff]',lambda m:''.join('\\u%04x'%x for x in (0xd800+((ord(m[0])-0x10000)>>10),0xdc00+((ord(m[0])-0x10000)&0x3ff))),s))
base=json.load(open(B+'motor/base.json')); F=B+'motor/fontes/'
base['css']='@font-face{font-family:"Baloo 2";font-weight:700;src:url(data:font/woff2;base64,%s)}@font-face{font-family:"Londrina Solid";font-weight:900;src:url(data:font/woff2;base64,%s)}'%(b(F+'baloo.woff2'),b(F+'londrina.woff2'))
base['motor']=puro(open(B+'motor/motor.js',encoding='utf8').read())
json.dump(base,open(O+'base.json','w',encoding='utf8'),ensure_ascii=False)
D=B+'v2/dl/'; som=dict(bib1=puro(open(D+'x_mediabunny-1.66.8/package/dist/bundles/mediabunny.min.cjs',encoding='utf8').read()),bib2=puro(open(D+'x_mediabunny-aac-encoder-1.66.8/package/dist/bundles/mediabunny-aac-encoder.min.js',encoding='utf8').read()),trilha=puro(open(B+'som/trilha.js',encoding='utf8').read()),sons={os.path.basename(f)[:-4]:b(f) for f in glob.glob(B+'som/*.mp3')})
json.dump(som,open(O+'som.json','w',encoding='utf8'),ensure_ascii=False)
print({k:os.path.getsize(O+k)//1024 for k in('base.json','som.json')},sorted(som['sons']))
