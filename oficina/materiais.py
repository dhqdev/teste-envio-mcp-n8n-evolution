# monta o que o fluxo do n8n baixa: video/motor.json (letras + desenho), video/som.json (programas de áudio + efeitos) e dados/video-*.json (roteiros)
import json,base64,re,os,glob,subprocess
O=os.path.dirname(os.path.abspath(__file__))+'/'; V=O+'../video/'; D=O+'../dados/'; b=lambda f:base64.b64encode(open(f,'rb').read()).decode()
def puro(s): return re.sub(r'[\u0100-\uffff]',lambda m:'\\u%04x'%ord(m[0]),re.sub(r'[\U00010000-\U0010ffff]',lambda m:''.join('\\u%04x'%x for x in (0xd800+((ord(m[0])-0x10000)>>10),0xdc00+((ord(m[0])-0x10000)&0x3ff))),s))
css=''.join('@font-face{font-family:"Baloo 2";font-weight:%s;src:url(data:font/woff2;base64,%s)}'%(p,b(O+'letras/baloo-2-latin-%s-normal.woff2'%p)) for p in('700','800'))
motor=puro('\n'.join(open(O+'desenho/%s.js'%n,encoding='utf8').read() for n in('motor','gente','bichos','coisas','extras','fundos')))
json.dump(dict(css=css,motor=motor),open(V+'motor.json','w',encoding='utf8'),ensure_ascii=False)
# os programas de áudio (Mediabunny) já estão dentro do som.json: aqui só trocam a trilha e os efeitos
som=json.load(open(V+'som.json',encoding='utf8')); som['trilha']=puro(open(O+'sons/trilha.js',encoding='utf8').read()); som['sons']={os.path.basename(f)[:-4]:b(f) for f in sorted(glob.glob(O+'sons/*.mp3'))}
json.dump(som,open(V+'som.json','w',encoding='utf8'),ensure_ascii=False)
subprocess.run(['node','-e',"const m=require(process.argv[1]+'monta.js'),fs=require('fs'),D=process.argv[2];fs.writeFileSync(D+'video-cenas.json',JSON.stringify(Object.values(m.cenas),null,1));fs.writeFileSync(D+'video-semanas.json',JSON.stringify(m.semanas.map(({gancho,...s})=>({...s,cenas:s.cenas.join('; ')})),null,1))",O,D],check=True)
print({f:os.path.getsize(f)//1024 for f in (V+'motor.json',V+'som.json',D+'video-cenas.json',D+'video-semanas.json')})
