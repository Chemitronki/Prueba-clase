import cairo, math, sys
sys.path.insert(0,'/home/claude/serie')
from argart import *
exec(open('/home/claude/serie/arch2_fn.py').read())
W,H=700,780; AX,AY=260,720
OUT='/home/claude/remo/public/l/'
def new():
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); return s,cairo.Context(s)
for i in range(9):
    s,c=new(); archer2(c,AX,AY,5.0,draw=i/8,facing=1,glowing=0.0); s.write_to_png(OUT+f'archer_{i}.png')
# relajado, arco bajo
s,c=new(); archer2(c,AX,AY,5.0,draw=0,bowdy=34,bowdx=-8,sway=0.3); s.write_to_png(OUT+'archer_idle.png')
# pose de espera mirando al frente con arco caido y cabeza alta
s,c=new(); archer2(c,AX,AY,5.0,draw=0,bowdy=30,bowdx=-14,sway=0.0,aim_up=0.0); s.write_to_png(OUT+'archer_wait.png')
# arquero levantando el arco (listo)
s,c=new(); archer2(c,AX,AY,5.0,draw=0.35,aim_up=0.5); s.write_to_png(OUT+'archer_ready.png')
