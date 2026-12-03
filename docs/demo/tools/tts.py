import json, re, sys, wave
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
voice=sys.argv[1] if len(sys.argv)>1 else 'af_heart'
speed=float(sys.argv[2]) if len(sys.argv)>2 else 0.96
k=Kokoro('/workspace/gateway-process/tts-models/kokoro-v1.0.onnx','/workspace/gateway-process/tts-models/voices-v1.0.bin')
sc=json.load(open('script.json'))
def spoken(t):
    t=t.replace('meditatione','meh-dih-tah-tee-OH-neh').replace('LUMINA','Loo-mee-nah').replace('Nuremberg','New-rem-burg').replace('1541','fifteen forty-one').replace('Kiro','Keero')
    return t
tot=0
for s in sc:
    parts=re.split(r'(?<=[.?!:])\s+', s['text'])
    chunks=[]; marks=[]; pos=0.0
    for p in parts:
        a,sr=k.create(spoken(p),voice=voice,speed=speed,lang='en-us')
        marks.append([round(pos,2), round(pos+len(a)/sr,2), p]); pos+=len(a)/sr+0.28
        chunks.append(a); chunks.append(np.zeros(int(sr*0.28),dtype=np.float32))
    a=np.concatenate(chunks[:-1])
    sf.write(f"audio/{s['id']}.wav",a,sr)
    d=len(a)/sr; s['dur']=round(d,2); s['sentences']=marks; tot+=d
    print(s['id'],round(d,1))
json.dump(sc,open('script.timed.json','w'),indent=1)
print('total',round(tot,1))
