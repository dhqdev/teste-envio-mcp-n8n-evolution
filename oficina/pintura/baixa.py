import os,sys,time
os.environ['HF_HUB_DISABLE_TELEMETRY']='1'; os.environ['HF_HUB_DISABLE_XET']='1'
from huggingface_hub import snapshot_download
t=time.time()
for i in range(6):
    try:
        print(snapshot_download(sys.argv[1],local_dir=sys.argv[2],max_workers=6)); print('ok',round(time.time()-t),'s'); break
    except Exception as e: print('falhou',i,str(e)[:300]); time.sleep(5*(i+1))
