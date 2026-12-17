import {registerRoot, Composition, AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, staticFile, Img, Audio, random} from 'remotion';
import React from 'react';
// @ts-ignore
import tl from '../public/timeline.json';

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

// ---------------- util cámara por claves
type Key = {t: number; z: number; ox: number; oy: number};
const cam = (keys: Key[], t: number, tr = 1.3) => {
  let i = 0;
  for (let k = 0; k < keys.length; k++) if (t >= keys[k].t) i = k;
  const c = keys[i], p = keys[Math.max(0, i - 1)];
  const b = i === 0 ? 1 : sm((t - c.t) / tr);
  return {z: lerp(p.z, c.z, b), ox: lerp(p.ox, c.ox, b), oy: lerp(p.oy, c.oy, b)};
};
const Sprite: React.FC<{src: string; x: number; y: number; s: number; flip?: boolean; style?: React.CSSProperties; w?: number; h?: number; ax?: number; ay?: number}> = ({src, x, y, s, flip, style, w = 700, h = 780, ax = 260, ay = 720}) => (
  <Img src={L(src)} style={{position: 'absolute', left: x - ax * s, top: y - ay * s, width: w * s, height: h * s, transformOrigin: `${ax * s}px ${ay * s}px`, transform: flip ? 'scaleX(-1)' : undefined, ...style}} />
);

// ---------------- Prólogo (portada + mapa)
const SECT = [
  {n: 'CIELO', a: -90, c0: '#fff6d0', c1: '#c79b3b', cue: 'M2'},
  {n: 'CITADEL', a: 0, c0: '#a9c8ee', c1: '#1d3552', cue: 'M3'},
  {n: 'SELVARIUM', a: 180, c0: '#8fe48a', c1: '#0f3820', cue: 'M4'},
  {n: 'AVERNO', a: 90, c0: '#ff7a3a', c1: '#3a0707', cue: 'M5'},
];
const wedge = (a: number, R: number) => {
  const a0 = ((a - 45) * Math.PI) / 180 + 0.012, a1 = ((a + 45) * Math.PI) / 180 - 0.012;
  return `M0 0 L${R * Math.cos(a0)} ${R * Math.sin(a0)} A${R} ${R} 0 0 1 ${R * Math.cos(a1)} ${R * Math.sin(a1)} Z`;
};
const SceneA: React.FC = () => {
  const t = useT();
  const brk = CUE['M6'].t0 + 1.2;
  const k = sm((t - brk) / 2.6);
  const heal = sm((t - CUE['M8'].t0) / 1.5); // tratado: los trozos se asientan
  const kk = k * (1 - 0.55 * heal);
  const R = 300, cx = 540, cy = 800;
  const mapA = sm((t - (CUE['M1'].t0 - 0.2)) / 1.2);
  const coverZ = 1.0 + t * 0.03;
  const war = sm((t - CUE['M6'].t0) / 3) * (1 - sm((t - CUE['M8'].t0) / 2));
  const m7 = sm((t - CUE['M7'].t0) / 2);
  return (
    <AbsoluteFill style={{background: '#04050d'}}>
      <AbsoluteFill style={{opacity: 1 - mapA}}>
        <Img src={L('cover.jpg')} style={{position: 'absolute', left: 540 - 540 * coverZ, top: 820 - 810 * coverZ, width: 1080 * coverZ, height: 1620 * coverZ}} />
        <AbsoluteFill style={{background: 'linear-gradient(rgba(0,0,0,.35), transparent 30%, transparent 55%, rgba(0,0,0,.8))'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: mapA}}>
        <Img src={L('A_bg.png')} style={{position: 'absolute', left: -200, top: 0, width: 1480, height: 1920}} />
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
          <defs>
            {SECT.map((s, i) => (<radialGradient id={`g${i}`} key={i} cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={s.c0} /><stop offset="1" stopColor={s.c1} /></radialGradient>))}
            <filter id="gl"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          <circle cx={cx} cy={cy} r={R * 1.14} fill="none" stroke="rgba(246,210,122,.35)" strokeWidth={2} />
          <circle cx={cx} cy={cy} r={R * 1.22} fill="none" stroke="rgba(246,210,122,.2)" strokeWidth={1} strokeDasharray="4 10" />
          {SECT.map((s, i) => {
            const al = sm((t - CUE[s.cue].t0) / 0.5);
            const rad = (s.a * Math.PI) / 180, d = kk * 135;
            const ox = cx + Math.cos(rad) * d, oy = cy + Math.sin(rad) * d;
            const rot = kk * 5 * (i % 2 ? 1 : -1);
            const lx = Math.cos(rad) * R * 0.62, ly = Math.sin(rad) * R * 0.62;
            return (
              <g key={i} transform={`translate(${ox} ${oy}) rotate(${rot})`} opacity={1 - 0.35 * m7 * (1 - heal)}>
                <path d={wedge(s.a, R)} fill={`url(#g${i})`} stroke={s.c0} strokeOpacity={0.4 + 0.6 * k} strokeWidth={3 + 4 * k} filter={al > 0.2 ? 'url(#gl)' : undefined} />
                <text x={lx} y={ly + 12} textAnchor="middle" fontFamily="CinzelB" fontSize={36} letterSpacing={5} fill="#fff" stroke="rgba(0,0,0,.7)" strokeWidth={5} paintOrder="stroke" opacity={al}>{s.n}</text>
              </g>
            );
          })}
        </svg>
        <Embers n={40} color="#ffcf7a" seed={1} alpha={0.6} />
        <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(255,70,20,.35), rgba(90,0,0,.55))', opacity: war * 0.8}} />
        {war > 0.05 && <Embers n={60} color="#ff7a30" seed={21} alpha={0.9 * war} speed={140} size={5} />}
      </AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 190, opacity: sm((t - CUE['M6'].t0 - 0.3) / 0.8) * (1 - sm((t - CUE['M7'].t0 - 2.5) / 0.8))}}>
        <div style={Gold(84)}>50 AÑOS DE GUERRA</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 190, opacity: sm((t - CUE['M8'].t0) / 0.8)}}>
        <div style={Gold(60)}>EL TRATADO</div>
        <div style={{fontFamily: 'CinzelR', fontSize: 38, letterSpacing: 6, color: '#f2cf7a', textAlign: 'center', marginTop: 12, textShadow: '0 3px 8px #000'}}>HACE TRES SIGLOS</div>
      </div>
      <Vignette s={0.6} />
    </AbsoluteFill>
  );
};

