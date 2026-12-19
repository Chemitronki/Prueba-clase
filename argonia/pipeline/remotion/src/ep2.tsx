import {registerRoot, Composition, AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, staticFile, Img, Audio, random} from 'remotion';
import React from 'react';
// @ts-ignore
import tl from '../public/ep2/timeline.json';

const FPS = 30;
const TOTAL = tl.total as number;
const CUE: Record<string, {t0: number; t1: number; text: string; scene: string}> = {};
(tl.tl as any[]).forEach((p) => (CUE[p.id] = p));
const sm = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const L = (n: string) => staticFile('l/' + n);

const FontStyle = () => (
  <style>{`
  @font-face{font-family:'CinzelB';src:url(${staticFile('cinzel700.woff2')}) format('woff2');font-weight:700}
  @font-face{font-family:'CinzelR';src:url(${staticFile('cinzel400.woff2')}) format('woff2');font-weight:400}
  `}</style>
);

const useT = () => { const f = useCurrentFrame(); return f / FPS; };

// capa con parallax: ancho 1480 (200 px de margen a cada lado)
const Layer: React.FC<{src: string; t: number; dur: number; x0?: number; x1?: number; z0?: number; z1?: number; ox?: number; oy?: number; style?: React.CSSProperties}> = ({src, t, dur, x0 = 0, x1 = 0, z0 = 1, z1 = 1, ox = 540, oy = 960, style}) => {
  const p = sm(t / dur);
  return <Img src={L(src)} style={{position: 'absolute', left: -200 + lerp(x0, x1, p), top: 0, width: 1480, height: 1920, transform: `scale(${lerp(z0, z1, p)})`, transformOrigin: `${ox + 200}px ${oy}px`, ...style}} />;
};

const Embers: React.FC<{n: number; color: string; seed: number; speed?: number; size?: number; alpha?: number}> = ({n, color, seed, speed = 60, size = 4, alpha = 0.9}) => {
  const t = useT();
  const els = [];
  for (let i = 0; i < n; i++) {
    const x0 = random(`x${seed}${i}`) * 1080, y0 = random(`y${seed}${i}`) * 1920;
    const sp = (0.4 + random(`s${seed}${i}`) * 1.2) * speed, ph = random(`p${seed}${i}`) * 6.28;
    const x = (x0 + Math.sin(t * 0.8 + ph) * 40 + t * sp * 0.3 + 1080) % 1080;
    const y = ((y0 - t * sp) % 1920 + 1920) % 1920;
    const r = size * (0.5 + random(`r${seed}${i}`));
    const a = alpha * (0.4 + 0.6 * Math.sin(t * 2.2 + ph) ** 2);
    els.push(<div key={i} style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: color, boxShadow: `0 0 ${r * 6}px ${r * 2}px ${color}`, opacity: a}} />);
  }
  return <AbsoluteFill style={{mixBlendMode: 'screen'}}>{els}</AbsoluteFill>;
};

const Fog: React.FC<{color: string; a?: number; y?: number}> = ({color, a = 0.25, y = 1100}) => {
  const t = useT();
  return <div style={{position: 'absolute', left: -300 + Math.sin(t * 0.3) * 120, top: y, width: 1700, height: 700, background: `radial-gradient(ellipse at center, ${color} 0%, transparent 70%)`, opacity: a}} />;
};

const Rays: React.FC<{x: number; a?: number; col?: string}> = ({x, a = 0.2, col = '255,240,190'}) => {
  const t = useT();
  const rays = [];
  for (let i = 0; i < 9; i++) {
    const ang = -18 + i * 4.5 + Math.sin(t * 0.5 + i) * 1.2;
    rays.push(<div key={i} style={{position: 'absolute', left: x, top: -200, width: 140 + (i % 3) * 60, height: 2400, transformOrigin: '50% 0', transform: `rotate(${ang}deg)`, background: `linear-gradient(rgba(${col},${a * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 2) ** 2)}), transparent 85%)`}} />);
  }
  return <AbsoluteFill style={{mixBlendMode: 'screen', overflow: 'hidden'}}>{rays}</AbsoluteFill>;
};

const Vignette: React.FC<{s?: number}> = ({s = 0.7}) => <AbsoluteFill style={{background: `radial-gradient(ellipse at center, transparent 45%, rgba(4,2,6,${s}) 100%)`}} />;
const Grade: React.FC<{tint: string; a?: number}> = ({tint, a = 0.16}) => <AbsoluteFill style={{background: tint, opacity: a, mixBlendMode: 'soft-light'}} />;

