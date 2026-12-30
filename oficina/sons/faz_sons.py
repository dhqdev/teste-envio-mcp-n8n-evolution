# efeitos feitos em casa: baque, tic, vupt, boing (e passos, recortado da gravação livre)
import numpy as np, subprocess, wave, os
SR=44100; O=os.path.dirname(os.path.abspath(__file__))+'/'; r=np.random.default_rng(7)
def grava(n,x,g=.8):
    x=x/np.abs(x).max()*g; f=int(.01*SR); x[-f:]*=np.linspace(1,0,f); w=wave.open(O+n+'.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype(np.int16).tobytes()); w.close(); subprocess.run(['ffmpeg','-v','error','-y','-i',O+n+'.wav','-b:a','64k',O+n+'.mp3'],check=True); os.remove(O+n+'.wav')
def passa(x,fc,tipo='baixa'): # filtro simples no domínio da frequência
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); H=1/np.sqrt(1+(f/fc)**6); X*=H if tipo=='baixa' else 1-H; return np.fft.irfft(X,len(x))
t=lambda d:np.arange(int(d*SR))/SR
# baque: papel grosso batendo na mesa
T=t(.42); f=150*np.exp(-T*16)+52; ph=2*np.pi*np.cumsum(f)/SR; x=np.sin(ph)*np.exp(-T*13)*.95+passa(r.normal(size=len(T)),1500)*np.exp(-T*60)*1.6+passa(r.normal(size=len(T)),500)*np.exp(-T*18)*.5; x[:40]*=np.linspace(0,1,40); grava('baque',x,.85)
# tic: caneta marcando a lista
T=t(.09); x=np.sin(2*np.pi*2100*T)*np.exp(-T*90)+.6*np.sin(2*np.pi*3400*T)*np.exp(-T*130)+passa(r.normal(size=len(T)),5000)*np.exp(-T*300)*.5; grava('tic',x,.55)
# vupt: coisa passando voando
T=t(.42); n=r.normal(size=len(T)); y=np.zeros(len(T)); st=0.; st2=0.; e=np.sin(np.pi*np.clip(T/.42,0,1))**1.6
for i in range(len(T)): # filtro que sobe e desce
    fc=500+2600*np.sin(np.pi*T[i]/.42)**1.3; g=2*np.sin(np.pi*fc/SR); st2+=g*st; h=n[i]-st2-.55*st; st+=g*h; y[i]=st
grava('vupt',y*e,.6)
# boing: mola
T=t(.55); f=190+150*T/.55+np.sin(2*np.pi*17*T)*38*np.exp(-T*3); ph=2*np.pi*np.cumsum(f)/SR; x=(np.sin(ph)+.35*np.sin(2*ph)+.15*np.sin(3*ph))*np.exp(-T*6.5); x[:120]*=np.linspace(0,1,120); grava('boing',x,.6)
# passos: toc-toc de bonequinho andando
T=t(.72); x=np.zeros(len(T))
for i in range(5):
    a=int(i*.135*SR); d=t(.09); f0=(560,455)[i%2]; g=(np.sin(2*np.pi*f0*d)+.4*np.sin(2*np.pi*f0*2.3*d))*np.exp(-d*62)+passa(r.normal(size=len(d)),2600)*np.exp(-d*120)*.5; x[a:a+len(d)]+=g*(1,.8,.85,.65,.5)[i]
grava('passos',x,.45)