// ---------------- Bosque con arquero sentado
const SceneB: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  return (
    <AbsoluteFill>
      <Layer src="f_far.png" t={u} dur={14} x0={0} x1={-30} z0={1} z1={1.1} oy={1500} />
      <Layer src="f_mid.png" t={u} dur={14} x0={0} x1={-70} z0={1} z1={1.18} oy={1500} />
      <Rays x={880} />
      <Fog color="rgba(230,240,200,.5)" a={0.22} y={1000} />
      <Layer src="f_near.png" t={u} dur={14} x0={0} x1={-130} z0={1} z1={1.3} oy={1500} />
      <div style={{position: 'absolute', left: 420, top: 1040, width: 700, height: 600, transform: `scale(${1 + u * 0.012})`, transformOrigin: '300px 580px'}}>
        <div style={{position: 'absolute', left: 80, top: 60, width: 500, height: 500, background: 'radial-gradient(circle, rgba(255,226,150,.55), transparent 65%)'}} />
        <Img src={L('seated.png')} style={{position: 'absolute', inset: 0, transform: `translateY(${Math.sin(u * 1.8) * 2}px)`}} />
      </div>
      <Embers n={50} color="#ffd978" seed={5} speed={40} />
      <Grade tint="#ff8a30" a={0.18} />
      <Vignette />
    </AbsoluteFill>
  );
};

