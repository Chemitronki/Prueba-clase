import subprocess, numpy as np, sys
f=sys.argv[1]; w,h=135,240
p=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={w}:{h}','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True)
a=np.frombuffer(p.stdout,np.uint8).reshape(-1,h,w).astype(float)
d=np.array([abs(a[i+1]-a[i]).mean() for i in range(len(a)-1)])
bad=[i+1 for i in range(len(d)-1) if d[i]>8 and d[i+1]>8 and abs(a[i]-a[i+2]).mean()<0.5*min(d[i],d[i+1])]
print(len(a),'frames; malos:',bad)