const Gold = (sz: number, extra: React.CSSProperties = {}): React.CSSProperties => ({
  fontFamily: 'CinzelB', fontSize: sz, letterSpacing: sz * 0.12, textAlign: 'center',
  background: 'linear-gradient(#fff1b8 0%, #e6b84e 45%, #9a6a1e 55%, #f2cf7a 100%)', WebkitBackgroundClip: 'text', color: 'transparent',
  filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.9))', ...extra,
});

type Key = {t: number; z: number; ox: number; oy: number};
const cam = (keys: Key[], t: number, tr = 1.3) => {
  let i = 0;
  for (let k = 0; k < keys.length; k++) if (t >= keys[k].t) i = k;
  const c = keys[i], p = keys[Math.max(0, i - 1)];
  const b = i === 0 ? 1 : sm((t - c.t) / tr);
  return {z: lerp(p.z, c.z, b), ox: lerp(p.ox, c.ox, b), oy: lerp(p.oy, c.oy, b)};
};
const Sprite: React.FC<{src: string; x: number; y: number; s: number; flip?: boolean; style?: React.CSSProperties; children?: React.ReactNode}> = ({src, x, y, s, flip, style, children}) => (
  <div style={{position: 'absolute', left: x - 260 * s, top: y - 720 * s, width: 700, height: 780, transformOrigin: '0 0', transform: `scale(${s})`, ...style}}>
    <div style={{position: 'absolute', inset: 0, transformOrigin: '260px 720px', transform: flip ? 'scaleX(-1)' : undefined}}>
      <Img src={L(src)} style={{position: 'absolute', inset: 0, width: 700, height: 780}} />
    </div>
    {children}
  </div>
);
const Rain: React.FC<{a?: number; n?: number; speed?: number}> = ({a = 0.35, n = 70, speed = 1500}) => {
  const t = useT();
  const els = [];
  for (let i = 0; i < n; i++) {
    const x0 = random(`rx${i}`) * 1400 - 150, y0 = random(`ry${i}`) * 2100, len = 50 + random(`rl${i}`) * 70;
    const sp = speed * (0.7 + random(`rs${i}`) * 0.6);
    const y = ((y0 + t * sp) % 2100) - 100, x = x0 - y * 0.18;
    els.push(<line key={i} x1={x} y1={y} x2={x - len * 0.18} y2={y + len} stroke={`rgba(190,215,255,${a * (0.5 + random(`ra${i}`) * 0.5)})`} strokeWidth={2 + (i % 3)} />);
  }
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>{els}</svg>;
};
const LIGHT = [CUE['H1'].t0 + 1.3, CUE['K2'].t0 + 4.0, CUE['C5'].t0 + 1.6, CUE['N1'].t0 + 0.6, CUE['W5'].t0 + 5.0];
const Lightning: React.FC<{tint?: string}> = ({tint = '215,230,255'}) => {
  const t = useT();
  let a = 0;
  LIGHT.forEach((s) => {
    const d = t - s;
    if (d >= 0 && d < 0.9) a = Math.max(a, 0.75 * Math.exp(-d * 6) + (d > 0.18 ? 0.5 * Math.exp(-(d - 0.18) * 7) : 0));
  });
  return a > 0.01 ? <AbsoluteFill style={{background: `rgba(${tint},${Math.min(0.85, a)})`}} /> : null;
};

// ---------------- 1: Citadel bajo la lluvia
const SceneCit: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const z = 1 + 0.5 * sm(u / 19);
  const glowA = 0.5 + 0.4 * Math.sin(t * 2.4);
  const lab = sm((t - CUE['K1'].t0) / 0.8) * (1 - sm((t - CUE['K1'].t0 - 3.5) / 0.8));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '580px 1050px'}}>
        <Layer src="E_bg.png" t={u} dur={20} />
        <div style={{position: 'absolute', left: 580 - 60, top: 1020 - 60, width: 120, height: 120, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,214,120,.95), transparent 70%)', opacity: sm((t - CUE['K1'].t0 - 2) / 1.5) * glowA}} />
      </div>
      <Rain a={0.3} />
      <Embers n={14} color="#9fc2ff" seed={51} speed={-30} alpha={0.4} />
      <Grade tint="#4a6aa8" a={0.25} />
      <Lightning />
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, opacity: lab}}><div style={Gold(90)}>CITADEL</div></div>
      <Vignette s={0.75} />
    </AbsoluteFill>
  );
};

