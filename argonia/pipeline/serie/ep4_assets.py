import cairo, math, random, sys
sys.path.insert(0,'/home/claude/serie')
from argart import *
exec(open('/home/claude/serie/arch2_fn.py').read())
OUT='/home/claude/remo/public/l/'
W,H=700,780; AX,AY=260,720
def new():
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); return s,cairo.Context(s)
def draw(fn,out,rim='#e8b24a',col='#0b0d10',s=5.0):
    sf,c=new(); c.save(); c.translate(AX,AY); c.scale(s,s)
    c.save(); c.translate(1.8,-1.4); fn(c,rim); c.restore(); fn(c,col); c.restore(); sf.write_to_png(OUT+out)
# ---------- Aguja sentado, brazos cruzados
def aguja_sit(c,col):
    c.set_source_rgba(*hexc(col))
    # taburete
    c.set_line_width(5); c.move_to(-14,-34); c.line_to(18,-34); c.stroke()
    c.set_line_width(4.5); c.move_to(-10,-34); c.line_to(-14,0); c.stroke(); c.move_to(14,-34); c.line_to(18,0); c.stroke()
    # muslos y espinillas
    limb(c,(0,-40),(26,-42),9.5); limb(c,(26,-42),(28,-1),8)
    # torso encorvado
    c.move_to(-12,-40); c.line_to(-14,-78); c.line_to(8,-80); c.line_to(8,-42); c.close_path(); c.fill()
    # capa
    c.move_to(-13,-80); c.curve_to(-30,-62,-32,-44,-28,-26); c.line_to(-6,-30); c.curve_to(-8,-50,-8,-68,-6,-80); c.close_path(); c.fill()
    # brazos cruzados
    limb(c,(-6,-70),(11,-58),7); limb(c,(10,-69),(-4,-56),7)
    # cabeza, capucha, barba, pipa
    c.arc(4,-90,7.5,0,6.3); c.fill()
    c.move_to(-10,-82); c.curve_to(-12,-102,2,-108,12,-100); c.curve_to(16,-94,14,-88,10,-84); c.close_path(); c.fill()
    c.move_to(8,-86); c.curve_to(14,-80,12,-72,6,-72); c.curve_to(8,-78,6,-82,4,-86); c.close_path(); c.fill()
    c.set_line_width(3.2); c.move_to(14,-86); c.line_to(24,-83); c.stroke(); c.arc(26,-87,4.2,0,6.3); c.fill()
    # baston apoyado
    c.set_line_width(4.5); c.move_to(46,-100); c.line_to(50,0); c.stroke()
draw(aguja_sit,'aguja_sit.png')
# ---------- bandidos
def bandit_m(c,col):
    c.set_source_rgba(*hexc(col))
    limb(c,(-2,-48),(-12,-26),9); limb(c,(-12,-26),(-22,0),7.5)
    limb(c,(6,-48),(18,-24),9); limb(c,(18,-24),(30,0),7.5)
    c.move_to(-9,-50); c.line_to(-14,-80); c.line_to(10,-78); c.line_to(9,-50); c.close_path(); c.fill()
    # harapos
    for i,x in enumerate((-9,-3,3,9)):
        c.move_to(x-3,-52); c.line_to(x+1,-34-i*3); c.line_to(x+4,-52); c.fill()
    c.arc(2,-90,7.2,0,6.3); c.fill()
    for i in range(5):
        a=math.radians(200+i*30); c.move_to(2+7*math.cos(a),-90+7*math.sin(a)); c.line_to(2+13*math.cos(a),-90+13*math.sin(a)); c.line_to(2+7*math.cos(a+0.3),-90+7*math.sin(a+0.3)); c.fill()
    limb(c,(8,-76),(34,-86),6.5)
    # machete
    c.set_line_width(7); c.move_to(34,-86); c.line_to(62,-112); c.stroke(); c.set_line_width(4); c.move_to(34,-86); c.line_to(28,-80); c.stroke()
