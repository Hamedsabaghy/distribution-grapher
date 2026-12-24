'use client';
import { useEffect, useRef, useState } from 'react';
import { fmt } from '../lib/distributions';

const L = 52, R = 14, T = 14, B = 30;
const ticks = (lo, hi, n) => {
  const raw = (hi - lo) / n, pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find((m) => m * pow >= raw) * pow;
  const out = [];
  for (let i = Math.ceil(lo / step); i * step <= hi; i++) out.push(+(i * step).toPrecision(12));
  return out;
};

export default function Chart({ dist, params, mode, selected, interval, onSelect }) {
  const ref = useRef(null), drag = useRef(null);
  const [W, setW] = useState(700);
  const [view, setView] = useState(null);
  const [hover, setHover] = useState(null);
  const H = W < 500 ? 300 : 420;
  const fingers = useRef(new Map()), pinch = useRef(null);
  const [x0, x1] = view || dist.range(params);
  const pw = W - L - R, ph = H - T - B;
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * pw;
  const inv = (px) => x0 + ((px - L) / pw) * (x1 - x0);

  const cum = mode === 'cdf';
  const g = (x) => (cum ? dist.cdf(x, params) : dist.f(x, params));
  const points = [];
  if (dist.discrete) {
    const from = Math.max(0, Math.ceil(x0)), step = Math.max(1, Math.ceil((x1 - x0) / 2000));
    let s = cum ? dist.cdf(from - 1, params) : 0;
    for (let k = from; k <= x1; k += step) {
      if (cum && step === 1) s = Math.min(1, s + dist.f(k, params));
      points.push([k, cum ? (step === 1 ? s : g(k)) : dist.f(k, params)]);
    }
  } else {
    for (let i = 0; i <= pw; i++) { const x = inv(L + i); points.push([x, g(x)]); }
  }
  const top = cum ? 1.08 : Math.max(1e-9, ...points.map((p) => p[1])) * 1.12;
  const sy = (y) => T + ph - (y / top) * ph;

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  const key = dist.name + JSON.stringify(params);
  useEffect(() => setView(null), [key]);

  // Wheel zoom needs a non-passive listener so the page doesn't scroll.
  useEffect(() => {
    const el = ref.current;
    const wheel = (e) => {
      e.preventDefault();
      const c = inv(e.clientX - el.getBoundingClientRect().left);
      const k = Math.exp(e.deltaY * 0.0015);
      const next = [c + (x0 - c) * k, c + (x1 - c) * k];
      const span = next[1] - next[0];
      if (span > 1e-3 && span < 1e5) setView(next);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  });

  const at = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = e.clientX - r.left;
    let x = inv(px);
    x = dist.discrete ? Math.max(0, Math.round(x)) : +x.toFixed(Math.max(0, 3 - Math.floor(Math.log10(x1 - x0))));
    return { x, y: g(x), px, py: e.clientY - r.top };
  };
  const spread = () => { const [p, q] = [...fingers.current.values()]; return { d: Math.hypot(p.x - q.x, p.y - q.y) || 1, mid: (p.x + q.x) / 2 }; };
  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.current.size === 2) {
      const { d, mid } = spread();
      pinch.current = { d, c: inv(mid - ref.current.getBoundingClientRect().left), x0, x1 };
      drag.current = null;
      setHover(null);
    } else { drag.current = { start: e.clientX, x0, x1 }; setHover(at(e)); }
  };
  const lift = (e) => { fingers.current.delete(e.pointerId); if (fingers.current.size < 2) pinch.current = null; };
  const move = (e) => {
    if (fingers.current.has(e.pointerId)) fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const z = pinch.current;
    if (z && fingers.current.size === 2) {
      const k = z.d / spread().d, next = [z.c + (z.x0 - z.c) * k, z.c + (z.x1 - z.c) * k];
      if (next[1] - next[0] > 1e-3 && next[1] - next[0] < 1e5) setView(next);
      return;
    }
    const d = drag.current;
    if (d) {
      const dx = e.clientX - d.start;
      if (Math.abs(dx) > (e.pointerType === 'touch' ? 8 : 4)) d.moved = true;
      if (d.moved) { const s = (dx / pw) * (d.x1 - d.x0); setView([d.x0 - s, d.x1 - s]); }
    }
    setHover(at(e));
  };
  const up = (e) => { lift(e); if (drag.current && !drag.current.moved) onSelect(at(e).x); drag.current = null; };

  const inside = (x) => !cum && interval && x >= interval[0] && x <= interval[1];
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x)},${sy(y)}`).join('');
  const area = points.filter(([x]) => inside(x));
  const marker = (x, cls) => (
    <g className={cls}>
      <line x1={sx(x)} x2={sx(x)} y1={T} y2={T + ph} />
      <circle cx={sx(x)} cy={sy(g(x))} r="5" />
    </g>
  );

  return (
    <div className="chart">
      <svg ref={ref} width="100%" height={H} role="img" aria-label={`${dist.name} distribution graph`}
        onPointerDown={down}
        onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => { lift(e); drag.current = null; setHover(null); }} onPointerLeave={() => setHover(null)}>
        <clipPath id="plot"><rect x={L} y={T} width={pw} height={ph} /></clipPath>
        {ticks(x0, x1, Math.max(3, pw / 80)).map((t) => (
          <g key={'x' + t}><line className="grid" x1={sx(t)} x2={sx(t)} y1={T} y2={T + ph} /><text x={sx(t)} y={H - 10} textAnchor="middle">{fmt(t)}</text></g>
        ))}
        {ticks(0, top, 5).map((t) => (
          <g key={'y' + t}><line className="grid" x1={L} x2={L + pw} y1={sy(t)} y2={sy(t)} /><text x={L - 8} y={sy(t) + 4} textAnchor="end">{fmt(t)}</text></g>
        ))}
        <line className="axis" x1={L} x2={L + pw} y1={sy(0)} y2={sy(0)} />
        <g clipPath="url(#plot)">
          {dist.discrete ? points.map(([k, y]) => (
            <g key={k} className={inside(k) ? 'stem on' : 'stem'}>
              <line x1={sx(k)} x2={sx(k)} y1={sy(0)} y2={sy(y)} /><circle cx={sx(k)} cy={sy(y)} r="3.5" />
            </g>
          )) : (
            <>
              {area.length > 1 && <path className="area" d={`M${sx(area[0][0])},${sy(0)}` + area.map(([x, y]) => `L${sx(x)},${sy(y)}`).join('') + `L${sx(area.at(-1)[0])},${sy(0)}Z`} />}
              <path className="curve" d={line} />
            </>
          )}
          {selected !== null && marker(selected, 'picked')}
          {hover && marker(hover.x, 'cursor')}
        </g>
      </svg>
      {hover && (
        <div className="tip" style={{ left: hover.px + (hover.px > W - 170 ? -160 : 14), top: Math.max(0, hover.py - 52) }}>
          x = {fmt(hover.x)}<br />{cum ? 'P(X ≤ x)' : dist.discrete ? 'P(X = x)' : 'f(x)'} = {fmt(hover.y)}
        </div>
      )}
      <div className="hint">
        <span>Tap or click to pick x, drag to pan, pinch or scroll to zoom.</span>
        <button onClick={() => setView(null)}>Reset view</button>
      </div>
    </div>
  );
}
