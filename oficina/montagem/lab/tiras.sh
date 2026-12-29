#!/bin/bash
# folha de contato: tiras.sh video.mp4 saida.jpg quadros_por_linha intervalo_s [largura]
ffmpeg -v error -y -i "$1" -vf "fps=1/$4,scale=${5:-270}:-1,tile=$3x$(python3 -c "
import subprocess,math
d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','$1'],capture_output=True,text=True).stdout)
print(max(1,math.ceil(d/$4/$3)))")" -frames:v 1 -q:v 4 "$2"