// ---------------- Cacería del jabalí
const SceneB2: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const tr = CUE['F4'].t0 + 0.95;
  const z = 1 + 0.1 * sm(u / 8);
  const punch = t > tr && t < tr + 0.6 ? 0.035 * Math.pow(1 - (t - tr) / 0.6, 2) : 0;
  const d = t < tr ? sm((t - CUE['F3'].t0 + 0.2) / (tr - CUE['F3'].t0 - 0.1)) : Math.max(0, 1 - (t - tr) * 9);
  const idx = Math.round(d * 8);
  const f = sm((t - tr - 0.1) / 0.55);
  const arrowP = (t - tr) / 0.28;
  const hush = sm((t - CUE['F5'].t0) / 1.2);
  return (
    <AbsoluteFill style={{transform: `scale(${1 + punch})`}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '420px 1250px'}}>
        <Layer src="f_clear.png" t={u} dur={10} x0={0} x1={-40} />
        <Rays x={820} a={0.22} />
        <Fog color="rgba(255,240,190,.6)" a={0.2} y={1250} />
        <Sprite src={`archer_${idx}.png`} x={320} y={1560} s={0.78} />
        <Img src={L('boar.png')} style={{position: 'absolute', left: 700 - 330 * 0.6, top: 1570 + 22 * f - 400 * 0.6, width: 700 * 0.6, height: 420 * 0.6, transformOrigin: `${330 * 0.6}px ${400 * 0.6}px`, transform: `rotate(${(t < tr ? Math.sin(t * 3) * 1.5 : -72 * f)}deg)`}} />
        {arrowP >= 0 && arrowP < 1 && (
          <div style={{position: 'absolute', left: lerp(440, 700, arrowP) - 110, top: lerp(1476, 1500, arrowP), width: 110, height: 5, background: 'linear-gradient(90deg,transparent,#fff0b0)', boxShadow: '0 0 30px 10px rgba(255,210,90,.8)', borderRadius: 3}} />
        )}
        {t > tr + 0.26 && t < tr + 0.8 && (() => { const g = (t - tr - 0.26) / 0.54; return <div style={{position: 'absolute', left: 700 - 160, top: 1500 - 160, width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,235,170,.9), transparent 70%)', transform: `scale(${0.2 + g * 1.3})`, opacity: 1 - g}} />; })()}
        <Layer src="f_clear_fg.png" t={u} dur={10} x0={0} x1={-90} />
      </div>
      <Embers n={40} color="#ffe08a" seed={6} speed={30} />
      <Grade tint="#ffb040" a={0.15} />
      <AbsoluteFill style={{background: `rgba(10,20,10,${0.25 * hush})`}} />
      <Vignette />
    </AbsoluteFill>
  );
};

// ---------------- Diálogo Clover / Aguja
const SceneG: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const keys: Key[] = [
    {t: 0, z: 1.0, ox: 540, oy: 1300},
    {t: CUE['G2'].t0 - 0.3, z: 1.45, ox: 330, oy: 1280},
    {t: CUE['G3'].t0 - 0.2, z: 1.08, ox: 640, oy: 1300},
    {t: CUE['G4'].t0 - 0.2, z: 1.5, ox: 720, oy: 1260},
    {t: CUE['G6'].t0 - 0.3, z: 1.1, ox: 520, oy: 1300},
    {t: CUE['G7'].t0 - 0.2, z: 1.55, ox: 730, oy: 1260},
  ];
  const c = cam(keys, t);
  const enter = sm((t - CUE['G1'].t0 + 0.4) / 2.6);
  const ax = lerp(1300, 730, enter);
  const cap = sm((t - CUE['G3'].t0) / 1.0) * (1 - sm((t - CUE['G4'].t0 + 0.2) / 0.8));
  const step = sm((t - CUE['G6'].t0) / 0.5) * 50;
  const dark = sm((t - CUE['G7'].t0) / 3) * 0.3 + sm((t - CUE['G2'].t0) / 1.0) * 0.12 * (1 - sm((t - CUE['G3'].t0) / 1));
  const bob = Math.sin(t * 5) * 3 * (1 - enter > 0.02 ? 1 : 0);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="f_clear.png" t={u} dur={40} x0={0} x1={-60} />
        <Rays x={300} a={0.16} />
        <Fog color="rgba(255,240,190,.5)" a={0.18} y={1250} />
        <Sprite src="aguja.png" x={ax} y={1560 + bob} s={0.74} flip />
        <Sprite src="archer_idle.png" x={330 + step} y={1560} s={0.78} />
        <Sprite src="capitan.png" x={1010} y={1390} s={0.28} flip style={{opacity: 0.55 * cap}} />
        <Layer src="f_clear_fg.png" t={u} dur={40} x0={0} x1={-110} />
      </div>
      <Embers n={34} color="#ffe08a" seed={31} speed={26} />
      <Grade tint="#ffb040" a={0.12} />
      <AbsoluteFill style={{background: `rgba(8,12,30,${dark})`}} />
      <Vignette />
    </AbsoluteFill>
  );
};

