"""Ajustes de proporção no char.js do clone descartável, exclusivo das provas NZ."""
from pathlib import Path
import sys


def vestir(src):
    def trocar(de, para):
        nonlocal src
        if src.count(de) != 1:
            raise ValueError("API divergente: " + de[:40])
        src = src.replace(de, para)

    trocar("const INK = 0.5;", "const INK = 1.12;")
    trocar("const oname = o.outfit", """Object.assign(body,{sw:22,ww:20,hw:20,belly:0,leg:1.29,arm:1.01,hand:1.04});
  const oname = o.outfit""")
    # A altura/torso chibi mudou, mas a cinemática original usava braços adultos.
    # Reduzir os dois ossos mantém IK, articulações e punhos conectados.
    trocar("ua: 30.5 * hs", "ua: 21.0 * hs")
    trocar("fa: 27.5 * hs", "fa: 18.5 * hs")
    # A mesma pose pode estender a mão esquerda ou direita no plano de cena.
    trocar("reach: (B, op = {}) => ({ L: dn(B), R: { tx: (op.dx ?? -8) * B.hs, ty: (op.dy ?? 12) * B.hs, bend: 0, hand: op.hand || 'palm', ha: op.ha ?? 178, haf: 0, fore: op.fore ?? 1, fwd: 1 } }),",
           "reach: (B, op = {}) => { const a = { tx: (op.dx ?? -8) * B.hs, ty: (op.dy ?? 12) * B.hs, bend: 0, hand: op.hand || 'palm', ha: op.ha ?? 178, haf: 0, fore: op.fore ?? 1, fwd: 1 }; return op.side === 'left' ? { L: a, R: dn(B) } : { L: dn(B), R: a }; },")
    # Poses de braço cruzado recalibradas para o novo comprimento.
    trocar("tx: -1.72 * B.sx, ty: 24 * B.hs, bend: 0", "tx: -1.25 * B.sx, ty: 25 * B.hs, bend: 1")
    trocar("tx: -1.78 * B.sx, ty: 21 * B.hs, bend: 0", "tx: -1.30 * B.sx, ty: 21 * B.hs, bend: 1")
    trocar("gait === 'run' ? 210 : 132", "gait === 'run' ? 112 : 90")
    trocar("(2 + 6 * F.run)", "(3 + 12 * F.run)")
    trocar("(4 + 10 * F.run)", "(6 + 14 * F.run)")
    trocar("const hipY = -88 * hs", "const hipY = -66 * hs")
    trocar("42 * sit + 50 * crouch", "26 * sit + 32 * crouch")
    trocar("lerp(-45, -41, F.sit), -60", "lerp(-34, -31, F.sit), -46")
    trocar("const torso = curve(torsoPts, true, 0.5);",
           "const torso = curve(torsoPts, true, 0.16);")
    trocar("13.6) * hS;", "17.6) * hS;")
    trocar("head = curve(pts, true, 0.5);","head = ellipse(0,-1,16.35,16.8);")
    trocar("drawNose(ctx, X(0), 5.0 + fy, phi, ta, skin, ns, far);", "")
    trocar("drawHair(ctx, L, F, pts, X, fy, hatOn, far);",
           "ctx.save(); ctx.scale(1.36,1); drawHair(ctx,L,F,pts,X,fy,hatOn,far); ctx.restore(); if(L.fem){paint(ctx,circle(-11,-12,2.8),{fill:'#fed668',ink:.8});solid(ctx,circle(-11,-12,1.35),'#24e8da')}")
    trocar("() => drawHairBack(ctx, L, F)", "() => {ctx.save();ctx.scale(1.38,1);drawHairBack(ctx,L,F);ctx.restore()}")
    trocar("drawMouth(ctx, L, P, X, 10.4 + fy * 0.8,", "drawMouth(ctx, L, P, X, 8.4 + fy * 0.8,")
    trocar("const ix = ex - s * w,", """if (P.happy < .5 && lid > .08) {
    const x=ex+gx*1.12, y=ey+gy*.95+.7, h0=h*Math.min(lid,1.14)*.93;
    solid(ctx,ellipse(x,y,w*.65,h0), '#231932');
    if (h0>1.4) solid(ctx,circle(x-.55,y-h0*.42,.56),'#fff6cf');
    return;
  }
  const ix = ex - s * w,""")
    trocar("drawNeck(ctx, L, F, skin);", """drawNeck(ctx, L, F, skin);
    const sash=O.sash || '#ef6035', y=B.shY+4*hs, x=TX(0,y);
    paint(ctx,rrect(-B.sw*1.06,y-7*hs,B.sw*2.12,13*hs,5*hs),
      {fill:sash,ink:INK,shade:.35,rim:.5});
    paint(ctx,core.poly([[x,y],[x+6*hs,y+6*hs],[x,y+13*hs],[x-6*hs,y+6*hs]]),
      {fill:'#ffcd61',ink:.84,shade:.26});
    const belt=B.hipY-4*hs;
    paint(ctx,rrect(-B.hw,belt,B.hw*2,7*hs,2*hs),{fill:'#392738',ink:.85,shade:.3});
    paint(ctx,rrect(TX(0,belt)-4*hs,belt,8*hs,7*hs,1.5*hs),{fill:'#f4ac45',ink:.84});""")
    return src


if __name__ == '__main__':
    p = Path(sys.argv[1])/'engine/kit/char.js'
    p.write_text(vestir(p.read_text(encoding='utf8')), encoding='utf8')
