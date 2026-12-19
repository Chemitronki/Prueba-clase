import {registerRoot, Composition, AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, staticFile, Img, Audio, random} from 'remotion';
import React from 'react';
// @ts-ignore
import tl from '../public/ep3/timeline.json';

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

// ---------------- el Averno
const SceneAv: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const z = 1 + 0.45 * sm(u / 20);
  const lab = sm((t - CUE['D1'].t0) / 0.8) * (1 - sm((t - CUE['D1'].t0 - 4) / 0.8));
  const fort = sm((t - CUE['D3'].t0) / 1.5);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '540px 1150px'}}>
        <Layer src="averno_bg.png" t={u} dur={20} />
        <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: fort}}>
          <g fill="#08030a" stroke="rgba(255,120,40,.55)" strokeWidth={2}>
            <polygon points="360,1380 380,1180 400,1380" /><polygon points="420,1380 445,1100 470,1380" />
            <polygon points="480,1380 515,1020 550,1380" /><polygon points="560,1380 585,1130 610,1380" />
            <polygon points="620,1380 640,1210 660,1380" /><polygon points="680,1380 710,1090 740,1380" />
            <rect x={340} y={1370} width={420} height={40} />
          </g>
          <ellipse cx={550} cy={1412} rx={230} ry={26} fill="rgba(255,150,50,.85)" />
        </svg>
      </div>
      <Embers n={60} color="#ff8a40" seed={81} speed={90} size={5} alpha={0.9} />
      <Grade tint="#ff5a20" a={0.22} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 560, opacity: lab}}><div style={Gold(90)}>EL AVERNO</div></div>
      <Vignette s={0.7} />
    </AbsoluteFill>
  );
};