// ---------------- Muelle: llegada y capitán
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
const ScenePier: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const keys: Key[] = [
    {t: 0, z: 1.0, ox: 500},
    {t: CUE['P2'].t0 - 0.2, z: 1.35, ox: 820},
    {t: CUE['P3'].t0 - 0.2, z: 1.18, ox: 620},
  ].map((k) => ({...k, oy: 1400}));
  const c = cam(keys, t, 1.6);
  const walk = sm((t - u0) / 3.2);
  const titleA = sm((t - CUE['P1'].t0 + 0.2) / 0.8) * (1 - sm((t - CUE['P2'].t0 + 0.3) / 0.7));
  return (
    <AbsoluteFill>
      <Pier u={u} pan={90 * sm(u / 18)} z={c.z} ox={c.ox}>
        {[600, 660, 720, 930, 990, 1050, 1120].map((x, i) => <Villager key={i} x={x - 60} s={0.7 + (i % 3) * 0.08} seed={i} />)}
        <Sprite src="capitan.png" x={830} y={1484} s={0.8} flip />
        <Sprite src="capitan.png" x={1020} y={1484} s={0.62} flip />
        <div style={{position: 'absolute', left: 1130, top: 1484 - 360, width: 6, height: 360, background: '#0b0d10'}} />
        <div style={{position: 'absolute', left: 1068, top: 1484 - 350, width: 66, height: 120, background: 'linear-gradient(#27436f,#14233f)', clipPath: 'polygon(0 0,100% 0,100% 85%,50% 100%,0 85%)', border: '1px solid #9fc2ff'}} />
        <Sprite src="aguja.png" x={lerp(-80, 190, walk)} y={1484 + Math.sin(t * 6) * 2 * (1 - walk)} s={0.72} />
        <Sprite src="archer_idle.png" x={lerp(-10, 330, walk)} y={1484 + Math.sin(t * 6) * 3 * (1 - walk)} s={0.8} />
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

// ---------------- Las tres dianas
const SceneT: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const dur = CUE['W1'].t0 - u0;
  const pan = 210 * sm(u / dur);
  const z = 1 + 0.12 * sm(u / dur);
  const TG = [
    {k: 'T2', x: 500, sc: 0.95, lab: '20'},
    {k: 'T3', x: 810, sc: 0.72, lab: '40'},
    {k: 'T4', x: 1060, sc: 0.52, lab: '60'},
  ];
  const tc = (o: {x: number; sc: number}) => ({x: o.x, y: 1480 - 110 * o.sc});
  // dos disparos: durante T5
  const shots = [CUE['T5'].t0 + 0.25, CUE['T5'].t0 + 1.8];
  const hitDur = 0.35;
  const X0 = 490, Y0 = 1140;
  let d = 0;
  shots.forEach((st) => { const a = st - 0.9; if (t >= a && t < st) d = sm((t - a) / 0.9); });
  const idx = Math.round(d * 8);
  const sprite = d === 0 && t < shots[0] - 1.2 ? 'archer_idle.png' : d === 0 && t > shots[0] && t < shots[1] - 0.9 ? 'archer_ready.png' : `archer_${idx}.png`;
  const sprFinal = d === 0 && t < shots[0] - 1.0 ? 'archer_idle.png' : sprite;
  const arrows = shots.map((st, i) => {
    const tg = tc(TG[i]);
    const p = (t - st) / hitDur;
    if (p < 0) return null;
    const x = lerp(X0, tg.x, Math.min(p, 1)), y = lerp(Y0, tg.y, Math.min(p, 1)) - 60 * Math.sin(Math.min(p, 1) * Math.PI);
    return p < 1 ? <div key={i} style={{position: 'absolute', left: x - 100, top: y, width: 100, height: 5, background: 'linear-gradient(90deg,transparent,#fff0b0)', boxShadow: '0 0 24px 8px rgba(255,210,90,.7)', borderRadius: 3, transform: 'rotate(10deg)'}} /> : null;
  });
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '500px 1400px'}}>
        <Layer src="p_far.png" t={u} dur={dur} x0={0} x1={-pan * 0.2} />
        <Layer src="p_sea.png" t={u} dur={dur} x0={0} x1={-pan * 0.45} />
        <Layer src="p_pier.png" t={u} dur={dur} x0={0} x1={-pan * 0.8} />
        <div style={{position: 'absolute', inset: 0, transform: `translateX(${-pan * 0.8}px)`}}>
          {TG.map((o, i) => {
            const s = o.sc / 2.0;
            const al = sm((t - CUE[o.k].t0) / 0.4);
            const tp = sm((t - CUE['T1'].t0) / 0.6);
            const hit = t > shots[i] + hitDur;
            const tg = tc(o);
            return (
              <React.Fragment key={o.k}>
                <div style={{opacity: tp}}>
                  <Img src={L('target.png')} style={{position: 'absolute', left: o.x - 200 * s, top: 1480 - 110 * o.sc - 300 * s, width: 400 * s, height: 520 * s}} />
                </div>
                {hit && <div style={{position: 'absolute', left: tg.x - 70, top: tg.y - 2, width: 80, height: 5, background: '#f6ecd0', transform: 'rotate(10deg)', boxShadow: '0 0 8px rgba(255,220,120,.8)'}} />}
                <div style={{position: 'absolute', left: o.x - 100, width: 200, top: 1480 - 280 * o.sc - 60, ...Gold(52 * (0.7 + 0.5 * o.sc)), opacity: al}}>{o.lab}</div>
              </React.Fragment>
            );
          })}
          <Sprite src={sprFinal} x={300} y={1484} s={0.82} />
          {arrows}
        </div>
      </div>
      <Embers n={26} color="#ffc27a" seed={9} speed={25} />
      <Grade tint="#ff7a30" a={0.2} />
      <Vignette />
    </AbsoluteFill>
  );
};

