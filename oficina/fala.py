# voz de teste, só para conferir aqui (no n8n a voz é a do edge-tts): python fala.py saida.mp3 "texto" [saida2 "texto2" ...]
# precisa do modelo aberto Kokoro (kokoro.onnx e voices.bin) em .lab/kokoro/
import sys,os,soundfile as sf,subprocess
from kokoro_onnx import Kokoro
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'.lab/kokoro/'); k=Kokoro(V+'kokoro.onnx',V+'voices.bin'); a=sys.argv[1:]
for f,t in zip(a[::2],a[1::2]):
    x,sr=k.create(t,voice='pf_dora',speed=.97,lang='pt-br'); sf.write(f+'.wav',x,sr); subprocess.run(['ffmpeg','-v','error','-y','-i',f+'.wav','-b:a','48k','-ar','24000','-ac','1',f]); os.remove(f+'.wav'); print(f,round(len(x)/sr,2))