// ---------------- sala del trono (3 fases)
const SceneThrone: React.FC<{u0: number; ph: 'F' | 'G' | 'S' | 'T'}> = ({u0, ph}) => {
  const t = useT();
  const u = t - u0;
  let keys: Key[], nx: number, fx = -300, fy = 1500, fRot = 0, lean = 0, eyes = 0.6, swirl = 0, flash = 0, fa = 1;
  if (ph === 'F') {
    keys = [
      {t: 0, z: 1.0, ox: 640, oy: 1300},
      {t: CUE['F2'].t0 - 0.2, z: 1.3, ox: 700, oy: 1300},
      {t: CUE['F3'].t0 - 0.2, z: 1.7, ox: 1000, oy: 1150},
      {t: CUE['F4'].t0 - 0.2, z: 1.5, ox: 420, oy: 1200},
      {t: CUE['F5'].t0 - 0.2, z: 2.0, ox: 1000, oy: 1050},
    ];
    nx = 1010; fx = lerp(-150, 430, sm((t - CUE['F1'].t0 + 0.3) / 3.5));
    const k = sm((t - CUE['F2'].t0 + 0.3) / 0.8); fy = 1500 + 38 * k; fRot = -10 * k;
    eyes = 0.5 + 0.7 * sm((t - CUE['F5'].t0) / 1.5);
  } else if (ph === 'G') {
    keys = [
      {t: 0, z: 1.0, ox: 640, oy: 1300},
      {t: CUE['G2'].t0 - 0.3, z: 1.35, ox: 800, oy: 1250},
      {t: CUE['G3'].t0 - 0.3, z: 1.45, ox: 740, oy: 1200},
      {t: CUE['G4'].t0 - 0.2, z: 1.5, ox: 640, oy: 1050},
      {t: CUE['G6'].t0 - 0.3, z: 1.1, ox: 640, oy: 1300},
    ];
    nx = lerp(1010, 680, sm((t - CUE['G2'].t0 + 0.2) / 3.5)); fx = 300;
    const k = 1 - sm((t - CUE['G4'].t0) / 1.5); fy = 1500 + 38 * k; fRot = -10 * k;
    lean = sm((t - CUE['G2'].t0 - 1.5) / 2) * 0.6;
    swirl = sm((t - CUE['G3'].t0 - 0.4) / 1.2) * (1 - sm((t - CUE['G4'].t0 - 0.2) / 1.0));
    eyes = 0.8;
  } else if (ph === 'S') {
    keys = [
      {t: 0, z: 1.1, ox: 640, oy: 1250},
      {t: CUE['S2'].t0 + 5, z: 1.4, ox: 620, oy: 1100},
      {t: CUE['S3'].t0 - 0.2, z: 1.55, ox: 600, oy: 1050},
      {t: CUE['S5'].t0 - 0.2, z: 1.5, ox: 600, oy: 1100},
    ];
    nx = 680; fx = lerp(300, -300, sm((t - CUE['S5'].t1 + 0.8) / 2.5)); fy = 1500; eyes = 0.8 + 0.3 * sm((t - CUE['S3'].t0) / 2);
    lean = 0.15;
    flash = (() => { const d = t - (CUE['S2'].t0 + 4.4); return d > 0 && d < 1.2 ? 0.9 * Math.exp(-d * 3.5) : 0; })();
  } else {
    keys = [
      {t: 0, z: 1.3, ox: 640, oy: 1150},
      {t: CUE['T2'].t0 - 0.2, z: 1.6, ox: 640, oy: 1050},
    ];
    nx = 680; lean = sm((t - CUE['T1'].t0) / 2.5) * 0.9; eyes = 1.0; fa = 0;
  }
  const c = cam(keys, t, 1.6);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${c.z})`, transformOrigin: `${c.ox}px ${c.oy}px`}}>
        <Layer src="throne_bg.png" t={u} dur={40} x0={0} x1={-20} />
        <Flames lean={ph === 'G' || ph === 'T' || ph === 'S' ? (ph === 'G' ? -lean : -lean) : 0} />
        {swirl > 0.01 && (
          <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: swirl}}>
            <g fill="none" stroke="#9fe0ff" strokeWidth={4} strokeLinecap="round">
              {[0, 1, 2].map((i) => <path key={i} d={`M ${540 + 80 * Math.cos(t * 2 + i * 2.1)} ${1000 - i * 40} q 90 -70 ${40 * Math.sin(t * 2 + i)} -150 q -70 -50 -110 20`} opacity={0.9 - i * 0.2} />)}
            </g>
          </svg>
        )}
        {fa > 0 && <Sprite src="fenix.png" x={fx} y={fy} s={0.85} style={{filter: undefined}}>
        </Sprite>}
        <Sprite src="nefestus.png" x={nx} y={1500} s={0.95} flip={ph === 'F' || ph === 'G' || ph === 'S' ? nx > 700 || ph === 'F' : false}>
          <Eyes a={eyes} />
        </Sprite>
      </div>
      <Embers n={40} color="#ff9a50" seed={91} speed={70} size={5} alpha={0.9} />
      <Grade tint="#ff5a20" a={0.2} />
      <AbsoluteFill style={{background: `rgba(255,250,235,${flash})`}} />
      {flash > 0.05 && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: flash}}><line x1={200} y1={500} x2={900} y2={1500} stroke="#0a0408" strokeWidth={10} /></svg>}
      <Vignette s={0.8} />
    </AbsoluteFill>
  );
};

// ---------------- túneles: el espía
const SceneSpy: React.FC<{u0: number}> = ({u0}) => {
  const t = useT();
  const u = t - u0;
  const sx = lerp(100, 1100, sm(u / (CUE['T4'].t1 - u0 + 1)));
  const z = 1 + 0.1 * sm(u / 14);
  const two = sm((t - CUE['T4'].t0) / 1.5);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '540px 1300px'}}>
        <Layer src="cave_bg.png" t={u} dur={20} x0={0} x1={-60} />
        <Sprite src="andon.png" x={sx} y={1530 + Math.sin(u * 7) * 3} s={0.62} style={{filter: 'brightness(0.8) hue-rotate(-80deg)'}} />
        <div style={{position: 'absolute', left: sx - 12, top: 1530 - 560 * 0.62 * 0.78, width: 40, height: 14, background: 'radial-gradient(ellipse, rgba(255,60,20,.9), transparent 70%)'}} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 620, opacity: two}}>
        <div style={{display: 'flex', justifyContent: 'center', gap: 70, alignItems: 'center'}}>
          <div style={{width: 210, height: 210, borderRadius: '50%', border: '6px solid #e8b24a', background: 'radial-gradient(circle,#ffe9a8,#c79b3b)', boxShadow: '0 0 60px rgba(255,210,100,.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...Gold(26)}}>CITADEL</div>
          <div style={{width: 210, height: 210, borderRadius: '50%', border: '6px solid #ff5a2a', background: 'radial-gradient(circle,#ffb060,#7a1a08)', boxShadow: '0 0 60px rgba(255,100,40,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', ...Gold(26)}}>AVERNO</div>
        </div>
      </div>
      <Embers n={34} color="#ff9a50" seed={95} speed={60} size={4} alpha={0.9} />
      <Grade tint="#ff4a20" a={0.22} />
      <Vignette s={0.85} />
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
        <div style={{fontFamily: 'CinzelB', fontSize: 52, letterSpacing: 10, color: '#fff', textShadow: '0 3px 8px #000'}}>CAPÍTULO 3</div>
        <div style={{fontFamily: 'CinzelR', fontSize: 38, letterSpacing: 6, color: '#f2cf7a', marginTop: 10, textShadow: '0 3px 8px #000'}}>NEFESTUS</div>
      </div>
      <AbsoluteFill style={{opacity: endA, background: '#05030a'}}>
        <Img src={L('cover.jpg')} style={{position: 'absolute', left: 90, top: 90, width: 900, height: 1350, transform: `scale(${cz})`, boxShadow: '0 0 80px rgba(230,170,70,.45)', border: '3px solid rgba(214,170,84,.8)'}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: 1500, textAlign: 'center'}}>
          <div style={{fontFamily: 'CinzelB', fontSize: 50, color: '#fff', letterSpacing: 4, textShadow: '0 3px 8px #000'}}>NOVELA COMPLETA EN AMAZON</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 33, color: '#f2cf7a', marginTop: 16, letterSpacing: 1}}>Enlace en la descripción y en el canal</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 33, color: '#f2cf7a', marginTop: 8, letterSpacing: 2}}>Sigue la serie</div>
          <div style={{fontFamily: 'CinzelR', fontSize: 34, color: '#cfe0ff', marginTop: 28, letterSpacing: 3}}>Próximo capítulo: CLOVER</div>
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
  const tF = s('F1', 0.45), tG = s('G1', 0.45), tS = s('S1', 0.45), tT = s('T1', 0.45), tY = s('T3', 0.4), tE = s('Z4', 0.5);
  const t = useT();
  const cuts = [tF, tG, tS, tT, tY, tE];
  let dip = Math.max(1 - sm(t / 0.7), sm((t - (TOTAL - 1.0)) / 1.0));
  cuts.forEach((c) => { dip = Math.max(dip, Math.max(0, 1 - Math.abs(t - c) / 0.3)); });
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <FontStyle />
      <Audio src={staticFile('ep3/mix.wav')} />
      <Show from={0} to={tF}><SceneAv u0={0} /></Show>
      <Show from={tF} to={tG}><SceneThrone u0={tF} ph="F" /></Show>
      <Show from={tG} to={tS}><SceneThrone u0={tG} ph="G" /></Show>
      <Show from={tS} to={tT}><SceneThrone u0={tS} ph="S" /></Show>
      <Show from={tT} to={tY}><SceneThrone u0={tT} ph="T" /></Show>
      <Show from={tY} to={tE}><SceneSpy u0={tY} /></Show>
      <Show from={tE} to={TOTAL + 1}><SceneE u0={tE} /></Show>
      <Captions />
      <AbsoluteFill style={{background: '#000', opacity: dip}} />
    </AbsoluteFill>
  );
};
const Root: React.FC = () => <Composition id="Ep3" component={Main} durationInFrames={Math.ceil(TOTAL * FPS)} fps={FPS} width={1080} height={1920} />;
registerRoot(Root);