// ---------------- El viento
const SceneD: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const total = CUE['W3'].t1 - CUE['W1'].t0;
  const f = sm(u / (total * 0.92));
  const ax = lerp(120, 940, f);
  const ay = 960 - 140 * Math.sin(f * Math.PI * 0.9) * (f > 0.25 ? 1 : f / 0.25);
  const zoom = 1 + 1.8 * sm((u - total * 0.45) / (total * 0.55));
  const lines = [];
  for (let i = 0; i < 34; i++) {
    const yy = 560 + i * 24;
    const al = 0.1 + 0.35 * sm((u - 0.6) / 2.5) * Math.max(0, 1 - Math.abs(yy - 960) / 520);
    const bendAmp = sm((u - 1.0) / 2.5);
    let d = `M -100 ${yy}`;
    for (let x = -100; x <= 1200; x += 40) {
      const bend = 130 * Math.exp(-(((x - ax) / 260) ** 2)) * ((yy - ay) / 260) * -1 * bendAmp;
      d += ` L ${x} ${yy + 10 * Math.sin(x * 0.006 - t * 0.9 + i) + bend}`;
    }
    lines.push(<path key={i} d={d} fill="none" stroke={`rgba(143,184,255,${Math.max(0.05, al)})`} strokeWidth={1.5 + (i % 3)} />);
  }
  const beat = Math.sin(t * 3.0) ** 2 * 0.05 * sm((u - total * 0.5) / (total * 0.4));
  const flash = sm((t - (CUE['W3'].t1 - 0.9)) / 0.9);
  return (
    <AbsoluteFill>
      <Img src={L('D_bg.png')} style={{position: 'absolute', left: -200, top: 0, width: 1480, height: 1920}} />
      <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: `${ax}px ${ay}px`}}>
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
          {lines}
          <defs><radialGradient id="ag"><stop offset="0" stopColor="rgba(255,205,80,.95)" /><stop offset="1" stopColor="rgba(255,205,80,0)" /></radialGradient></defs>
          <circle cx={ax} cy={ay} r={260} fill="url(#ag)" opacity={0.55 + 0.4 * sm((u - 2) / 3)} />
          <line x1={ax - 230} y1={ay + 1} x2={ax} y2={ay} stroke="#f6ecd0" strokeWidth={7} />
          <polygon points={`${ax + 6},${ay} ${ax - 26},${ay - 11} ${ax - 26},${ay + 11}`} fill="#ffe9a8" />
        </svg>
      </div>
      <Embers n={40} color="#cfe0ff" seed={12} speed={-20} alpha={0.5} />
      <AbsoluteFill style={{background: `rgba(255,217,100,${beat})`}} />
      <AbsoluteFill style={{background: `rgba(255,246,210,${flash})`}} />
      <Vignette s={0.6} />
    </AbsoluteFill>
  );
};

// ---------------- Amanecer: Citadel en el horizonte
const SceneZ: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const dark = sm((t - CUE['Z3'].t0 + 0.3) / 1.6);
  const capX = lerp(760, 1250, sm((t - CUE['Z1'].t0 - 1.2) / 3.0));
  const z = 1 + 0.16 * sm(u / 14);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '380px 1100px'}}>
        <Layer src="E_bg.png" t={u} dur={16} z0={1} z1={1.04} oy={1200} />
        <div style={{position: 'absolute', left: -200, top: 1498, width: 1500, height: 500, background: 'linear-gradient(#1a1020, #07050c 30%)', borderTop: '2px solid rgba(255,190,110,.35)'}} />
        <Sprite src="aguja.png" x={175} y={1500} s={0.58} />
        <Sprite src="archer_wait.png" x={300} y={1500} s={0.66} />
        <Sprite src="capitan.png" x={capX} y={1500} s={0.66} flip />
      </div>
      <Embers n={34} color="#ffd9a0" seed={41} speed={20} />
      <Grade tint="#ff8a40" a={0.2} />
      <AbsoluteFill style={{background: `rgba(3,2,8,${0.82 * dark})`}} />
      <Vignette s={0.7} />
    </AbsoluteFill>
  );
};

