import wave, os, json, sys, numpy as np, soundfile as sf
from piper import PiperVoice, SynthesisConfig
from scipy.signal import butter, lfilter, fftconvolve
LINES=[
('H1','El fuego no quemaba a Nefestus desde hacía mucho tiempo.'),
('D1','El Averno. Ríos de lava que lo iluminan todo, y un cielo cubierto de humo donde nunca es del todo de noche.'),
('D2','Un lugar donde nadie debería vivir. Y sin embargo, miles lo hacen.'),
('D3','Y en el centro, una fortaleza construida alrededor de un foso de lava. Allí reina Nefestus.'),
('F1','Su general, Fénix, entra en la cámara con la armadura aún manchada de ceniza.'),
('F2','Mi señor. Traigo noticias de la frontera con Selvarium. Un reclutador de Citadel ha alistado a un muchacho. Un arquero.'),
('F3','Argonia está llena de arqueros, responde Nefestus. No me molestes con cada chico que sabe sostener un arco.'),
('F4','Este disparó a sesenta pasos, mi señor, con el viento torciéndose alrededor de la flecha.'),
('F5','Nefestus gira la cabeza, muy despacio. Y sus ojos arden como brasas.'),
('G1','Media aldea lo vio. Dicen que fue suerte. Pero yo no creo en la suerte, mi señor. No a sesenta pasos.'),
('G2','Nefestus camina hasta el borde del foso, donde el calor carbonizaría a cualquier otro.'),
('G3','Un Eco. En Selvarium, de entre todos los lugares: la firma de un Lumix que despierta sin que su portador sepa siquiera que lo lleva dentro.'),
('G4','Quiero saberlo todo sobre ese muchacho. Nombre, aldea, familia. Sobre todo la familia.'),
('G5','Puede ser muchas cosas, Fénix. Una amenaza. Una herramienta. O la prueba de que el Cielo no es tan puro como cree.'),
('G6','Enviad a alguien a Puerto Ceniza. Que solo observe y escuche.'),
('S1','Y entonces su voz cambia. Más baja, más lejana.'),
('S2','¿Sabes qué día es hoy, Fénix? Hace diecinueve años, mi padre me atravesó con su espada y ordenó arrojar mi cuerpo a este mismo fuego.'),
('S3','Y aquí sigo. Ardiendo, pero vivo. Esperando.'),
('S4','A que mi padre entienda que un hijo no deja de serlo solo porque uno decida clavarle una espada.'),
('S5','Mi madre no quiere que sea paciente. Mi madre lleva todo este tiempo susurrándome en sueños que ya he esperado demasiado.'),
('T1','Solo, Nefestus extiende la mano, y las llamas se inclinan hacia él como flores buscando el sol.'),
('T2','Pronto sabrás que el fuego no olvida, padre. Y que tampoco perdona.'),
('T3','En la oscuridad de los túneles, un espía ya parte hacia Puerto Ceniza, tras un muchacho llamado Clover.'),
('T4','Y dos reyes, uno de carne y otro de fuego, piensan en él sin saber que piensan en lo mismo.'),
('Z4','Argonia. Sangre de Cielo y Fuego.'),
('Z5','Capítulo tres. Nefestus.'),
('Z6','La novela completa está en Amazon. Muy pronto, el capítulo cuatro: Clover.'),
]
FIRSTS={'D1','F1','G1','S1','T1','T3','Z4','Z6'}
GAP={'D3':0.5,'F5':0.6,'G6':0.5,'S2':0.55,'S4':0.5,'T2':0.5,'T4':0.5}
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
chords=[[196,233.08,293.66,392],[174.61,207.65,261.63,349.23],[164.81,196,246.94,329.63],[155.56,196,233.08,311.13]]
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
for (a_,b_) in ((cue['D1']['t0'],cue['D3']['t1']),(cue['T3']['t0'],cue['T4']['t1'])):
    tcur=a_; k=0
    while tcur<b_:
        ch=chords[int(tcur//bar)%4]; pluck(tcur,ch[k%4]*2); k+=1; tcur+=0.75
hits=np.zeros(n,np.float32)
def boom(t0,amp=.9,f0=70):
    i0=int(t0*SR)
    if i0>=n: return
    L=min(int(2.2*SR),n-i0); s=np.arange(L)/SR; fr=f0*np.exp(-s*2.5)+38; ph=2*np.pi*np.cumsum(fr)/SR
    hits[i0:i0+L]+=(np.sin(ph)*np.exp(-s*2.2)*amp+rnd.randn(L)*np.exp(-s*30)*0.12).astype(np.float32)
boom(cue['H1']['t0']+0.2,0.9,55)
for k_ in ('D1','F1','G1','S1','T1','T3','Z4'): boom(cue[k_]['t0']-0.3,0.5 if k_!='Z4' else 1.0,90 if k_=='Z4' else 60)
boom(cue['F5']['t0']+0.6,0.9,50); boom(cue['S2']['t0']+4.0,1.0,45)
for k_ in ('F4','G3','T2'): boom(cue[k_]['t0'],0.3,110)
i0=int(cue['S4']['t0']*SR); i1=int(cue['T1']['t0']*SR); L=i1-i0; s=np.arange(L)/SR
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
