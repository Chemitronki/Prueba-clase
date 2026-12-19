import {registerRoot, Composition, AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, staticFile, Img, Audio, random} from 'remotion';
import React from 'react';
// @ts-ignore
import tl from '../public/ep4/timeline.json';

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
const Flames: React.FC<{lean: number; x?: number; w?: number; y?: number; n?: number; a?: number}> = ({lean, x = 740, w = 520, y = 1470, n = 9, a = 1}) => {
  const t = useT();
  const els = [];
  for (let i = 0; i < n; i++) {
    const fx = x - w + (i / (n - 1)) * 2 * w;
    const hh = 160 + 120 * Math.abs(Math.sin(t * 2.1 + i * 1.7)) + (i % 3) * 40;
    const sw = Math.sin(t * 3 + i) * 14 + lean * 150 * (hh / 280);
    els.push(<path key={i} d={`M ${fx - 36} ${y} Q ${fx - 20 + sw * 0.4} ${y - hh * 0.6} ${fx + sw} ${y - hh} Q ${fx + 20 + sw * 0.4} ${y - hh * 0.5} ${fx + 36} ${y} Z`} fill="url(#fg)" opacity={0.85 * a} />);
  }
  return <svg width={1480} height={1920} style={{position: 'absolute', left: -200, top: 0}} viewBox="0 0 1480 1920"><defs><linearGradient id="fg" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffe08a" /><stop offset="0.35" stopColor="#ff8a20" /><stop offset="1" stopColor="#b01808" stopOpacity="0" /></linearGradient></defs><g transform="translate(200 0)">{els}</g></svg>;
};
const Eyes: React.FC<{a: number}> = ({a}) => <div style={{position: 'absolute', left: 218, top: 142, width: 100, height: 60, background: `radial-gradient(ellipse, rgba(255,60,20,${0.55 * a}), transparent 70%)`}} />;
const Pier: React.FC<{u: number; pan: number; z: number; ox: number; children: React.ReactNode}> = ({u, pan, z, ox, children}) => (
  <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: `${ox}px 1400px`}}>
    <Layer src="p_far.png" t={u} dur={20} x0={0} x1={-pan * 0.2} />
    <Layer src="p_sea.png" t={u} dur={20} x0={0} x1={-pan * 0.45} />
    <Layer src="p_pier.png" t={u} dur={20} x0={0} x1={-pan * 0.8} />
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${-pan * 0.8}px)`}}>{children}</div>
  </div>
);
const Villager: React.FC<{x: number; s: number; seed: number}> = ({x, s, seed}) => {
  const t = useT();
  const sw = Math.sin(t * 1.2 + seed) * 2;
  return (
    <div style={{position: 'absolute', left: x + sw, top: 1484 - 150 * s, width: 50 * s, height: 150 * s}}>
      <div style={{position: 'absolute', left: 14 * s, top: 0, width: 24 * s, height: 24 * s, borderRadius: '50%', background: '#0b0d10', boxShadow: '1px -1px 0 #e8b24a'}} />
      <div style={{position: 'absolute', left: 6 * s, top: 24 * s, width: 40 * s, height: 126 * s, borderRadius: `${16 * s}px ${16 * s}px 4px 4px`, background: '#0b0d10', boxShadow: '2px -1px 0 #e8b24a'}} />
    </div>
  );
};
const SPt = (x: number, y: number, s: number, px: number, py: number, flip = false) => ({x: x + (flip ? -1 : 1) * 5 * px * s, y: y + 5 * py * s});
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const Wob: React.FC<{dy?: number; dx?: number; rot?: number; op?: number; children: React.ReactNode}> = ({dy = 0, dx = 0, rot = 0, op = 1, children}) => (
  <div style={{position: 'absolute', inset: 0, opacity: op, transform: `translate(${dx}px,${dy}px) rotate(${rot}deg)`}}>{children}</div>
);
const FireGlow: React.FC = () => {
  const t = useT();
  const f = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 5.3) + 0.06 * Math.sin(t * 23);
  return <div style={{position: 'absolute', left: 975 - 520, top: 1440 - 520, width: 1040, height: 1040, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,150,50,.55), rgba(255,100,20,.15) 45%, transparent 70%)', opacity: f, mixBlendMode: 'screen'}} />;
};
const Birds: React.FC<{t0: number; dir: number; seed: number}> = ({t0, dir, seed}) => {
  const t = useT();
  const dt = t - t0;
  if (dt < 0 || dt > 4.5) return null;
  const els = [];
  for (let i = 0; i < 7; i++) {
    const sx = 160 + random(`bx${seed}${i}`) * 760, sy = 520 + random(`by${seed}${i}`) * 320;
    const vx = dir * (120 + random(`bv${seed}${i}`) * 160), vy = -(60 + random(`bw${seed}${i}`) * 120) * (dir > 0 ? 1 : -0.3);
    const x = dir > 0 ? sx + vx * dt : 1200 - (1200 - sx) * 0 + vx * (dt - 4.5) * 1 + sx * 0.0 + (dir < 0 ? 0 : 0);
    const y = dir > 0 ? sy + vy * dt : 300 + random(`by${seed}${i}`) * 200 + 14 * Math.sin(dt * 3 + i);
    const fl = Math.sin(dt * 14 + i * 2);
    const a = Math.min(sm(dt / 0.3), 1 - sm((dt - 3.6) / 0.9));
    els.push(<g key={i} transform={`translate(${x} ${y}) scale(2.2 ${2.2 * (0.4 + 0.6 * fl)})`} opacity={a}><path d="M-14 0 Q-7 -10 0 0 Q7 -10 14 0" fill="none" stroke="#0b0d10" strokeWidth={3.2} strokeLinecap="round" /></g>);
  }
  return <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>{els}</svg>;
};

// ---------------- cabaña
const Token: React.FC<{x: number; a: number; kind: number}> = ({x, a, kind}) => {
  const icons = [
    <path key="s" d="M-40 -30 L-20 -42 L-8 -34 L8 -34 L20 -42 L40 -30 L30 -6 L20 -12 L20 40 L-20 40 L-20 -12 L-30 -6 Z" />,
    <g key="k"><path d="M-6 -52 L10 14 L-6 14 Z" /><rect x={-12} y={14} width={22} height={34} rx={4} /></g>,
    <g key="f"><path d="M-30 20 L-18 -26 L8 -38 L34 -8 L24 30 L-6 38 Z" /><path d="M36 -34 L52 -50 M40 -14 L60 -18 M28 -46 L32 -64" stroke="#ffd35a" strokeWidth={5} fill="none" strokeLinecap="round" /></g>,
    <g key="b"><path d="M-14 -56 Q50 0 -14 56" fill="none" stroke="#0b0d10" strokeWidth={9} strokeLinecap="round" /><path d="M-14 -56 L-14 56" stroke="#0b0d10" strokeWidth={3} /></g>,
  ];
  const sc = 0.6 + 0.4 * sm(a);
  return (
    <g transform={`translate(${x} 1700) scale(${sc})`} opacity={sm(a)}>
      <circle r={96} fill="rgba(12,8,6,.92)" stroke="#e8b24a" strokeWidth={5} />
      <g fill="#0b0d10" stroke="#e8b24a" strokeWidth={5} strokeLinejoin="round">{icons[kind]}</g>
    </g>
  );
};
const SceneCabin: React.FC<{u0: number; ph: 'H' | 'C' | 'A' | 'B'}> = ({u0, ph}) => {
  const t = useT();
  const u = t - u0;
  const bob = Math.sin(t * 2.4) * 2;
  let keys: Key[], cx = 300, ax = 720, aFlip = true, cFlip = false, cSrc = 'archer_idle.png', aSrc = 'aguja_sit.png', cdy = 0, door = 0, cOp = 1, adx = 0, arot = 0, tr = 1.5;
  if (ph === 'H') {
    keys = [{t: 0, z: 2.3, ox: 540, oy: 1560}, {t: 1.2, z: 1.1, ox: 560, oy: 1300}];
    tr = 3.2;
  } else if (ph === 'C') {
    keys = [
      {t: 0, z: 1.0, ox: 540, oy: 1250},
      {t: CUE['C2'].t0 - 0.2, z: 1.5, ox: 700, oy: 1250},
      {t: CUE['C4'].t0 - 0.2, z: 1.6, ox: 420, oy: 1450},
      {t: CUE['C5'].t0 - 0.2, z: 1.15, ox: 560, oy: 1300},
    ];
    cdy = -Math.abs(Math.sin(t * 2.2)) * 4;
    arot = t > CUE['C2'].t0 + 0.6 && t < CUE['C2'].t0 + 3.2 ? Math.sin(t * 6) * 1.6 : 0;
  } else if (ph === 'A') {
    keys = [
      {t: 0, z: 1.2, ox: 540, oy: 1300},
      {t: CUE['A3'].t0 - 0.2, z: 1.5, ox: 700, oy: 1250},
      {t: CUE['A4'].t0 - 0.2, z: 1.3, ox: 520, oy: 1300},
    ];
    cx = 380; ax = 700;
  } else {
    keys = [
      {t: 0, z: 1.15, ox: 540, oy: 1300},
      {t: CUE['B2'].t0 + 0.5, z: 1.8, ox: 520, oy: 1300},
      {t: CUE['B5'].t0 - 0.2, z: 1.35, ox: 600, oy: 1300},
      {t: CUE['B6'].t0 - 0.1, z: 1.4, ox: 260, oy: 1300},
    ];
    cSrc = 'arp_idle.png'; aSrc = 'aguja.png';
    const h = sm((t - (CUE['B2'].t0 + 1.2)) / 2.2) * (1 - sm((t - CUE['B5'].t0) / 1.0));
    cx = lerp(340, 480, h); ax = lerp(720, 575, h);
    aFlip = !(t > CUE['B5'].t0 + 0.3);
    const wk = sm((t - CUE['B6'].t0) / (CUE['B6'].t1 - CUE['B6'].t0 + 0.4));
    if (t > CUE['B6'].t0 - 0.2) { cFlip = true; cx = lerp(340, -80, wk); cdy = -Math.abs(Math.sin(t * 6)) * 6; cOp = 1 - sm((wk - 0.75) / 0.25); }
    door = 0.3 + 0.65 * sm((t - CUE['B5'].t0) / (CUE['B6'].t1 - CUE['B5'].t0));
  }
  const c = cam(keys, t, tr);
  const itemsA = sm((t - (CUE['C4'].t0 - 0.2)) / 0.6) * (1 - sm((t - (CUE['C5'].t0 - 0.3)) / 0.6));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="cabin_bg.png" t={u} dur={60} x0={0} x1={-20} />
        {ph === 'B' && <div style={{position: 'absolute', left: 10, top: 980, width: 240, height: 600, borderRadius: '120px 120px 0 0', background: `linear-gradient(90deg, rgba(215,228,255,${door}), rgba(215,228,255,${door * 0.25}) 70%, transparent)`, filter: 'blur(6px)'}} />}
        <FireGlow />
        {ph !== 'B' && <Img src={L('petate.png')} style={{position: 'absolute', left: (ph === 'H' ? 540 : 440) - 155, top: 1600 - 112, width: 310, height: 223}} />}
        <Wob dy={cdy} op={cOp}><Sprite src={cSrc} x={cx} y={1560} s={0.8} flip={cFlip} /></Wob>
        <Wob dy={bob} dx={adx} rot={arot}><Sprite src={aSrc} x={ax} y={1560} s={0.8} flip={aFlip} /></Wob>
      </div>
      <Embers n={26} color="#ffd9a0" seed={21} speed={22} size={3} alpha={0.45} />
      <Grade tint="#ffa860" a={0.16} />
      {itemsA > 0.01 && (
        <AbsoluteFill style={{background: `rgba(6,4,6,${0.55 * itemsA})`}}>
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            {[0, 1, 2, 3].map((i) => <Token key={i} x={150 + i * 260} kind={i} a={(t - (CUE['C4'].t0 + 0.5 + i * 1.0)) / 0.6} />)}
          </svg>
        </AbsoluteFill>
      )}
      <Vignette s={0.75} />
    </AbsoluteFill>
  );
};

// ---------------- sendero en la niebla
const SceneForest: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const stopT = CUE['E2'].t0 - u0;
  const hush = sm((t - CUE['E2'].t0) / 1.5);
  const keys: Key[] = [{t: 0, z: 1.0, ox: 540, oy: 1300}, {t: CUE['E3'].t0 - 0.2, z: 1.7, ox: 460, oy: 1250}];
  const c = cam(keys, t, 1.4);
  const uu = Math.min(u, stopT);
  const cx = lerp(120, 400, sm(uu / stopT));
  const walking = t < CUE['E2'].t0;
  const dy = walking ? -Math.abs(Math.sin(t * 5.2)) * 6 : 0;
  const src = t > CUE['E3'].t0 ? 'arp_ready.png' : 'arp_idle.png';
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="f_far.png" t={uu} dur={stopT} x0={0} x1={-60} z0={1} z1={1.06} oy={1500} />
        <Layer src="f_mid.png" t={uu} dur={stopT} x0={0} x1={-170} z0={1} z1={1.12} oy={1500} />
        <Wob dy={dy}><Sprite src={src} x={cx} y={1530} s={0.8} /></Wob>
        <Layer src="f_near.png" t={uu} dur={stopT} x0={0} x1={-320} z0={1} z1={1.2} oy={1500} />
        <Birds t0={CUE['E2'].t0 - 0.1} dir={1} seed={4} />
      </div>
      <Fog color="rgba(205,220,232,.9)" a={0.3 + 0.22 * hush} y={1000} />
      <Fog color="rgba(205,220,232,.9)" a={0.25} y={1350} />
      <Grade tint="#6f90b4" a={0.25} />
      <Vignette s={0.6 + 0.3 * hush} />
    </AbsoluteFill>
  );
};

// ---------------- la emboscada
const SceneAmb: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const CL = {x: 200, y: 1520, s: 0.85}, BM = {x: 760, y: 1520, s: 0.8};
  const hand = SPt(BM.x, BM.y, BM.s, 34, -86, true), tip = SPt(BM.x, BM.y, BM.s, 62, -112, true);
  const mid = {x: (hand.x + tip.x) / 2, y: (hand.y + tip.y) / 2};
  const a0 = SPt(CL.x, CL.y, CL.s, 52, -84);
  const tFire = CUE['E7'].t0 + 0.05, flight = 0.38;
  const aP = clamp01((t - tFire) / flight);
  const hitFrac = (mid.x - a0.x) / (900 - a0.x);
  const tHit = tFire + flight * hitFrac;
  const hitDt = t - tHit;
  const broken = hitDt > 0;
  const keys: Key[] = [
    {t: 0, z: 1.15, ox: 600, oy: 1300},
    {t: CUE['E4'].t0 - 0.2, z: 1.25, ox: 560, oy: 1250},
    {t: CUE['E5'].t0 - 0.2, z: 1.6, ox: 453, oy: 1200},
    {t: CUE['E6'].t0 - 0.2, z: 1.6, ox: 400, oy: 1200},
    {t: CUE['E7'].t0 - 0.1, z: 1.9, ox: 422, oy: 1170},
    {t: CUE['E8'].t0 - 0.2, z: 1.5, ox: 420, oy: 1200},
    {t: CUE['E9'].t0 - 0.2, z: 1.2, ox: 560, oy: 1250},
  ];
  const c = cam(keys, t, 1.3);
  const shake = broken ? Math.exp(-hitDt * 7) * Math.sin(hitDt * 60) * 7 : 0;
  // Clover
  const dStart = CUE['E6'].t0 + 0.4, dEnd = CUE['E7'].t0 - 0.1;
  let src = 'arp_ready.png';
  if (t >= dStart && t < dEnd) src = `arp_${Math.min(8, Math.floor(clamp01((t - dStart) / (dEnd - dStart)) * 9))}.png`;
  else if (t >= dEnd && t < CUE['E8'].t0) src = t < tFire ? 'arp_8.png' : 'arp_0.png';
  else if (t >= CUE['E8'].t0 && t < CUE['E9'].t0 + 0.5) src = 'arp_6.png';
  else if (t >= CUE['E9'].t0 + 0.5) src = 'arp_ready.png';
  // bandidos
  const appear = (i: number) => sm((t - (CUE['E4'].t0 - 0.2 + i * 0.6)) / 1.2);
  const ret = sm((t - (CUE['E9'].t0 + 0.2)) / 3.2);
  const rec = broken ? 16 * Math.exp(-hitDt * 5) : 0;
  const B = [
    {src: 'bandit_m0.png', x: BM.x, y: BM.y, s: BM.s},
    {src: 'bandit_s.png', x: 900, y: 1500, s: 0.74},
    {src: 'bandit_s.png', x: 1010, y: 1480, s: 0.68},
  ];
  const dir = {x: 900 - a0.x, y: (mid.y - a0.y) / (mid.x - a0.x) * (900 - a0.x)};
  const dl = Math.hypot(dir.x, dir.y), ux = dir.x / dl, uy = dir.y / dl;
  const hx = a0.x + dir.x * aP, hy = a0.y + dir.y * aP;
  const pieceDt = Math.max(0, Math.min(hitDt, 0.9));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${shake}px, ${-shake * 0.6}px) scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="f_clear.png" t={u} dur={50} x0={0} x1={-40} />
        <Sprite src={src} x={CL.x} y={CL.y} s={CL.s} />
        {B.map((b, i) => (
          <div key={i} style={{opacity: appear(i) * (1 - ret), transform: `translateX(${(1 - appear(i)) * 140 + ret * 240 + (i === 0 ? rec : 0)}px)`, position: 'absolute', inset: 0}}>
            <Sprite src={b.src} x={b.x} y={b.y + Math.abs(Math.sin(t * 3 + i)) * 2} s={b.s} flip />
          </div>
        ))}
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: appear(0) * (1 - ret), transform: `translateX(${(1 - appear(0)) * 140 + ret * 240 + rec}px)`}}>
          {!broken ? (
            <g><line x1={hand.x - 3} y1={hand.y + 3} x2={tip.x - 3} y2={tip.y + 3} stroke="#9fd08a" strokeWidth={26} strokeLinecap="round" /><line x1={hand.x} y1={hand.y} x2={tip.x} y2={tip.y} stroke="#0b0d10" strokeWidth={26} strokeLinecap="round" /></g>
          ) : (
            <g>
              <line x1={hand.x - 3} y1={hand.y + 3} x2={mid.x - 3} y2={mid.y + 3} stroke="#9fd08a" strokeWidth={26} strokeLinecap="round" />
              <line x1={hand.x} y1={hand.y} x2={mid.x} y2={mid.y} stroke="#0b0d10" strokeWidth={26} strokeLinecap="round" />
              <g transform={`translate(${-95 * pieceDt} ${Math.min(520 * pieceDt * pieceDt, 1500 - mid.y)}) rotate(${-120 * pieceDt} ${mid.x} ${mid.y})`}>
                <line x1={mid.x - 3} y1={mid.y + 3} x2={tip.x - 3} y2={tip.y + 3} stroke="#9fd08a" strokeWidth={26} strokeLinecap="round" />
                <line x1={mid.x} y1={mid.y} x2={tip.x} y2={tip.y} stroke="#0b0d10" strokeWidth={26} strokeLinecap="round" />
              </g>
            </g>
          )}
        </svg>
        {aP > 0 && aP < 1 && (
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
            <line x1={hx - ux * 150} y1={hy - uy * 150} x2={hx} y2={hy} stroke="rgba(255,240,200,.45)" strokeWidth={14} strokeLinecap="round" />
            <line x1={hx - ux * 90} y1={hy - uy * 90} x2={hx} y2={hy} stroke="#f3e2b0" strokeWidth={7} strokeLinecap="round" />
            <polygon points={`${hx + ux * 22},${hy + uy * 22} ${hx - uy * 11},${hy + ux * 11} ${hx + uy * 11},${hy - ux * 11}`} fill="#f3e2b0" />
          </svg>
        )}
        {broken && hitDt < 0.4 && <div style={{position: 'absolute', left: mid.x - 150, top: mid.y - 150, width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,245,200,.95), rgba(255,200,90,.4) 40%, transparent 70%)', opacity: Math.exp(-hitDt * 8)}} />}
        <Layer src="f_clear_fg.png" t={u} dur={50} x0={0} x1={-70} />
        <Birds t0={CUE['E9'].t0 + 1.0} dir={-1} seed={9} />
      </div>
      <Fog color="rgba(205,220,232,.9)" a={0.22} y={1250} />
      <Grade tint="#6f90b4" a={0.2} />
      <Vignette s={0.7} />
    </AbsoluteFill>
  );
};

// ---------------- claridad
const SceneClear: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const z = 1 + 0.45 * sm(u / 14);
  const pulse = clamp01((t - (CUE['K1'].t0 + 1.2)) / 3.5);
  const bend = 20 * sm((t - CUE['K2'].t0) / 0.5) * (1 - sm((t - CUE['K2'].t0 - 1.3) / 0.6));
  const piece = t < CUE['K2'].t0 + 1.1 ? 1 : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '440px 1250px'}}>
        <Layer src="f_clear.png" t={u} dur={30} x0={0} x1={-30} />
        <Wob dy={bend}><Sprite src="arp_idle.png" x={440} y={1520} s={0.9} /></Wob>
        {piece > 0 && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}><g stroke="#f3e2b0" strokeWidth={6} strokeLinecap="round"><line x1={560} y1={1545} x2={640} y2={1530} /><line x1={668} y1={1526} x2={700} y2={1520} strokeDasharray="6 8" /></g></svg>}
        <Layer src="f_clear_fg.png" t={u} dur={30} x0={0} x1={-50} />
      </div>
      <div style={{position: 'absolute', left: 440 - 500 * pulse, top: 1200 - 500 * pulse, width: 1000 * pulse, height: 1000 * pulse, borderRadius: '50%', border: '4px solid rgba(255,235,170,.9)', opacity: (1 - pulse) * 0.8}} />
      <AbsoluteFill style={{background: '#fff3c8', opacity: 0.16 * Math.sin(pulse * Math.PI), mixBlendMode: 'screen'}} />
      <Fog color="rgba(205,220,232,.9)" a={0.18} y={1250} />
      <Grade tint="#6f90b4" a={0.14} />
      <Vignette s={0.65} />
    </AbsoluteFill>
  );
};

// ---------------- Puerto Ceniza (llegada)
const ScenePort: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const dur = CUE['K4'].t1 - u0;
  const keys: Key[] = [
    {t: 0, z: 1.0, ox: 500}, {t: CUE['K3'].t0 - 0.2, z: 1.5, ox: 560}, {t: CUE['K4'].t0 - 0.2, z: 1.15, ox: 620},
  ].map((k) => ({...k, oy: 1400}));
  const c = cam(keys, t, 1.6);
  const walk = sm(u / (CUE['K3'].t0 - u0 + 1));
  const titleA = sm((t - u0 - 0.3) / 0.8) * (1 - sm((t - u0 - 3.0) / 0.7));
  const cx = lerp(-80, 520, walk);
  return (
    <AbsoluteFill>
      <Pier u={u} pan={60 * sm(u / dur)} z={c.z} ox={c.ox}>
        {[640, 700, 760, 930, 990, 1050, 1120].map((x, i) => <Villager key={i} x={x - 60} s={0.7 + (i % 3) * 0.08} seed={i} />)}
        <Sprite src="capitan.png" x={830} y={1484} s={0.8} flip />
        <Sprite src="capitan.png" x={1020} y={1484} s={0.62} flip />
        <div style={{position: 'absolute', left: 1130, top: 1484 - 360, width: 6, height: 360, background: '#0b0d10'}} />
        <div style={{position: 'absolute', left: 1068, top: 1484 - 350, width: 66, height: 120, background: 'linear-gradient(#27436f,#14233f)', clipPath: 'polygon(0 0,100% 0,100% 85%,50% 100%,0 85%)', border: '1px solid #9fc2ff'}} />
        <Sprite src="arp_idle.png" x={cx} y={1484 - (walk < 0.98 ? Math.abs(Math.sin(t * 6)) * 6 : 0)} s={0.8} />
      </Pier>
      <div style={{position: 'absolute', left: 0, right: 0, top: 520, opacity: titleA}}>
        <div style={Gold(86)}>PUERTO CENIZA</div>
      </div>
      <Embers n={22} color="#ffc27a" seed={9} speed={25} />
      <Grade tint="#ff7a30" a={0.2} />
      <Vignette />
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
        <div style={{fontFamily: 'CinzelB', fontSize: 52, letterSpacing: 10, color: '#fff', textShadow: '0 3px 8px #000'}}>CAPÍTULO 4</div>
        <div style={{fontFamily: 'CinzelR', fontSize: 38, letterSpacing: 6, color: '#f2cf7a', marginTop: 10, textShadow: '0 3px 8px #000'}}>CLOVER</div>
      </div>
      <AbsoluteFill style={{opacity: endA, background: '#05030a'}}>
        <Img src={L('cover.jpg')} style={{position: 'absolute', left: 90, top: 90, width: 900, height: 1350, transform: `scale(${cz})`, boxShadow: '0 0 80px rgba(230,170,70,.45)', border: '3px solid rgba(214,170,84,.8)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 1500, textAlign: 'center'}}>
          <div style={{fontFamily: 'CinzelB', fontSize: 50, color: '#fff', letterSpacing: 4, textShadow: '0 3px 8px #000'}}>NOVELA COMPLETA EN AMAZON</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 33, color: '#f2cf7a', marginTop: 16, letterSpacing: 1}}>Enlace en la descripción y en el canal</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 33, color: '#f2cf7a', marginTop: 8, letterSpacing: 2}}>Sigue la serie</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 34, color: '#cfe0ff', marginTop: 28, letterSpacing: 3}}>Próximo capítulo: CARMESÍ</div>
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
  const tC = s('C1', 0.45), tA = s('A2', 0.45), tB = s('B1', 0.4), tF = s('E1', 0.4), tM = s('E4', 0.4), tK = s('K1', 0.45), tP = CUE['K2'].t0 + 2.3, tE = s('Z4', 0.5);
  const t = useT();
  const cuts = [tC, tA, tB, tF, tM, tK, tP, tE];
  let dip = Math.max(1 - sm(t / 0.7), sm((t - (TOTAL - 1.0)) / 1.0));
  cuts.forEach((c) => { dip = Math.max(dip, Math.max(0, 1 - Math.abs(t - c) / 0.3)); });
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FontStyle />
      <Audio src={staticFile('ep4/mix.wav')} />
      <Show from={0} to={tC}><SceneCabin u0={0} ph="H" /></Show>
      <Show from={tC} to={tA}><SceneCabin u0={tC} ph="C" /></Show>
      <Show from={tA} to={tB}><SceneCabin u0={tA} ph="A" /></Show>
      <Show from={tB} to={tF}><SceneCabin u0={tB} ph="B" /></Show>
      <Show from={tF} to={tM}><SceneForest u0={tF} /></Show>
      <Show from={tM} to={tK}><SceneAmb u0={tM} /></Show>
      <Show from={tK} to={tP}><SceneClear u0={tK} /></Show>
      <Show from={tP} to={tE}><ScenePort u0={tP} /></Show>
      <Show from={tE} to={TOTAL + 1}><SceneE u0={tE} /></Show>
      <Captions />
      <AbsoluteFill style={{background: '#000', opacity: dip}} />
    </AbsoluteFill>
  );
};
const Root: React.FC = () => <Composition id="Ep4" component={Main} durationInFrames={Math.ceil(TOTAL * FPS)} fps={FPS} width={1080} height={1920} />;
registerRoot(Root);
