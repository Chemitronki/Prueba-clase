import wave, os, json, sys, numpy as np, soundfile as sf
from piper import PiperVoice, SynthesisConfig
from scipy.signal import butter, lfilter, fftconvolve
LINES=[
('H1','Hay paces que no nacen del amor, sino del cansancio.'),
('M1','Hubo un tiempo en que Argonia fue un solo reino, gobernado por cuatro reyes en perfecto equilibrio.'),
('M2','El Cielo, de los elfos, guardaba el Lumix puro.'),
('M3','Citadel, de los humanos, levantaba la ley y las ciudades.'),
('M4','Selvarium, el bosque salvaje, protegía la vida.'),
('M5','Y el Averno, el reino del fuego, forjaba las armas.'),
('M6','Pero cada reino quiso usar el Lumix a su manera, y la guerra duró cincuenta años.'),
('M7','Ardieron ciudades. Murieron bosques. Y la paz que llegó después no fue amor. Fue puro agotamiento.'),
('M8','Ese tratado sigue vigente tres siglos después.'),
('F1','En lo más profundo de Selvarium, un chico de dieciocho años lleva tres horas sin moverse.'),
('F2','Se llama Clover. Y hoy, por fin, va a cazar al jabalí más listo del valle.'),
('F3','Un jabalí viejo, con una cicatriz en el lomo.'),
('F4','Una sola flecha.'),
('F5','El bosque entero contuvo la respiración.'),
('G1','Detrás de él, alguien se ríe. Es Aguja, su maestro: casi sesenta inviernos, una rodilla que cruje y una pipa siempre vacía.'),
('G2','Aguja lo recogió de niño. Clover no sabe nada de sus padres. Ni un nombre. Ni un rostro.'),
('G3','Hoy llega a Puerto Ceniza un capitán de Citadel, en busca de arqueros para el ejército del rey.'),
('G4','Es una locura, dice Aguja. Citadel valorará tu puntería, tu obediencia y tu utilidad, por ese orden.'),
('G5','Y el día que dejes de ser útil, serás solo un chico más, sin ejército y sin bosque.'),
('G6','No pienso dejar de serlo, responde Clover.'),
('G7','Todo el mundo dice eso, murmura el viejo, antes de dejar de serlo.'),
('P1','Puerto Ceniza. Veinte cabañas y un muelle de madera gris.'),
('P2','Y entre los aldeanos, un capitán de casaca azul y ojos fríos, que mide a los hombres como se mide un caballo.'),
('P3','¿Nombre?, pregunta. Clover. Hijo de nadie que yo conozca.'),
('T1','Tres dianas.'),('T2','Veinte pasos.'),('T3','Cuarenta.'),('T4','Sesenta.'),
('T5','Las dos primeras flechas dan en el centro.'),
('W1','Y al soltar la última, el viento se curva.'),
('W2','Un viento que no debería estar ahí. Un viento que dobla el aire alrededor de la flecha.'),
('W3','Clover siente el peso del mundo entero, apoyado en la punta.'),
('Z1','Aceptable, dice el capitán. Mañana, al amanecer, sale la partida hacia Citadel.'),
('Z2','Clover piensa que son solo nervios. Tiene dieciocho años y el mundo entero abriéndose ante él.'),
('Z3','Se equivocaba, por supuesto.'),
('Z4','Argonia. Sangre de Cielo y Fuego.'),
('Z5','Capítulo uno. El arquero de Selvarium.'),
('Z6','La novela completa está en Amazon. Muy pronto, el capítulo dos: Killian.'),
]
FIRSTS={'M1','F1','G1','P1','T1','W1','Z1','Z4','Z6'}
GAP={'M2':0.5,'M3':0.5,'M4':0.5,'M5':0.5,'T2':0.5,'T3':0.5,'T4':0.5,'F4':0.7,'F5':0.5,'Z3':0.7,'T5':0.6}
voice=sys.argv[1] if len(sys.argv)>1 else 'davefx'
if voice=='davefx':
    pv=PiperVoice.load('/home/claude/serie/tts2/vits-piper-es_ES-davefx-medium/es_ES-davefx-medium.onnx'); sid=None
else:
    pv=PiperVoice.load('/home/claude/serie/tts2/vits-piper-es_ES-sharvard-medium/es_ES-sharvard-medium.onnx'); sid=int(voice[-1])
SR=pv.config.sample_rate
def synth(t):
    cfg=SynthesisConfig(length_scale=1.12,noise_scale=0.55,noise_w_scale=0.7,**({'speaker_id':sid} if sid is not None else {}))
    out=[]
    for ch in pv.synthesize(t,syn_config=cfg): out.append(ch.audio_float_array)
    s=np.concatenate(out).astype(np.float32)
    idx=np.where(np.abs(s)>0.01)[0]; return s[idx[0]:idx[-1]+1]
t=0.9; tl=[]; chunks=[]
for k,(i,txt) in enumerate(LINES):
    if k>0: t+= 0.95 if i in FIRSTS else GAP.get(i,0.38)
    s=synth(txt); d=len(s)/SR
    tl.append(dict(id=i,text=txt,t0=round(t,3),t1=round(t+d,3))); chunks.append((t,s)); t+=d