// ---------------- 2: consejo
const SceneHall: React.FC<{u0: number; who: 'council' | 'two'}> = ({u0, who}) => {
  const t = useT();
  const u = t - u0;
  const keys: Key[] = who === 'council' ? [
    {t: 0, z: 1.0, ox: 640, oy: 1300},
    {t: CUE['C2'].t0 - 0.3, z: 1.5, ox: 900, oy: 1250},
    {t: CUE['C3'].t0 - 0.3, z: 1.12, ox: 700, oy: 1300},
    {t: CUE['C4'].t0 - 0.2, z: 1.55, ox: 700, oy: 1230},
    {t: CUE['C5'].t0 - 0.2, z: 1.05, ox: 640, oy: 1300},
  ] : [
    {t: 0, z: 1.0, ox: 640, oy: 1300},
    {t: CUE['A2'].t0 - 0.3, z: 1.55, ox: 1000, oy: 1230},
    {t: CUE['A3'].t0 - 0.2, z: 1.55, ox: 450, oy: 1230},
    {t: CUE['A4'].t0 - 0.2, z: 1.1, ox: 700, oy: 1300},
  ];
  const c = cam(keys, t);
  const ax = who === 'council' ? 900 : lerp(1040, (t > CUE['A4'].t0 + 0.3 ? 1700 : 1040), sm((t - CUE['A4'].t0 - 0.3) / 3.2));
  const mist = who === 'two' ? sm((t - CUE['A2'].t0) / 2) : 0;
  const greenFx = who === 'two' ? sm((t - CUE['A4'].t0) / 2) : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="hall_bg.png" t={u} dur={40} x0={0} x1={-30} />
        {who === 'council' ? (
          <>
            {[[300, 'cons0.png', 0.7], [450, 'cons1.png', 0.72], [610, 'cons2.png', 0.7], [1060, 'cons1.png', 0.72], [1190, 'cons0.png', 0.7], [1320, 'cons2.png', 0.7]].map(([x, s, sc], i) => (
              <Sprite key={i} src={s as string} x={x as number} y={1500 + Math.sin(t * 0.8 + i) * 1.5} s={sc as number} flip={(x as number) > 740} />
            ))}
            <Sprite src="king.png" x={740} y={1500} s={0.78} />
            <Sprite src="andon.png" x={ax} y={1500} s={0.7} flip />
          </>
        ) : (
          <>
            <Sprite src="king.png" x={440} y={1500} s={0.8} />
            <Sprite src="andon.png" x={ax} y={1500} s={0.72} flip />
            <div style={{position: 'absolute', left: ax - 340, top: 1100, width: 700, height: 500, background: 'radial-gradient(ellipse, rgba(150,220,110,.38), transparent 65%)', opacity: mist * 0.8}} />
          </>
        )}
        <Layer src="hall_table.png" t={u} dur={40} x0={0} x1={-30} />
      </div>
      <Rain a={0.12} n={40} />
      <Embers n={20} color="#9fd0ff" seed={61} speed={20} alpha={0.4} />
      <Grade tint="#3a5aa0" a={0.2} />
      <AbsoluteFill style={{background: `rgba(90,170,60,${0.18 * greenFx})`}} />
      <Lightning />
      <Vignette s={0.75} />
    </AbsoluteFill>
  );
};

