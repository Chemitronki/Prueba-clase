def archer2(ctx, x, y, s, bowdy=0.0, bowdx=0.0, draw=1.0, facing=1, col='#0b0d10', rim='#e8b24a', sway=0.0, aim_up=0.0, glowing=0.0, hood=True):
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
        bh = (40 + bowdx, -84 - aim_up * 8 + bowdy)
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


