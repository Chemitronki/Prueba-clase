import wave, os, json, sys, numpy as np, soundfile as sf
from piper import PiperVoice, SynthesisConfig
from scipy.signal import butter, lfilter, fftconvolve
LINES=[
('H1','Toda una vida, pensó Clover, y no llenaba ni un petate.'),
('C1','Amanece en Selvarium. Clover prepara su petate. Aguja no lo ayuda: se queda sentado en el único taburete bueno, con los brazos cruzados.'),
('C2','Llevas la cuerda de repuesto mal enrollada, gruñe el viejo. Se pudre en un petate húmedo antes de llegar a Citadel.'),
('C4','Dos camisas, un cuchillo, un pedernal y un arco. Apenas ocupan un tercio del petate.'),
('C5','Come igual, dice Aguja. Citadel está a cuatro días de camino.'),
('A2','Cuando llegues, no te fíes de nadie que sonría demasiado rápido. La gente de Citadel sonríe como quien firma un contrato: con la boca, no con las tripas.'),
('A3','Y no dejes que te llamen salvaje más de dos veces sin partirle la nariz a alguien. Dos veces ya es una elección.'),
('A4','¿Y la tercera?, pregunta Clover. La tercera depende de si el capitán está mirando, responde Aguja, con una sonrisa breve como un relámpago.'),
('B1','Bueno, dice Clover. Bueno, repite Aguja.'),
('B2','Y entonces, sin previo aviso, el viejo lo atrae hacia sí en un abrazo torpe y breve, de esos que pesan el doble.'),
('B3','Vuelve de una pieza. Si te matan en tu primera batalla, jamás te lo perdonaré.'),
('B4','Volveré, dice Clover. Eso dicen todos. Yo lo digo en serio.'),
('B5','Aguja le da la espalda. Es la única manera que tiene de que no se le note en la cara lo que siente.'),
('B6','Clover sale sin mirar atrás. Sabe que, si lo hace, algo se le rompería en el pecho.'),
('E1','El sendero hacia Puerto Ceniza cruza una selva que Clover conoce de memoria, pero hoy la niebla la vuelve más antigua y menos suya.'),
('E2','A mitad de camino, el aire cambia. Los pájaros se callan de golpe.'),
('E3','Clover tensa el arco antes incluso de saber contra qué.'),
('E4','De entre los helechos salen tres figuras con el rostro pintado de barro y ceniza: salvajes que roban a quien viaja solo.'),
('E5','El petate, dice el del machete. Y el arco. Y te dejamos seguir andando con las piernas enteras.'),
('E6','Clover no responde con palabras. Dispara.'),
('E7','La flecha atraviesa el machete por la mitad. El arma cae partida entre los pies del salvaje.'),
('E8','La próxima no dará en el machete, dice Clover. Marchaos, y nadie sangra hoy.'),
('E9','Los tres se miran, calculan, y retroceden entre los helechos. Los pájaros vuelven a cantar.'),
('K1','Clover se queda quieto, con las manos firmes como rocas. No sintió miedo, solo una claridad extraña.'),
('K2','Recoge la flecha partida y sigue hacia Puerto Ceniza, donde un capitán de casaca azul lo espera.'),
('K3','No se pregunta por qué, últimamente, sus disparos salen mejor justo cuando más los necesita.'),
('K4','Ya habrá tiempo para esas preguntas. Y las respuestas llegarán mucho antes de lo que él quisiera.'),
('Z4','Argonia. Sangre de Cielo y Fuego.'),
('Z5','Capítulo cuatro. Clover.'),
('Z6','La novela completa está en Amazon. Muy pronto, el capítulo cinco: Carmesí.'),
]
FIRSTS={'C1','A2','B1','E1','E4','K1','Z4','Z6'}
GAP={'H1':0.6,'E2':0.5,'E5':0.5,'E6':0.7,'E7':0.45,'B5':0.5,'B6':0.5,'K4':0.5}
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
for (a_,b_) in ((cue['A2']['t0'],cue['A4']['t1']),(cue['K1']['t0'],cue['K4']['t1'])):
    tcur=a_; k=0
    while tcur<b_:
        ch=chords[int(tcur//bar)%4]; pluck(tcur,ch[k%4]*2); k+=1; tcur+=0.85
hits=np.zeros(n,np.float32)
def boom(t0,amp=.9,f0=70):
    i0=int(t0*SR)
    if i0>=n: return
    L=min(int(2.2*SR),n-i0); s=np.arange(L)/SR; fr=f0*np.exp(-s*2.5)+38; ph=2*np.pi*np.cumsum(fr)/SR
    hits[i0:i0+L]+=(np.sin(ph)*np.exp(-s*2.2)*amp+rnd.randn(L)*np.exp(-s*30)*0.12).astype(np.float32)
boom(cue['H1']['t0']+0.2,0.8,55)
for k_ in ('C1','E1','K1','Z4'): boom(cue[k_]['t0']-0.3,0.5 if k_!='Z4' else 1.0,90 if k_=='Z4' else 60)
boom(cue['B2']['t0']+3.5,0.8,50); boom(cue['E2']['t0']+2.0,0.7,45)
boom(cue['E6']['t0']+1.0,1.0,60); boom(cue['E7']['t0']+0.3,0.6,100)
i0=int(cue['E4']['t0']*SR); i1=int(cue['E6']['t0']*SR); L=i1-i0; s=np.arange(L)/SR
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
