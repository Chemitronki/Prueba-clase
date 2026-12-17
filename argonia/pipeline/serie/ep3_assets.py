import cairo, math, random, sys
sys.path.insert(0,'/home/claude/serie')
from argart import *
OUT='/home/claude/remo/public/l/'
LW,H=1480,1920
def S(w,h): s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); return s,cairo.Context(s)
rnd=random.Random(11)
# fenix
W,HH=700,780; AX,AY=260,720
def fenix(c,col):
    c.set_source_rgba(*hexc(col))
    limb(c,(-4,-54),(-6,-27),9); limb(c,(-6,-27),(-9,0),7.5); limb(c,(6,-54),(8,-27),9); limb(c,(8,-27),(12,0),7.5)
    c.move_to(-11,-56); c.line_to(-13,-92); c.line_to(14,-93); c.line_to(12,-56); c.line_to(16,-20); c.line_to(-15,-20); c.close_path(); c.fill()
    for sx in (-1,1): c.arc(sx*12,-92,8,0,6.3); c.fill()
    c.arc(1,-103,7,0,6.3); c.fill()
    # melena larga
    c.move_to(-4,-108); c.curve_to(-30,-104,-46,-70,-52,-34); c.curve_to(-38,-60,-26,-76,-8,-90); c.close_path(); c.fill()
    # casco con cresta
    c.move_to(-6,-106); c.curve_to(-8,-122,10,-124,10,-106); c.fill()
    # lanza
    c.set_line_width(4); c.move_to(34,-130); c.line_to(38,0); c.stroke(); c.move_to(34,-130); c.line_to(28,-142); c.line_to(40,-142); c.close_path(); c.fill()
    limb(c,(10,-88),(30,-76),6)
sf,c=S(W,HH); c.save(); c.translate(AX,AY); c.scale(5,5)
c.save(); c.translate(1.8,-1.4); fenix(c,'#ff9a3a'); c.restore(); fenix(c,'#0b0d10'); c.restore(); sf.write_to_png(OUT+'fenix.png')
# sala del trono
sf,c=S(LW,H); vgrad(c,LW,H,[(0,'#050206'),(0.55,'#1a0608'),(1,'#080204')])
# paredes de roca
for i in range(30):
    x=rnd.uniform(0,LW); w=rnd.uniform(40,110); l=rnd.uniform(200,700)
    c.set_source_rgba(*hexc('#0a0306')); c.move_to(x-w,0); c.line_to(x+w,0); c.line_to(x+rnd.uniform(-12,12),l); c.close_path(); c.fill()
# foso de lava (fondo centro)
glow(c,740,1350,900,'#ff6a20',0.6); glow(c,740,1450,600,'#ffc060',0.45)
c.save(); c.translate(740,1480); c.scale(520,70); g=cairo.RadialGradient(0,0,0,0,0,1); g.add_color_stop_rgba(0,*hexc('#fff0a0')); g.add_color_stop_rgba(0.5,*hexc('#ff8a20')); g.add_color_stop_rgba(1,*hexc('#7a1a08')); c.set_source(g); c.arc(0,0,1,0,6.3); c.restore(); c.fill()
# trono de roca fundida (derecha)
c.set_source_rgba(*hexc('#0b0407'))
c.move_to(1020,1500); c.line_to(1040,1050); c.line_to(1090,900); c.line_to(1140,1060); c.line_to(1190,860); c.line_to(1240,1060); c.line_to(1290,980); c.line_to(1320,1500); c.close_path(); c.fill()
c.set_source_rgba(1,0.45,0.1,0.8); c.set_line_width(5)
for pts in (((1100,1480),(1090,1250),(1130,1100)),((1220,1480),(1230,1300),(1200,1120))):
    c.move_to(*pts[0]); c.curve_to(*pts[1],*pts[2],pts[2][0]+5,pts[2][1]-30); c.stroke()
# suelo
g=cairo.LinearGradient(0,1480,0,H); g.add_color_stop_rgba(0,*hexc('#2a0e0a')); g.add_color_stop_rgba(1,*hexc('#050205')); c.set_source(g); c.rectangle(0,1500,LW,H-1500); c.fill()
glow(c,740,1520,500,'#ff7a30',0.3)
grain(c,LW,H,0.05,6); sf.write_to_png(OUT+'throne_bg.png')
print('ok')
