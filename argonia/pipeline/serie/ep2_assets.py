import cairo, math, random, sys
sys.path.insert(0,'/home/claude/serie')
from argart import *
OUT='/home/claude/remo/public/l/'
LW,H=1480,1920
def S(w,h): s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h); return s,cairo.Context(s)
rnd=random.Random(5)
# ---------- sprites
W,HH=700,780; AX,AY=260,720
def draw(fn,out,rim,col='#0b0d10',extra=None):
    sf,c=S(W,HH); c.save(); c.translate(AX,AY); c.scale(5,5)
    c.save(); c.translate(1.8,-1.4); fn(c,rim); c.restore(); fn(c,col)
    if extra: extra(c)
    c.restore(); sf.write_to_png(OUT+out)
def legs(c,w=9):
    limb(c,(-4,-56),(-6,-28),w); limb(c,(-6,-28),(-9,0),w-1.5); limb(c,(6,-56),(8,-28),w); limb(c,(8,-28),(12,0),w-1.5)
def king(c,col):
    c.set_source_rgba(*hexc(col)); legs(c,10)
    c.move_to(-12,-54); c.line_to(-14,-96); c.line_to(16,-97); c.line_to(15,-54); c.line_to(20,-14); c.line_to(-18,-14); c.close_path(); c.fill()
    c.arc(-7,-96,9,0,6.3); c.fill(); c.arc(12,-96,9,0,6.3); c.fill()
    # capa larga
    c.move_to(-14,-96); c.curve_to(-40,-80,-48,-30,-46,-2); c.line_to(-14,-4); c.close_path(); c.fill()
    c.arc(2,-108,7.5,0,6.3); c.fill()
    # corona
    c.move_to(-6,-113); c.line_to(-7,-124); c.line_to(-3,-118); c.line_to(2,-127); c.line_to(7,-118); c.line_to(11,-124); c.line_to(10,-113); c.close_path(); c.fill()
    limb(c,(10,-92),(22,-72),7); limb(c,(22,-72),(14,-64),6)
def andon(c,col):
    c.set_source_rgba(*hexc(col)); legs(c,7.5)
    c.move_to(-9,-56); c.line_to(-9,-92); c.line_to(11,-92); c.line_to(9,-56); c.line_to(16,-6); c.line_to(-14,-6); c.close_path(); c.fill()
    c.arc(4,-102,6.4,0,6.3); c.fill()
    c.move_to(-6,-96); c.curve_to(-8,-110,6,-112,12,-102); c.line_to(12,-96); c.close_path(); c.fill()
    limb(c,(8,-90),(20,-78),5.5); limb(c,(20,-78),(14,-96),5)  # mano al mentón
    c.move_to(-9,-92); c.curve_to(-26,-70,-28,-30,-24,-8); c.line_to(-12,-8); c.close_path(); c.fill()
def consejero(c,col,h=0,hat=0):
    c.set_source_rgba(*hexc(col)); legs(c,8)
    c.move_to(-10,-56); c.line_to(-11,-90-h); c.line_to(12,-90-h); c.line_to(10,-56); c.line_to(18,-6); c.line_to(-17,-6); c.close_path(); c.fill()
    c.arc(1,-100-h,7,0,6.3); c.fill()
    if hat: c.move_to(-9,-104-h); c.line_to(1,-124-h); c.line_to(11,-104-h); c.close_path(); c.fill()
    limb(c,(9,-88-h),(20,-70-h),6)
def nefestus(c,col):
    c.set_source_rgba(*hexc(col)); legs(c,10)
    c.move_to(-14,-54); c.line_to(-16,-104); c.line_to(18,-105); c.line_to(16,-54); c.line_to(24,-8); c.line_to(-22,-8); c.close_path(); c.fill()
    # hombreras con pinchos
    for sx in (-1,1):
        c.move_to(sx*14,-104); c.line_to(sx*38,-122); c.line_to(sx*30,-100); c.line_to(sx*42,-96); c.line_to(sx*14,-88); c.close_path(); c.fill()
    c.arc(1,-116,8,0,6.3); c.fill()
    # cuernos
    c.move_to(-6,-120); c.curve_to(-14,-134,-8,-146,-2,-148); c.curve_to(-6,-138,-2,-128,0,-122); c.fill()
    c.move_to(8,-120); c.curve_to(16,-134,10,-146,4,-148); c.curve_to(8,-138,4,-128,2,-122); c.fill()
    # capa
    c.move_to(-16,-104); c.curve_to(-48,-90,-56,-40,-52,-4); c.line_to(-20,-6); c.close_path(); c.fill()
