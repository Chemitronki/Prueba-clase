import wave, os, json, sys, numpy as np, soundfile as sf
from piper import PiperVoice, SynthesisConfig
from scipy.signal import butter, lfilter, fftconvolve
LINES=[
('H1','La corona pesaba más los días de lluvia.'),
('K1','Citadel. Torres de metal y piedra entrelazadas como raíces gigantes. Y en lo más alto, un rey que no consigue dormir.'),
('K2','Killian lleva diecinueve años gobernando. Y diecinueve años cargando con lo mismo: el día en que hundió su espada en el pecho de su propio hijo.'),
('C1','Hoy, el consejo habla de la frontera con Selvarium.'),
('C2','Movimiento inusual, dice Andon, su consejero. Contrabandistas, probablemente. O algo peor.'),
('C3','Y propone sacar los hombres de la guardia de palacio. Unos cuantos no se echarán en falta.'),
('C4','Killian lo piensa. Es una idea que lleva semanas rondándole, pequeña e incómoda como una piedra en la bota.'),
('C5','Pero hoy no. Hoy es un aniversario, y la lluvia golpea los cristales.'),
('A1','Andon se queda el último. Habla bajo, como un amigo.'),
('A2','Sé qué día es hoy, majestad. Erais un buen padre. Hicisteis lo que había que hacer.'),
('A3','Nadie con sentido común lo sabe, piensa Killian. Pero solo dice: puedes retirarte.'),
('A4','Andon se va, y deja tras de sí un perfume dulzón. Esa noche, a Killian le huele a flor podrida.'),
('W1','Killian se queda solo, mirando su ciudad: las forjas, las murallas, los cañones de energía dormidos.'),
('W2','Más allá, invisible en la oscuridad, Selvarium. Y allí, un niño al que mandó lejos para protegerlo.'),
('W3','De todo esto. De sí mismo, sobre todo.'),
('W4','Saca un retrato gastado: una mujer de cabello plateado y ojos como el cielo antes de una tormenta.'),
('W5','Perdóname, murmura. Por el hijo que maté creyendo que era lo correcto. Y por el hijo que escondo, creyendo lo mismo.'),
('N1','Fuera, un rayo ilumina las montañas del Averno, tan lejanas que nadie debería verlas desde Citadel.'),
('N2','Y muy lejos, en una cueva iluminada por lava y odio viejo, alguien acaba de recibir noticias.'),
('N3','Un chico de Selvarium, con una puntería imposible.'),
('N4','Y esa noche, por primera vez en mucho tiempo, Nefestus sonrió.'),
('Z4','Argonia. Sangre de Cielo y Fuego.'),
('Z5','Capítulo dos. Killian.'),
('Z6','La novela completa está en Amazon. Muy pronto, el capítulo tres: Nefestus.'),
]
FIRSTS={'K1','C1','A1','W1','N1','Z4','Z6'}
GAP={'K2':0.5,'C5':0.6,'W3':0.45,'N3':0.5,'N4':0.7}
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
chords=[[220,261.63,329.63,440],[174.61,207.65,261.63,349.23],[164.81,196,246.94,329.63],[196,233.08,293.66,392]]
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
for (a_,b_) in ((cue['W1']['t0'],cue['W5']['t1']),(cue['K1']['t0'],cue['K2']['t1'])):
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
for k_ in ('K1','C1','A1','W1','N1','Z4'): boom(cue[k_]['t0']-0.3,0.5 if k_!='Z4' else 1.0,90 if k_=='Z4' else 70)
boom(cue['N1']['t0']+0.4,0.9,60); boom(cue['N4']['t0']+0.3,0.9,50)
for k_ in ('A2','A4'): boom(cue[k_]['t0'],0.3,110)
i0=int(cue['N2']['t0']*SR); i1=int(cue['N4']['t0']*SR); L=i1-i0; s=np.arange(L)/SR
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
sf.write('mix_raw.wav',out.astype(np.float32),SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','mix_raw.wav','-ar','44100','mix.wav'])
json.dump(dict(tl=tl,total=total),open('timeline.json','w'),ensure_ascii=False,indent=1)
print('total',round(total,1)); print(' '.join(f"{p['id']}:{p['t0']}" for p in tl))