// ---------------- 4: ventana y retrato
const SceneWin: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const keys: Key[] = [
    {t: 0, z: 1.0, ox: 540, oy: 1100},
    {t: CUE['W2'].t0 - 0.2, z: 1.25, ox: 1000, oy: 1000},
    {t: CUE['W3'].t0 - 0.2, z: 1.05, ox: 500, oy: 1100},
  ];
  const c = cam(keys, t, 2.0);
  const lab = sm((t - CUE['W2'].t0 - 0.8) / 0.8) * (1 - sm((t - CUE['W3'].t0) / 0.6));
  const pA = sm((t - CUE['W4'].t0 - 0.9) / 1.2) * (1 - sm((t - CUE['W5'].t1 - 0.2) / 1.2));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="E_bg.png" t={u} dur={30} z0={1} z1={1.06} oy={1200} />
      </div>
      <Rain a={0.28} />
      {/* marco de la ventana */}
      <AbsoluteFill>
        <div style={{position: 'absolute', left: 0, top: 0, width: 70, height: 1920, background: '#05070d'}} />
        <div style={{position: 'absolute', right: 0, top: 0, width: 70, height: 1920, background: '#05070d'}} />
        <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 60, background: '#05070d'}} />
        <div style={{position: 'absolute', left: 0, top: 1560, width: 1080, height: 360, background: 'linear-gradient(#0a0e18,#05070d 30%)'}} />
        <div style={{position: 'absolute', left: 535, top: 0, width: 14, height: 1560, background: '#05070d'}} />
        <div style={{position: 'absolute', left: 0, top: 820, width: 1080, height: 14, background: '#05070d'}} />
      </AbsoluteFill>
      <Sprite src="king.png" x={290} y={1900} s={1.15} style={{filter: undefined}} />
      <div style={{position: 'absolute', left: 560, right: 0, top: 1130, opacity: lab, ...Gold(46), textAlign: 'center'}}>SELVARIUM</div>
      <div style={{position: 'absolute', left: 340, top: 560, width: 400, height: 520, opacity: pA, transform: `rotate(-3deg) scale(${1 + 0.03 * Math.sin(u)})`, boxShadow: '0 0 90px 20px rgba(160,190,255,.4)'}}>
        <Img src={L('retrato.png')} style={{width: 400, height: 520}} />
      </div>
      <Embers n={16} color="#cfe0ff" seed={71} speed={-25} alpha={0.35} />
      <Grade tint="#3a5aa0" a={0.22} />
      <Lightning />
      <Vignette s={0.8} />
    </AbsoluteFill>
  );
};

// ---------------- 5a: montañas del Averno
const SceneAv: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const z = 1 + 0.25 * sm(u / 8);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '540px 1250px'}}>
        <Layer src="averno_bg.png" t={u} dur={8} />
      </div>
      <Embers n={50} color="#ff8a40" seed={81} speed={90} size={5} alpha={0.9} />
      <Grade tint="#ff5a20" a={0.2} />
      <Lightning tint="255,170,110" />
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, opacity: sm((t - CUE['N1'].t0 - 1.5) / 0.8) * (1 - sm((t - CUE['N2'].t0 + 0.5) / 0.5))}}><div style={Gold(90)}>EL AVERNO</div></div>
      <Vignette s={0.7} />
    </AbsoluteFill>
  );
};

// ---------------- 5b: cueva de Nefestus
const SceneCave: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const keys: Key[] = [
    {t: 0, z: 1.0, ox: 740, oy: 1300},
    {t: CUE['N3'].t0 - 0.2, z: 1.7, ox: 740, oy: 1050},
    {t: CUE['N4'].t0 + 1.5, z: 2.4, ox: 740, oy: 900},
  ];
  const c = cam(keys, t, 2.4);
  const eyes = 0.55 + 0.25 * Math.sin(t * 3) + 0.4 * sm((t - CUE['N4'].t0) / 1.5);
  const smile = sm((t - CUE['N4'].t0 - 2.0) / 0.8);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="cave_bg.png" t={u} dur={30} z0={1} z1={1.04} />
        <Sprite src="nefestus.png" x={740} y={1500} s={0.95}>
          <div style={{position: 'absolute', left: 218, top: 142, width: 100, height: 60, background: `radial-gradient(ellipse, rgba(255,60,20,${0.5 * eyes}), transparent 70%)`}} />
          <div style={{position: 'absolute', left: 252, top: 205, width: 36, height: 14, borderBottom: '3px solid #ffe9c8', borderRadius: '0 0 20px 20px', opacity: smile, boxShadow: '0 4px 10px rgba(255,200,120,.5)'}} />
        </Sprite>
      </div>
      <Embers n={40} color="#ff9a50" seed={91} speed={70} size={5} alpha={0.9} />
      <Grade tint="#ff5a20" a={0.2} />
      <Vignette s={0.8} />
    </AbsoluteFill>
  );
};