def neyes(c):
    for ex in (-2,6): glow(c,ex,-117,7,'#ff3a1a',0.9)
    c.set_source_rgba(1,0.45,0.2,1); 
    for ex in (-2,6): c.arc(ex,-117,1.3,0,6.3); c.fill()
draw(king,'king.png','#e8b24a')
draw(andon,'andon.png','#9fd66a')
draw(lambda c,col:consejero(c,col,0,0),'cons0.png','#8fb0e8')
draw(lambda c,col:consejero(c,col,4,1),'cons1.png','#8fb0e8')
draw(lambda c,col:consejero(c,col,-3,0),'cons2.png','#8fb0e8')
draw(nefestus,'nefestus.png','#ff5a2a',extra=neyes)
# ---------- retrato
sf,c=S(400,520); vgrad(c,400,520,[(0,'#3a4a6e'),(1,'#1a2036')])
glow(c,200,220,230,'#8aa8e0',0.35)
c.set_source_rgba(*hexc('#c9ced8')); c.move_to(110,520); c.curve_to(100,300,120,110,200,100); c.curve_to(280,110,300,300,290,520); c.close_path(); c.fill()  # cabello plateado
c.set_source_rgba(*hexc('#e8c9ae')); c.save(); c.translate(200,230); c.scale(66,86); c.arc(0,0,1,0,6.3); c.restore(); c.fill()
c.set_source_rgba(*hexc('#4a5a86')); c.move_to(120,520); c.curve_to(140,400,260,400,280,520); c.close_path(); c.fill()
c.set_source_rgba(*hexc('#46547c')); 
for ex in (176,224): c.save(); c.translate(ex,226); c.scale(9,5); c.arc(0,0,1,0,6.3); c.restore(); c.fill()
c.set_source_rgba(*hexc('#9a5a5a')); c.set_line_width(3); c.move_to(184,276); c.curve_to(200,282,214,276,218,272); c.stroke()
c.set_source_rgba(*hexc('#d6aa4a')); c.set_line_width(10); c.rectangle(5,5,390,510); c.stroke()
sf.write_to_png(OUT+'retrato.png')
# ---------- fondos
def noise_sky(c,h,top,bot):
    vgrad(c,LW,h,[(0,top),(1,bot)])
# sala del consejo
sf,c=S(LW,H); vgrad(c,LW,H,[(0,'#0a0f1c'),(0.6,'#101828'),(1,'#06080e')])
for i,x in enumerate((230,740,1250)):
    c.set_source_rgba(*hexc('#0c1424')); 
    c.move_to(x-120,1180); c.line_to(x-120,560); c.curve_to(x-120,380,x+120,380,x+120,560); c.line_to(x+120,1180); c.close_path(); c.fill()
    g=cairo.LinearGradient(0,380,0,1180); g.add_color_stop_rgba(0,*hexc('#5f7fb8')); g.add_color_stop_rgba(1,*hexc('#1a2a4a')); c.set_source(g)
    c.move_to(x-105,1180); c.line_to(x-105,565); c.curve_to(x-105,405,x+105,405,x+105,565); c.line_to(x+105,1180); c.close_path(); c.fill()
    c.set_source_rgba(*hexc('#0c1424')); c.set_line_width(9); c.move_to(x,395); c.line_to(x,1180); c.stroke()
    for yy in (700,900): c.move_to(x-105,yy); c.line_to(x+105,yy); c.stroke()
    glow(c,x,780,520,'#7fa0e0',0.28)
for x in (480,995): 
    c.set_source_rgba(*hexc('#0a101c')); c.rectangle(x-40,420,80,780); c.fill()
# lamparas de lumenita
for x in (130,480,995,1350):
    glow(c,x,620,180,'#6fc8ff',0.5); c.set_source_rgba(*hexc('#bfe8ff')); c.arc(x,620,10,0,6.3); c.fill()
