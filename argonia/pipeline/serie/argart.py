"""Motor de ilustración procedural para la serie animada de Argonia (cairo + numpy)."""
import cairo, math, random
import numpy as np

W, H = 1080, 1920  # Short vertical


def surf(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(w), int(h))
    return s, cairo.Context(s)


def hexc(h, a=1.0):
    h = h.lstrip('#')
    return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)


def vgrad(ctx, w, h, stops):
    g = cairo.LinearGradient(0, 0, 0, h)
    for off, col in stops:
        g.add_color_stop_rgba(off, *hexc(*col) if isinstance(col, tuple) else hexc(col))
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()


def glow(ctx, x, y, r, col, a=0.9, power=1.0):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    c = hexc(col)
    for i in range(0, 11):
        t = i / 10
        g.add_color_stop_rgba(t, c[0], c[1], c[2], a * (1 - t) ** (2.2 * power))
    ctx.set_source(g)
    ctx.arc(x, y, r, 0, 2 * math.pi)
    ctx.fill()


def ridge(width, base, amp, rough, seed, n=9):
    rnd = random.Random(seed)
    pts = [0.0, 0.0]
    for lvl in range(n):
        new = []
        for i in range(len(pts) - 1):
            new.append(pts[i])
            new.append((pts[i] + pts[i + 1]) / 2 + rnd.uniform(-1, 1) * rough ** lvl)
        new.append(pts[-1])
        pts = new
    pts = np.array(pts)
    pts = (pts - pts.min()) / max(1e-6, (pts.max() - pts.min()))
    xs = np.linspace(0, width, len(pts))
    return xs, base - pts * amp


def fill_ridge(ctx, xs, ys, bottom, top_col, bot_col):
    g = cairo.LinearGradient(0, ys.min(), 0, bottom)
    g.add_color_stop_rgba(0, *hexc(top_col))
    g.add_color_stop_rgba(1, *hexc(bot_col))
    ctx.move_to(xs[0], bottom)
    for x, y in zip(xs, ys):
        ctx.line_to(x, y)
    ctx.line_to(xs[-1], bottom)
    ctx.close_path()
    ctx.set_source(g)
    ctx.fill()