def bandit_s(c,col):
    c.set_source_rgba(*hexc(col))
    limb(c,(-2,-46),(-10,-24),9); limb(c,(-10,-24),(-20,0),7.5)
    limb(c,(6,-46),(16,-22),9); limb(c,(16,-22),(28,0),7.5)
    c.move_to(-9,-48); c.line_to(-13,-76); c.line_to(10,-74); c.line_to(9,-48); c.close_path(); c.fill()
    for i,x in enumerate((-8,-2,4,9)):
        c.move_to(x-3,-50); c.line_to(x+1,-32-i*3); c.line_to(x+4,-50); c.fill()
    c.arc(2,-86,7,0,6.3); c.fill()
    c.move_to(-6,-90); c.line_to(-9,-104); c.line_to(-1,-94); c.line_to(2,-106); c.line_to(6,-94); c.line_to(12,-102); c.line_to(10,-88); c.fill()
    limb(c,(6,-70),(24,-64),6)
    c.set_line_width(4); c.move_to(18,-30); c.line_to(30,-150); c.stroke()
    c.move_to(30,-150); c.line_to(25,-146); c.line_to(32,-168); c.line_to(36,-146); c.close_path(); c.fill()
draw(bandit_m,'bandit_m.png',rim='#9fd08a')
draw(bandit_s,'bandit_s.png',rim='#9fd08a')
# ---------- Clover con petate
def pack(c,col,rim):
    for (dx,dy,cc_) in ((-1.8,1.4,rim),(0,0,col)):
        c.save(); c.translate(dx,dy); c.set_source_rgba(*hexc(cc_))
        c.save(); c.translate(-18,-72); c.rotate(-0.25)
        c.move_to(-8,-4); c.line_to(8,-4); c.line_to(8,34); c.line_to(-8,34); c.close_path(); c.fill()
        c.arc(0,-4,8,0,6.3); c.fill(); c.arc(0,34,8,0,6.3); c.fill(); c.restore(); c.restore()
def archer_pack(out,**kw):
    sf,c=new(); archer2(c,AX,AY,5.0,**kw)
    c.save(); c.translate(AX,AY); c.scale(5,5); pack(c,'#0b0d10','#e8b24a'); c.restore(); sf.write_to_png(OUT+out)
archer_pack('arp_idle.png',draw=0,bowdy=34,bowdx=-8,sway=0.3)
archer_pack('arp_ready.png',draw=0.35,aim_up=0.5)
for i in range(9): archer_pack(f'arp_{i}.png',draw=i/8)
# ---------- petate suelto
sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,500,360); c=cairo.Context(sf)
def bundle(c,col):
    c.set_source_rgba(*hexc(col))
    c.save(); c.translate(250,200); c.rotate(-0.08)
    c.move_to(-170,-70); c.line_to(170,-70); c.line_to(170,70); c.line_to(-170,70); c.close_path(); c.fill()
    c.arc(-170,0,70,math.pi/2,3*math.pi/2); c.fill(); c.arc(170,0,70,-math.pi/2,math.pi/2); c.fill(); c.restore()
c.save(); c.translate(-6,5); bundle(c,'#e8b24a'); c.restore(); bundle(c,'#2a1c12')
c.set_source_rgba(*hexc('#3d2a1a')); c.set_line_width(9)
for x in (-90,40,150): c.move_to(250+x,128); c.line_to(250+x+3,272); c.stroke()
sf.write_to_png(OUT+'petate.png')
# ---------- fondo: interior de la cabaña
LW,HH=1480,1920
rnd=random.Random(5)
sf=cairo.ImageSurface(cairo.FORMAT_ARGB32,LW,HH); c=cairo.Context(sf)
vgrad(c,LW,HH,[(0,'#120b07'),(0.55,'#21140c'),(1,'#0a0604')])
# tablones de la pared
for i in range(0,LW,74):
    sh=rnd.uniform(0,0.14); c.set_source_rgba(0.35,0.2,0.1,sh); c.rectangle(i,0,72,1500); c.fill()
    c.set_source_rgba(0,0,0,0.45); c.set_line_width(3); c.move_to(i,0); c.line_to(i,1500); c.stroke()
# vigas
for y,hh in ((0,170),(380,46)):
    c.set_source_rgba(*hexc('#0b0604')); c.rectangle(0,y,LW,hh); c.fill()
# ventanas con postigos
def window(x,y,w,h):
    c.set_source_rgba(*hexc('#07050a')); c.rectangle(x-14,y-14,w+28,h+28); c.fill()
    g=cairo.LinearGradient(0,y,0,y+h); g.add_color_stop_rgba(0,*hexc('#c9d7e8')); g.add_color_stop_rgba(1,*hexc('#7b8fa8')); c.set_source(g); c.rectangle(x,y,w,h); c.fill()
    c.set_source_rgba(*hexc('#2a1a0e')); 
    for k in range(7):
        yy=y+k*h/7; c.rectangle(x,yy+h/14-6,w,12); c.fill()
    c.set_source_rgba(0,0,0,0.6); c.rectangle(x+w/2-4,y,8,h); c.fill()