# suelo
vgrad_s=cairo.LinearGradient(0,1180,0,H); vgrad_s.add_color_stop_rgba(0,*hexc('#141c2c')); vgrad_s.add_color_stop_rgba(1,*hexc('#05070c')); c.set_source(vgrad_s); c.rectangle(0,1180,LW,H-1180); c.fill()
glow(c,740,1300,700,'#4a70b0',0.18)
grain(c,LW,H,0.04,3); sf.write_to_png(OUT+'hall_bg.png')
# mesa (primer plano)
sf,c=S(LW,H)
c.set_source_rgba(*hexc('#10151f')); c.move_to(100,1500); c.line_to(1380,1500); c.line_to(1480,1720); c.line_to(0,1720); c.close_path(); c.fill()
c.set_source_rgba(*hexc('#06080d')); c.rectangle(0,1720,LW,200); c.fill()
# mapa luminoso
c.save(); c.translate(740,1600); c.scale(430,70); g=cairo.RadialGradient(0,0,0,0,0,1); g.add_color_stop_rgba(0,*hexc('#8fc4ff',0.9)); g.add_color_stop_rgba(1,*hexc('#2a4a80',0.0)); c.set_source(g); c.arc(0,0,1,0,6.3); c.restore(); c.fill()
c.set_source_rgba(*hexc('#b9dcff',0.7)); c.set_line_width(2)
for (x0,y0,x1,y1) in ((540,1590,700,1570),(700,1570,790,1620),(790,1620,940,1590),(620,1630,760,1650)): c.move_to(x0,y0); c.line_to(x1,y1); c.stroke()
sf.write_to_png(OUT+'hall_table.png')
# montañas del Averno
sf,c=S(LW,H); vgrad(c,LW,H,[(0,'#05030a'),(0.45,'#2a0a12'),(0.75,'#7a1d10'),(1,'#1a0505')])
for k in range(40):
    x=rnd.uniform(0,LW); y=rnd.uniform(200,1000); glow(c,x,y,rnd.uniform(60,200),'#ff5a20',rnd.uniform(0.04,0.1))
for i,(base,amp,col0,col1,seed) in enumerate(((1250,520,'#2a0c10','#120406',3),(1450,420,'#1d0709','#0a0203',9),(1680,300,'#120405','#050102',15))):
    xs,ys=ridge(LW,base,amp,0.58,seed); fill_ridge(c,xs,ys,H,col0,col1)
    if i<2:
        c.set_line_width(5-i*1.5)
        for k in range(7):
            j=rnd.randrange(60,len(xs)-60); c.set_source_rgba(1,0.45,0.1,0.8-i*0.3); c.move_to(xs[j],ys[j])
            for s in range(14): j2=min(len(xs)-1,j+s*3); c.line_to(xs[j2]+rnd.uniform(-8,8),ys[j2]+s*18)
            c.stroke()
xs,ys=ridge(LW,1100,300,0.55,21)
glow(c,740,820,420,'#ff7a30',0.5); grain(c,LW,H,0.05,2); sf.write_to_png(OUT+'averno_bg.png')
# cueva
sf,c=S(LW,H); vgrad(c,LW,H,[(0,'#040205'),(0.7,'#1a0608'),(1,'#5a1408')])
# arco con lava al fondo
c.save(); c.rectangle(0,0,LW,H); c.clip()
glow(c,740,1300,820,'#ff6a20',0.55); glow(c,740,1480,520,'#ffb050',0.35); c.restore()
xs,ys=ridge(LW,1500,260,0.55,33); fill_ridge(c,xs,ys,H,'#1a0608','#05020a')
# estalactitas
for i in range(26):
    x=rnd.uniform(0,LW); w=rnd.uniform(30,80); l=rnd.uniform(160,520)
    c.set_source_rgba(*hexc('#07030a')); c.move_to(x-w,0); c.line_to(x+w,0); c.line_to(x+rnd.uniform(-10,10),l); c.close_path(); c.fill()
c.set_source_rgba(*hexc('#07030a')); c.rectangle(0,0,LW,120); c.fill()
for x in (60,1420): c.rectangle(x-60,0,120,H); c.fill()
vgrad_s=cairo.LinearGradient(0,1480,0,H); vgrad_s.add_color_stop_rgba(0,*hexc('#2a0c0a')); vgrad_s.add_color_stop_rgba(1,*hexc('#060204')); c.set_source(vgrad_s); c.rectangle(0,1480,LW,H-1480); c.fill()
c.set_line_width(7); c.set_source_rgba(1,0.5,0.12,0.9)
for (x0,y0,x1,y1) in ((100,1560,420,1530),(420,1530,640,1600),(900,1620,1180,1560),(1180,1560,1400,1600)): c.move_to(x0,y0); c.line_to(x1,y1); c.stroke()
grain(c,LW,H,0.05,4); sf.write_to_png(OUT+'cave_bg.png')
print('ok')