total=t+4.5
n=int(total*SR); v=np.zeros(n,np.float32)
for st,s in chunks: v[int(st*SR):int(st*SR)+len(s)]+=s
v=v/np.abs(v).max()*0.9
cue={p['id']:p for p in tl}
# ---- música
rnd=np.random.RandomState(7); tt=np.arange(n)/SR
def lp(x,fc):
    b,a=butter(2,fc/(SR/2)); return lfilter(b,a,x)
chords=[[220,261.63,329.63,440],[174.61,220,261.63,349.23],[196,261.63,329.63,392],[196,246.94,293.66,392]]
bar=6.0; pad=np.zeros(n,np.float32); bass=np.zeros(n,np.float32)
for bi in range(int(total/bar)+1):
    ch=chords[bi%4]; t0=bi*bar; i0=int(t0*SR); i1=min(n,int((t0+bar+1.2)*SR))
    if i0>=n: break
    seg=tt[i0:i1]-t0; env=np.minimum(1,seg/1.6)*np.exp(-np.maximum(0,seg-bar)*2.2); s=np.zeros(len(seg))
    for f in ch:
        for det in (-0.004,0,0.004):
            ff=f*(1+det); s+=np.sin(2*np.pi*ff*seg+0.3*np.sin(2*np.pi*0.2*seg))+0.35*np.sin(2*np.pi*2*ff*seg)
    pad[i0:i1]+=(s*env*0.05).astype(np.float32)
    bass[i0:i1]+=(np.sin(2*np.pi*ch[0]/4*seg)*env*0.22).astype(np.float32)
pad=lp(pad,1800)
arp=np.zeros(n,np.float32)
def pluck(t0,f,a=0.07):
    i0=int(t0*SR); L=int(1.6*SR)
    if i0+L>n: return
    s=np.arange(L)/SR; arp[i0:i0+L]+=(np.sin(2*np.pi*f*s)*np.exp(-s*3.2)*a+0.4*a*np.sin(2*np.pi*2*f*s)*np.exp(-s*5)).astype(np.float32)
for (a_,b_) in ((cue['F1']['t0'],cue['F5']['t1']),(cue['P1']['t0'],cue['T5']['t1'])):
    tcur=a_; k=0
    while tcur<b_:
        ch=chords[int(tcur//bar)%4]; pluck(tcur,ch[k%4]*2); k+=1; tcur+=0.75
hits=np.zeros(n,np.float32)
def boom(t0,amp=.9,f0=70):
    i0=int(t0*SR)
    if i0>=n: return
    L=min(int(2.2*SR),n-i0); s=np.arange(L)/SR; fr=f0*np.exp(-s*2.5)+38; ph=2*np.pi*np.cumsum(fr)/SR
    hits[i0:i0+L]+=(np.sin(ph)*np.exp(-s*2.2)*amp+rnd.randn(L)*np.exp(-s*30)*0.12).astype(np.float32)
boom(cue['H1']['t0']+0.2,0.7)
for k_ in ('M1','F1','G1','P1','T1','W1','Z4'): boom(cue[k_]['t0']-0.3,0.5 if k_!='Z4' else 1.0,90 if k_=='Z4' else 70)
boom(cue['M7']['t0']+2.0,0.8); boom(cue['F4']['t0']+0.9,0.8,140)
for k_ in ('T2','T3','T4'): boom(cue[k_]['t0'],0.35,110)
i0=int(cue['W3']['t0']*SR); i1=int(cue['Z1']['t0']*SR); L=i1-i0; s=np.arange(L)/SR
fr=200*np.exp(s/(L/SR)*1.6); riser=np.sin(2*np.pi*np.cumsum(fr)/SR)*(s/(L/SR))**2*0.10+lp(rnd.randn(L),4000)*(s/(L/SR))**3*0.12
rr=np.zeros(n,np.float32); rr[i0:i1]=riser
mix=pad+bass+arp+hits*0.8+rr
irL=int(2.4*SR); ir=lp(rnd.randn(irL)*np.exp(-np.arange(irL)/SR*2.0),5000).astype(np.float32)*0.012
mix=mix*0.65+fftconvolve(mix,ir)[:n].astype(np.float32)
fo=int(3.0*SR); mix[-fo:]*=np.linspace(1,0,fo); mix=mix/np.abs(mix).max()*0.85
from scipy.ndimage import uniform_filter1d
env=np.clip(uniform_filter1d(np.abs(v),int(0.25*SR))/0.08,0,1)
out=v+mix*0.34*(1-0.55*env); out=out/np.abs(out).max()*0.93
import subprocess
sf.write('mix2_raw.wav',out.astype(np.float32),SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','mix2_raw.wav','-ar','44100','mix2.wav'])
json.dump(dict(tl=tl,total=total),open('timeline2.json','w'),ensure_ascii=False,indent=1)
print('total',round(total,1)); print(' '.join(f"{p['id']}:{p['t0']}" for p in tl))