// ---------------- Título + portada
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
        <div style={{fontFamily: 'CinzelB', fontSize: 52, letterSpacing: 10, color: '#fff', textShadow: '0 3px 8px #000'}}>CAPÍTULO 1</div>
        <div style={{fontFamily: 'CinzelR', fontSize: 38, letterSpacing: 6, color: '#f2cf7a', marginTop: 10, textShadow: '0 3px 8px #000'}}>EL ARQUERO DE SELVARIUM</div>
      </div>
      <AbsoluteFill style={{opacity: endA, background: '#05030a'}}>
        <Img src={L('cover.jpg')} style={{position: 'absolute', left: 90, top: 90, width: 900, height: 1350, transform: `scale(${cz})`, boxShadow: '0 0 80px rgba(230,170,70,.45)', border: '3px solid rgba(214,170,84,.8)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 1500, textAlign: 'center'}}>
          <div style={{fontFamily: 'CinzelB', fontSize: 50, color: '#fff', letterSpacing: 4, textShadow: '0 3px 8px #000'}}>NOVELA COMPLETA EN AMAZON</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 38, color: '#f2cf7a', marginTop: 16, letterSpacing: 3}}>Enlace en la descripción · Sigue la serie</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 34, color: '#cfe0ff', marginTop: 28, letterSpacing: 3}}>Próximo capítulo: KILLIAN</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const NOCAP = new Set(['Z4', 'Z5', 'Z6', 'T2', 'T3', 'T4']);
const Captions: React.FC = () => {
  const t = useT();
  const blk = (tl.tl as any[]).filter((p) => !NOCAP.has(p.id)).find((q) => t >= q.t0 - 0.05 && t <= q.t1 + 0.35);
  if (!blk) return null;
  const a = Math.min(sm((t - blk.t0 + 0.05) / 0.3), 1 - sm((t - blk.t1 - 0.05) / 0.3));
  const top = t < CUE['F1'].t0 - 0.4 ? 1500 : 190;
  const n = blk.text.length;
  const fs = n > 110 ? 46 : n > 80 ? 50 : 56;
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: a}}>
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
  const tB = s('F1', 0.45), tB2 = s('F3', 0.5), tG = s('G1', 0.45), tP = s('P1', 0.45), tT = s('T1', 0.45), tD = s('W1', 0.45), tZ = s('Z1', 0.45), tE = s('Z4', 0.5);
  const t = useT();
  const cuts = [tB, tG, tP, tT, tD, tZ, tE];
  let dip = Math.max(1 - sm(t / 0.7), sm((t - (TOTAL - 1.0)) / 1.0));
  cuts.forEach((c) => { dip = Math.max(dip, Math.max(0, 1 - Math.abs(t - c) / 0.3)); });
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FontStyle />
      <Audio src={staticFile('mix.wav')} />
      <Show from={0} to={tB}><SceneA /></Show>
      <Show from={tB} to={tB2}><SceneB u0={tB} /></Show>
      <Show from={tB2} to={tG}><SceneB2 u0={tB2} /></Show>
      <Show from={tG} to={tP}><SceneG u0={tG} /></Show>
      <Show from={tP} to={tT}><ScenePier u0={tP} /></Show>
      <Show from={tT} to={tD}><SceneT u0={tT} /></Show>
      <Show from={tD} to={tZ}><SceneD u0={tD} /></Show>
      <Show from={tZ} to={tE}><SceneZ u0={tZ} /></Show>
      <Show from={tE} to={TOTAL + 1}><SceneE u0={tE} /></Show>
      <Captions />
      <AbsoluteFill style={{background: '#000', opacity: dip}} />
    </AbsoluteFill>
  );
};

const Root: React.FC = () => <Composition id="Ep1" component={Main} durationInFrames={Math.ceil(TOTAL * FPS)} fps={FPS} width={1080} height={1920} />;
registerRoot(Root);
