# deixa todos os efeitos com volume parecido, curtos e leves
S=../musica/sfx; f(){ ffmpeg -v error -y -ss ${3:-0} -t ${4:-12} -i $S/$2 -af "${5:+$5,}loudnorm=I=${6:--26}:TP=-3:LRA=9,afade=t=in:d=0.03,areverse,afade=t=in:d=0.12,areverse" -ar 44100 -ac ${7:-1} -b:a ${8:-64k} $1.mp3; }
f passaros passaros.wav 2 14 "highpass=f=500" -28 2 80k & f chuva chuva.wav 0 13 "" -26 2 80k & f trovao trovao.wav 0.6 9 "" -20 & f mar mar.wav 6 16 "" -27 2 80k & f ondas ondas.wav 0 16 "" -25 2 80k & f fogo fogo.wav 1 13 "highpass=f=90" -26 &
f noite noite.wav 0 14 "highpass=f=1800,lowpass=f=9000" -30 & wait
f riacho riacho.wav 1 14 "" -28 2 80k & f vento vento.wav 0 15 "highpass=f=70" -26 2 80k & f neve neve.mp3 0 4.9 "" -27 & f povo povo.mp3 0 12 "" -27 & f festa festa.mp3 0 3.4 "" -22 & f palmas palmas.mp3 0 6.5 "" -22 & wait
f folha folha2.mp3 0 1.6 "" -20 & f folha1 folha1.mp3 0 1 "" -20 & f brilho brilho.mp3 0 1.3 "" -22 & f magia magia.mp3 0 2 "" -22 & f harpa harpa.mp3 0 2.9 "" -21 & f sino sino.mp3 0 2 "" -21 & f coro coro.mp3 0 4 "" -23 2 80k & f trombeta trombeta.mp3 0 2.1 "" -21 & f camelo camelo.mp3 0 3.6 "" -24 & f pop pop.mp3 0 .7 "" -20 & wait