def grain(ctx, w, h, amount=0.05, seed=1):
    rnd = np.random.RandomState(seed)
    n = (rnd.rand(h // 2, w // 2) * 255).astype(np.uint8)
    n = np.kron(n, np.ones((2, 2), np.uint8))[:h, :w]
    a = np.zeros((h, w, 4), np.uint8)
    a[..., 0] = n; a[..., 1] = n; a[..., 2] = n
    a[..., 3] = (amount * 255 * 0.5)
    a[..., :3] = (a[..., :3].astype(np.uint16) * a[..., 3:4] // 255).astype(np.uint8)
    s = cairo.ImageSurface.create_for_data(np.ascontiguousarray(a), cairo.FORMAT_ARGB32, w, h)
    ctx.set_source_surface(s, 0, 0)
    ctx.paint()


def vignette(ctx, w, h, strength=0.75):
    g = cairo.RadialGradient(w / 2, h / 2, h * 0.30, w / 2, h / 2, h * 0.78)
    g.add_color_stop_rgba(0, 0, 0, 0, 0)
    g.add_color_stop_rgba(1, 0.02, 0.01, 0.03, strength)
    ctx.set_source(g)
    ctx.rectangle(0, 0, w, h)
    ctx.fill()


def god_rays(ctx, x0, y0, spread, length, n, col, alpha, seed=3, phase=0.0):
    rnd = random.Random(seed)
    for i in range(n):
        ang = math.radians(90 + rnd.uniform(-spread, spread)) + 0.015 * math.sin(phase + i)
        wdt = rnd.uniform(0.012, 0.05)
        a = alpha * rnd.uniform(0.4, 1.0) * (0.8 + 0.2 * math.sin(phase * 1.3 + i * 2))
        g = cairo.LinearGradient(x0, y0, x0 + math.cos(ang) * length, y0 + math.sin(ang) * length)
        c = hexc(col)
        g.add_color_stop_rgba(0, c[0], c[1], c[2], a)
        g.add_color_stop_rgba(1, c[0], c[1], c[2], 0)
        ctx.move_to(x0, y0)
        ctx.line_to(x0 + math.cos(ang - wdt) * length, y0 + math.sin(ang - wdt) * length)
        ctx.line_to(x0 + math.cos(ang + wdt) * length, y0 + math.sin(ang + wdt) * length)
        ctx.close_path()
        ctx.set_source(g)
        ctx.fill()


# ---------- árboles gigantes de Selvarium ----------
def giant_trunk(ctx, x, base_y, top_y, w_base, w_top, lean, col, rim=None, seed=0):
    rnd = random.Random(seed)
    root = w_base * 0.9
    ctx.move_to(x - w_base / 2 - root, base_y + 40)
    ctx.curve_to(x - w_base / 2 - root * 0.4, base_y - 30, x - w_base / 2, base_y - 80, x - w_base / 2 + 4, base_y - 220)
    ctx.curve_to(x - w_top / 2 + lean * 0.3, (base_y + top_y) / 2, x - w_top / 2 + lean * 0.7, top_y + 400, x - w_top / 2 + lean, top_y)
    ctx.line_to(x + w_top / 2 + lean, top_y)
    ctx.curve_to(x + w_top / 2 + lean * 0.7, top_y + 400, x + w_top / 2 + lean * 0.3, (base_y + top_y) / 2, x + w_base / 2 - 4, base_y - 220)
    ctx.curve_to(x + w_base / 2, base_y - 80, x + w_base / 2 + root * 0.4, base_y - 30, x + w_base / 2 + root, base_y + 40)
    ctx.close_path()
    if rim:
        ctx.save(); ctx.translate(-5, 0); ctx.set_source_rgba(*hexc(rim)); ctx.fill_preserve(); ctx.restore()
        ctx.save(); ctx.translate(3, 0); ctx.set_source_rgba(*hexc(col)); ctx.fill(); ctx.restore()
    else:
        ctx.set_source_rgba(*hexc(col)); ctx.fill()
    # grietas de corteza
    ctx.set_source_rgba(0, 0, 0, 0.18)
    ctx.set_line_width(3)
    for k in range(int(w_base // 14)):
        px = x - w_base / 2 + rnd.uniform(0.1, 0.9) * w_base
        ctx.move_to(px, base_y - 40)
        ctx.curve_to(px + rnd.uniform(-12, 12), base_y - 600, px + rnd.uniform(-30, 30), base_y - 1200, px + lean * 0.5, top_y + 300)
        ctx.stroke()


def canopy(ctx, w, y, col, seed=1, density=60, size=(120, 260)):
    rnd = random.Random(seed)
    ctx.set_source_rgba(*hexc(col))
    for _ in range(density):
        x = rnd.uniform(-60, w + 60)
        r = rnd.uniform(*size)
        yy = y + rnd.uniform(-60, 120) * (0.5 + rnd.random())
        ctx.arc(x, yy, r, 0, 2 * math.pi)
        ctx.fill()
    # hojas colgantes
    for _ in range(int(density * 0.9)):
        x = rnd.uniform(0, w)
        ln = rnd.uniform(80, 420)
        ctx.set_line_width(rnd.uniform(3, 8))
        ctx.move_to(x, y + 40)
        ctx.curve_to(x + rnd.uniform(-30, 30), y + ln * 0.4, x + rnd.uniform(-40, 40), y + ln * 0.8, x + rnd.uniform(-20, 20), y + ln)
        ctx.stroke()


def ferns(ctx, w, y, col, n=40, seed=5, size=(120, 340), sway=0.0):
    rnd = random.Random(seed)
    ctx.set_source_rgba(*hexc(col))
    for _ in range(n):
        x = rnd.uniform(-40, w + 40)
        ln = rnd.uniform(*size)
        for b in range(rnd.randint(5, 9)):
            ang = math.radians(rnd.uniform(-75, 75) - 90)
            ex = x + math.cos(ang) * ln * rnd.uniform(0.6, 1.0) + sway * 14 * math.sin(sway + x)
            ey = y + math.sin(ang) * ln * rnd.uniform(0.6, 1.0)
            cxp = x + math.cos(ang) * ln * 0.35
            cyp = y + math.sin(ang) * ln * 0.95
            ctx.set_line_width(rnd.uniform(7, 13))
            ctx.set_line_cap(cairo.LINE_CAP_ROUND)
            ctx.move_to(x, y + 30)
            ctx.curve_to(cxp, cyp, cxp + (ex - cxp) * 0.6, cyp + (ey - cyp) * 0.5, ex, ey)
            ctx.stroke()
            # hojitas
            for t in (0.4, 0.55, 0.7, 0.85):
                px = x + (ex - x) * t; py = y + (ey - y) * t
                ctx.set_line_width(4)
                ctx.move_to(px, py); ctx.line_to(px - 22, py + 16); ctx.stroke()
                ctx.move_to(px, py); ctx.line_to(px + 22, py + 16); ctx.stroke()


# ---------- figuras ----------
def limb(ctx, p0, p1, wdt):
    ctx.set_line_width(wdt)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(*p0); ctx.line_to(*p1); ctx.stroke()


def lerp(a, b, t):
    return a + (b - a) * t


def archer(ctx, x, y, s, draw=1.0, facing=1, col='#0b0d10', rim='#e8b24a', sway=0.0, aim_up=0.0, glowing=0.0, hood=True):
    """Arquero de perfil. (x,y)=pies. s=escala (altura ~ 100*s). draw 0..1 tensión."""
    def P(px, py):
        return (px * facing, py)
    def body(cc, c):
        cc.set_source_rgba(*hexc(c))
        # piernas
        limb(cc, P(-4, -52), P(-9, -27), 8.5); limb(cc, P(-9, -27), P(-17, 0), 7)
        limb(cc, P(5, -52), P(13, -28), 8.5); limb(cc, P(13, -28), P(21, 0), 7)
        # torso
        cc.move_to(*P(-7, -52)); cc.line_to(*P(-7, -83)); cc.line_to(*P(8, -85)); cc.line_to(*P(7, -52)); cc.close_path(); cc.fill()
        # cabeza + capucha
        hx, hy = 1, -94
        cc.arc(hx * facing, hy, 7.2, 0, 2 * math.pi); cc.fill()
        if hood:
            cc.move_to(*P(-9, -86)); cc.curve_to(*P(-12, -100), *P(-2, -110), *P(6, -102)); cc.curve_to(*P(12, -97), *P(10, -90), *P(8, -86)); cc.close_path(); cc.fill()
        # capa al viento
        cc.move_to(*P(-8, -86)); cc.curve_to(*P(-28 - sway * 6, -78), *P(-40 - sway * 10, -40 + sway * 4), *P(-46 - sway * 14, -10 + sway * 6))
        cc.curve_to(*P(-30 - sway * 8, -34), *P(-18, -48), *P(-8, -50)); cc.close_path(); cc.fill()
        # brazo del arco (extendido) y brazo de tensar
        bh = (40, -84 - aim_up * 8)
        limb(cc, P(4, -82), bh, 8)
        dh = (lerp(38, 3, draw), -84 - aim_up * 6)
        limb(cc, P(4, -82), P(lerp(24, -4, draw) , -74 - aim_up * 3), 7)
        limb(cc, P(lerp(24, -4, draw), -74 - aim_up * 3), P(*dh), 6)
        # arco
        cc.set_line_width(5.5)
        cc.move_to(*P(bh[0] + 2, bh[1] - 44)); cc.curve_to(*P(bh[0] + 22 + draw * 4, bh[1] - 22), *P(bh[0] + 22 + draw * 4, bh[1] + 22), *P(bh[0] + 2, bh[1] + 44)); cc.stroke()
        # cuerda
        cc.set_line_width(1.6)
        cc.move_to(*P(bh[0] + 2, bh[1] - 44)); cc.line_to(*P(*dh)); cc.line_to(*P(bh[0] + 2, bh[1] + 44)); cc.stroke()
        # flecha
        if draw > 0.02:
            cc.set_line_width(2.6)
            cc.move_to(*P(*dh)); cc.line_to(*P(bh[0] + 12, bh[1])); cc.stroke()
    ctx.save()
    ctx.translate(x, y); ctx.scale(s, s)
    # borde de luz: silueta clara desplazada, luego silueta oscura
    ctx.save(); ctx.translate(1.8 * facing, -1.4); body(ctx, rim); ctx.restore()
    body(ctx, col)
    if glowing > 0:
        glow(ctx, 40 * facing, -84, 48, '#ffd35a', glowing * 0.8)
    ctx.restore()


def archer_seated(ctx, x, y, s, col='#0b0d10', rim='#e8b24a', breathe=0.0):
    def body(cc, c):
        cc.set_source_rgba(*hexc(c))
        # piernas flexionadas (rodillas arriba)
        limb(cc, P(0, -10), P(26, -40 - breathe), 12); limb(cc, P(26, -40 - breathe), P(46, -5), 10)
        # torso reclinado contra el árbol
        cc.move_to(*P(-6, -10)); cc.line_to(*P(-14, -62)); cc.line_to(*P(4, -66)); cc.line_to(*P(8, -14)); cc.close_path(); cc.fill()
        cc.arc(-6 * facing, -76, 7.2, 0, 2 * math.pi); cc.fill()
        cc.move_to(*P(-16, -66)); cc.curve_to(*P(-20, -84), *P(-8, -94), *P(2, -84)); cc.curve_to(*P(6, -78), *P(4, -70), *P(2, -66)); cc.close_path(); cc.fill()
        # brazo sobre el arco apoyado en rodillas
        limb(cc, P(-2, -58), P(24, -50), 7)
        cc.set_line_width(4)
        cc.move_to(*P(8, -80)); cc.curve_to(*P(52, -62), *P(58, -34), *P(30, -34)); cc.stroke()
    facing = 1
    def P(px, py): return (px, py)
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s)
    ctx.save(); ctx.translate(1.8, -1.4); body(ctx, rim); ctx.restore()
    body(ctx, col)
    ctx.restore()


def boar(ctx, x, y, s, col='#0a0c0e', rim='#d9a441', facing=-1, step=0.0, tilt=0.0):
    def body(cc, c):
        cc.set_source_rgba(*hexc(c))
        cc.save(); cc.scale(facing, 1)
        # lomo con joroba
        cc.move_to(-44, -30); cc.curve_to(-40, -66, -6, -74, 18, -62); cc.curve_to(34, -56, 44, -48, 52, -40)
        # cabeza hacia abajo y hocico
        cc.curve_to(66, -34, 76, -26, 78, -20); cc.line_to(70, -14); cc.curve_to(60, -18, 52, -16, 44, -18)
        cc.curve_to(30, -14, 10, -14, -8, -16); cc.curve_to(-30, -14, -44, -18, -44, -30); cc.close_path(); cc.fill()
        # cresta de cerdas
        for i in range(9):
            px = -34 + i * 7
            cc.move_to(px, -64 + abs(i - 4) * 1.5); cc.line_to(px + 3, -74 + abs(i - 4) * 1.5); cc.line_to(px + 6, -64 + abs(i - 4) * 1.5); cc.fill()
        # oreja y colmillo
        cc.move_to(46, -52); cc.line_to(50, -64); cc.line_to(56, -50); cc.fill()
        cc.set_line_width(2.6); cc.move_to(68, -18); cc.curve_to(72, -26, 74, -30, 70, -34); cc.stroke()
        # patas
        for lx in (-32, -20, 22, 34):
            sw = math.sin(step + lx) * 4
            limb(cc, (lx, -18), (lx + sw, 0), 5.5)
        cc.restore()
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(s, s)
    ctx.save(); ctx.translate(-1.5 * facing, -1.2); body(ctx, rim); ctx.restore()
    body(ctx, col)
    ctx.restore()


def particles(ctx, t, n, w, h, col, seed=2, speed=14, size=(1.5, 4), alpha=0.7):
    rnd = random.Random(seed)
    for i in range(n):
        x0 = rnd.uniform(0, w); y0 = rnd.uniform(0, h)
        sp = rnd.uniform(0.4, 1.6) * speed
        ph = rnd.uniform(0, 6.28)
        x = (x0 + math.sin(t * 0.6 + ph) * 40 + t * sp * 0.4) % w
        y = (y0 - t * sp) % h
        r = rnd.uniform(*size)
        a = alpha * (0.5 + 0.5 * math.sin(t * 2.0 + ph))
        glow(ctx, x, y, r * 5, col, a * 0.9)
        ctx.set_source_rgba(*hexc('#ffffff', a))
        ctx.arc(x, y, r * 0.8, 0, 2 * math.pi); ctx.fill()


def text_center(ctx, txt, x, y, size, col='#ffffff', font='DejaVu Serif', bold=True, spacing=0, a=1.0, stroke=None):
    ctx.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(size)
    # medir con spacing
    widths = [ctx.text_extents(c).x_advance + spacing for c in txt]
    total = sum(widths) - spacing
    cx = x - total / 2
    for c, wd in zip(txt, widths):
        ctx.move_to(cx, y)
        if stroke:
            ctx.text_path(c); ctx.set_source_rgba(*stroke); ctx.set_line_width(size * 0.14); ctx.stroke_preserve()
            ctx.set_source_rgba(*hexc(col, a)); ctx.fill()
        else:
            ctx.set_source_rgba(*hexc(col, a)); ctx.show_text(c)
        cx += wd
    return total
