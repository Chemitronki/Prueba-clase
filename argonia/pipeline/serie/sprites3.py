import cairo, math, sys
sys.path.insert(0,'/home/claude/serie')
from argart import *
W,H=700,780; AX,AY=260,720; OUT='/home/claude/remo/public/l/'
def new():
    s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); return s,cairo.Context(s)
def aguja(cc,c):
    cc.set_source_rgba(*hexc(c))
    # piernas (una rigida), torso encorvado
    limb(cc,(-3,-50),(-8,-26),9); limb(cc,(-8,-26),(-14,0),7.5)
    limb(cc,(6,-50),(12,-27),9); limb(cc,(12,-27),(19,0),7.5)
    cc.move_to(-8,-52); cc.line_to(-12,-80); cc.line_to(10,-80); cc.line_to(9,-52); cc.close_path(); cc.fill()
    # capa/abrigo largo
    cc.move_to(-12,-80); cc.curve_to(-30,-60,-34,-30,-30,-14); cc.line_to(24,-14); cc.curve_to(20,-40,18,-60,10,-80); cc.close_path(); cc.fill()
    # cabeza + capucha, hacia delante
    cc.arc(8,-90,7.5,0,2*math.pi); cc.fill()
    cc.move_to(-6,-82); cc.curve_to(-8,-100,4,-106,14,-98); cc.curve_to(18,-92,16,-86,12,-82); cc.close_path(); cc.fill()
    # barba
    cc.move_to(10,-86); cc.curve_to(16,-80,14,-72,8,-72); cc.curve_to(10,-78,8,-82,6,-86); cc.close_path(); cc.fill()
    # baston
    cc.set_line_width(5); cc.move_to(36,-86); cc.line_to(40,0); cc.stroke()
    limb(cc,(6,-74),(30,-70),6); 
    # pipa
    cc.set_line_width(3.5); cc.move_to(16,-86); cc.line_to(27,-82); cc.stroke(); cc.arc(29,-86,4.5,0,2*math.pi); cc.fill()
def capitan(cc,c,plate='#cfd8e6'):
    cc.set_source_rgba(*hexc(c))
    limb(cc,(-4,-56),(-7,-28),9.5); limb(cc,(-7,-28),(-10,0),8)
    limb(cc,(6,-56),(9,-28),9.5); limb(cc,(9,-28),(14,0),8)
    # casaca larga
    cc.move_to(-10,-52); cc.line_to(-12,-90); cc.line_to(14,-91); cc.line_to(13,-52); cc.line_to(18,-30); cc.line_to(-16,-30); cc.close_path(); cc.fill()
    # hombros anchos
    cc.arc(-6,-90,8,0,2*math.pi); cc.fill(); cc.arc(11,-90,8,0,2*math.pi); cc.fill()
    # cabeza con gorra
    cc.arc(2,-101,7.3,0,2*math.pi); cc.fill()
    cc.move_to(-7,-104); cc.line_to(-7,-112); cc.curve_to(0,-117,9,-116,11,-108); cc.line_to(15,-106); cc.line_to(10,-103); cc.close_path(); cc.fill()
    # espada al cinto
    cc.set_line_width(3.5); cc.move_to(-6,-52); cc.line_to(-34,-18); cc.stroke()
    # brazo con libro
    limb(cc,(8,-88),(22,-70),6.5); limb(cc,(22,-70),(30,-76),6)
def draw(fn,x,y,s,out,rim='#e8b24a',col='#0b0d10',extra=None):
    sf,c=new(); c.save(); c.translate(x,y); c.scale(s,s)
    c.save(); c.translate(1.8,-1.4); fn(c,rim); c.restore(); fn(c,col)
    if extra: extra(c)
    c.restore(); sf.write_to_png(OUT+out)
draw(aguja,AX,AY,5.0,'aguja.png')
draw(capitan,AX,AY,5.0,'capitan.png',rim='#9fc2ff')
def estandarte(c):
    pass