// ---------------- título + portada
const SceneE: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const a1 = sm((t - CUE['Z4'].t0) / 1.2), a3 = sm((t - CUE['Z5'].t0) / 0.8);
  const endA = sm((t - (CUE['Z6'].t0 - 0.2)) / 1.0);
  const cz = 1.0 + 0.04 * sm((t - CUE['Z6'].t0) / 8);
  return (
    <AbsoluteFill>
      <Layer src="E_bg.png" t={t - u0} dur={14} z0={1} z1={1.08} oy={1200} />
      <Embers n={30} color="#ffd9a0" seed={3} alpha={0.5} />
      <Vignette s={0.6} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 640, opacity: a1}}>
        <div style={Gold(170)}>ARGONIA</div>
        <div style={{fontFamily: 'CinzelB', fontSize: 40, letterSpacing: 8, color: '#f2cf7a', textAlign: 'center', marginTop: 8, textShadow: '0 3px 8px #000'}}>SANGRE DE CIELO Y FUEGO</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 960, opacity: a3, textAlign: 'center'}}>
        <div style={{fontFamily: 'CinzelB', fontSize: 52, letterSpacing: 10, color: '#fff', textShadow: '0 3px 8px #000'}}>CAPÍTULO 2</div>
        <div style={{fontFamily: 'CinzelR', fontSize: 38, letterSpacing: 6, color: '#f2cf7a', marginTop: 10, textShadow: '0 3px 8px #000'}}>KILLIAN</div>
      </div>
      <AbsoluteFill style={{opacity: endA, background: '#05030a'}}>
        <Img src={L('cover.jpg')} style={{position: 'absolute', left: 90, top: 90, width: 900, height: 1350, transform: `scale(${cz})`, boxShadow: '0 0 80px rgba(230,170,70,.45)', border: '3px solid rgba(214,170,84,.8)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 1500, textAlign: 'center'}}>
          <div style={{fontFamily: 'CinzelB', fontSize: 50, color: '#fff', letterSpacing: 4, textShadow: '0 3px 8px #000'}}>NOVELA COMPLETA EN AMAZON</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 33, color: '#f2cf7a', marginTop: 16, letterSpacing: 1}}>Enlace en la descripción y en el canal</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 33, color: '#f2cf7a', marginTop: 8, letterSpacing: 2}}>Sigue la serie</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 34, color: '#cfe0ff', marginTop: 28, letterSpacing: 3}}>Próximo capítulo: NEFESTUS</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const NOCAP = new Set(['Z4', 'Z5', 'Z6']);
const Captions: React.FC = () => {
  const t = useT();
  const blk = (tl.tl as any[]).filter((p) => !NOCAP.has(p.id)).find((q) => t >= q.t0 - 0.05 && t <= q.t1 + 0.35);
  if (!blk) return null;
  const a = Math.min(sm((t - blk.t0 + 0.05) / 0.3), 1 - sm((t - blk.t1 - 0.05) / 0.3));
  const n = blk.text.length;
  const fs = n > 110 ? 46 : n > 80 ? 50 : 56;
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top: 190, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: a}}>
      <div style={{fontFamily: '"DejaVu Sans", sans-serif', fontWeight: 700, fontSize: fs, lineHeight: 1.25, color: '#fff', textAlign: 'center', WebkitTextStroke: '10px rgba(0,0,0,.85)', paintOrder: 'stroke fill', textShadow: '0 4px 12px #000'}}>{blk.text}</div>
    </div>
  );
};
const Show: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const t = useT();
  if (t < from || t >= to) return null;
  return <AbsoluteFill>{children}</AbsoluteFill>;
};
const Main: React.FC = () => {
  const s = (id: string, d: number) => CUE[id].t0 - d;
  const t1 = s('C1', 0.45), t2 = s('A1', 0.45), t3 = s('W1', 0.45), t4 = s('N1', 0.45), t5 = s('N2', 0.35), tE = s('Z4', 0.5);
  const t = useT();
  const cuts = [t1, t2, t3, t4, t5, tE];
  let dip = Math.max(1 - sm(t / 0.7), sm((t - (TOTAL - 1.0)) / 1.0));
  cuts.forEach((c) => { dip = Math.max(dip, Math.max(0, 1 - Math.abs(t - c) / 0.3)); });
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FontStyle />
      <Audio src={staticFile('ep2/mix.wav')} />
      <Show from={0} to={t1}><SceneCit u0={0} /></Show>
      <Show from={t1} to={t2}><SceneHall u0={t1} who="council" /></Show>
      <Show from={t2} to={t3}><SceneHall u0={t2} who="two" /></Show>
      <Show from={t3} to={t4}><SceneWin u0={t3} /></Show>
      <Show from={t4} to={t5}><SceneAv u0={t4} /></Show>
      <Show from={t5} to={tE}><SceneCave u0={t5} /></Show>
      <Show from={tE} to={TOTAL + 1}><SceneE u0={tE} /></Show>
      <Captions />
      <AbsoluteFill style={{background: '#000', opacity: dip}} />
    </AbsoluteFill>
  );
};
const Root: React.FC = () => <Composition id="Ep2" component={Main} durationInFrames={Math.ceil(TOTAL * FPS)} fps={FPS} width={1080} height={1920} />;
registerRoot(Root);