window(400,520,200,360); window(760,520,200,360)
# haces de luz del amanecer
for wx in (500,860):
    g=cairo.LinearGradient(wx,880,wx-260,1500); g.add_color_stop_rgba(0,0.74,0.82,0.95,0.30); g.add_color_stop_rgba(1,0.74,0.82,0.95,0.0)
    c.set_source(g); c.move_to(wx-100,880); c.line_to(wx+100,880); c.line_to(wx-140,1500); c.line_to(wx-520,1500); c.close_path(); c.fill()
# estante con cacharros
c.set_source_rgba(*hexc('#0b0604')); c.rectangle(1010,760,340,16); c.fill()
for px,pw,ph in ((1040,46,70),(1110,36,50),(1170,60,84),(1260,40,60)):
    c.rectangle(px,760-ph,pw,ph); c.fill(); c.arc(px+pw/2,760-ph,pw/2,math.pi,2*math.pi); c.fill()
# hierbas colgando
for hx in (120,200,300):
    c.set_source_rgba(*hexc('#0b0604')); c.set_line_width(3); c.move_to(hx,200); c.line_to(hx,300); c.stroke()
    for k in range(7): c.arc(hx+rnd.uniform(-18,18),300+k*14,8,0,6.3); c.fill()
# chimenea de piedra a la derecha
c.set_source_rgba(*hexc('#120a08')); c.move_to(1000,1500); c.line_to(1000,1000); c.line_to(1100,900); c.line_to(1250,900); c.line_to(1350,1000); c.line_to(1350,1500); c.close_path(); c.fill()
c.set_source_rgba(*hexc('#050204')); c.rectangle(1060,1090,230,410); c.fill()
glow(c,1175,1430,420,'#ff7a28',0.75); glow(c,1175,1470,220,'#ffd070',0.6)
for k in range(5):
    c.set_source_rgba(*hexc('#ff9a30',0.9)); fx=1120+k*28; c.move_to(fx-14,1490); c.curve_to(fx-10,1400,fx+8,1380,fx+2,1330); c.curve_to(fx+14,1390,fx+22,1420,fx+14,1490); c.close_path(); c.fill()
# suelo de madera
g=cairo.LinearGradient(0,1500,0,HH); g.add_color_stop_rgba(0,*hexc('#2a180d')); g.add_color_stop_rgba(1,*hexc('#060302')); c.set_source(g); c.rectangle(0,1500,LW,HH-1500); c.fill()
for i in range(0,LW,110):
    c.set_source_rgba(0,0,0,0.5); c.set_line_width(3); c.move_to(i,1500); c.line_to(i+(i-740)*0.7,HH); c.stroke()
glow(c,1100,1560,700,'#ff7a30',0.28)
vignette(c,LW,HH,0.55); grain(c,LW,HH,0.05,8)
sf.write_to_png(OUT+'cabin_bg.png')
print('ok')
def bandit_m0(c,col):
    c.set_source_rgba(*hexc(col))
    limb(c,(-2,-48),(-12,-26),9); limb(c,(-12,-26),(-22,0),7.5)
    limb(c,(6,-48),(18,-24),9); limb(c,(18,-24),(30,0),7.5)
    c.move_to(-9,-50); c.line_to(-14,-80); c.line_to(10,-78); c.line_to(9,-50); c.close_path(); c.fill()
    for i,x in enumerate((-9,-3,3,9)):
        c.move_to(x-3,-52); c.line_to(x+1,-34-i*3); c.line_to(x+4,-52); c.fill()
    c.arc(2,-90,7.2,0,6.3); c.fill()
    for i in range(5):
        a=math.radians(200+i*30); c.move_to(2+7*math.cos(a),-90+7*math.sin(a)); c.line_to(2+13*math.cos(a),-90+13*math.sin(a)); c.line_to(2+7*math.cos(a+0.3),-90+7*math.sin(a+0.3)); c.fill()
    limb(c,(8,-76),(34,-86),6.5)
draw(bandit_m0,'bandit_m0.png',rim='#9fd08a')
