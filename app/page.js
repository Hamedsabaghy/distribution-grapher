'use client';
import { useEffect, useState } from 'react';
import katex from 'katex';
import { BookOpen, Calculator, ChartSpline, Download, Menu, RotateCcw, Sigma, SlidersHorizontal, Table2, X } from 'lucide-react';
import Chart from '../components/Chart';
import { ICONS } from '../components/Icons';
import { DISTS, fmt } from '../lib/distributions';
import { INFO, quantile } from '../lib/info';

const defaults = (id) => Object.fromEntries(DISTS[id].params.map((p) => [p.key, String(p.value)]));
const num = (s) => (s.trim() === '' || !Number.isFinite(+s) ? null : +s);
const cell = (v) => (v > 0 && v < 0.00001 ? '<0.00001' : v.toFixed(5));

const Card = ({ icon: Icon, title, action, children, id }) => (
  <section className="card" id={id}>
    <div className="head"><h2><Icon size={18} aria-hidden />{title}</h2>{action}</div>
    {children}
  </section>
);
const Field = ({ label, value, set }) => (
  <label>{label}<input type="number" step="any" value={value} onChange={(e) => set(e.target.value)} /></label>
);
const Tabs = ({ items, value, set }) => (
  <div className="tabs">{items.map(([k, l]) => <button key={k} aria-pressed={value === k} onClick={() => set(k)}>{l}</button>)}</div>
);
const Tex = ({ t }) => <div className="tex" dangerouslySetInnerHTML={{ __html: katex.renderToString(t, { displayMode: true }) }} />;
const Result = ({ label, value }) => (
  <div className="result"><span>{label}</span><strong>{fmt(value)}</strong><span>{(value * 100).toFixed(2)}%</span></div>
);

export default function Page() {
  const [id, setId] = useState('binomial');
  const [raw, setRaw] = useState(defaults('binomial'));
  const [x, setX] = useState('10');
  const [a, setA] = useState('8');
  const [b, setB] = useState('12');
  const [q, setQ] = useState('0.95');
  const [mode, setMode] = useState('pdf');
  const [tab, setTab] = useState('x');
  const [count, setCount] = useState(21);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : window.innerWidth > 800) setOpen(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', close);
    window.addEventListener('resize', close);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', close); window.removeEventListener('resize', close); };
  }, [open]);
  const dist = DISTS[id], info = INFO[id];
  const P = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, num(v)]));
  const error = Object.values(P).includes(null) ? 'Fill in every parameter with a number.' : dist.check(P);
  const xv = num(x), av = num(a), bv = num(b), qv = num(q);
  const range = av !== null && bv !== null && av <= bv;
  const below = (v) => dist.cdf(dist.discrete ? Math.ceil(v) - 1 : v, P);
  const fName = dist.discrete ? 'P(X = x)' : 'f(x)';
  const choose = (next) => { const i = INFO[next]; setId(next); setRaw(defaults(next)); setX(i.x); setA(i.a); setB(i.b); };

  let stats = null, main = <p className="card error" role="alert">{error}</p>;
  if (!error) {
    const [mean, variance] = dist.stats(P);
    const m = info.mode(P), skew = info.skew(P);
    stats = [['Mean', fmt(mean)], ['Median', fmt(quantile(id, 0.5, P))], ['Mode', m === null ? 'a to b' : fmt(m)],
      ['Variance', fmt(variance)], ['Std. deviation', fmt(Math.sqrt(variance))], ['Skewness', Number.isFinite(skew) ? fmt(skew) : 'none']];

    const [lo, hi] = dist.range(P);
    const first = Math.max(0, Math.ceil(lo));
    const base = dist.discrete
      ? Array.from({ length: Math.floor(hi) - first + 1 }, (_, i) => first + i)
      : Array.from({ length: count }, (_, i) => +(lo + ((hi - lo) * i) / (count - 1)).toFixed(6));
    if (xv !== null && (!dist.discrete || (Number.isInteger(xv) && xv >= 0))) base.push(xv);
    const rows = [...new Set(base)].sort((u, v) => u - v).map((k) => ({ k, f: dist.f(k, P), F: dist.cdf(k, P), up: Math.max(0, 1 - below(k)) }));
    const peak = Math.max(...rows.map((r) => r.f)) || 1;
    const csv = [`x,${fName},P(X<=x),P(X>=x)`, ...rows.map((r) => `${r.k},${r.f},${r.F},${r.up}`)].join('\n');
    const bar = (v, max) => <td className="bar" style={{ '--w': `${(v / max) * 100}%` }}>{cell(v)}</td>;

    main = (
      <>
        <Card id="graph" icon={ChartSpline} title="Graph" action={<Tabs value={mode} set={setMode} items={[['pdf', dist.discrete ? 'PMF' : 'PDF'], ['cdf', 'CDF']]} />}>
          <Chart dist={dist} params={P} mode={mode} selected={tab === 'x' ? xv : null} interval={tab === 'range' && range ? [av, bv] : null}
            onSelect={(v) => { setX(String(v)); setTab('x'); }} />
        </Card>
        <div className="duo">
          <Card id="calc" icon={Calculator} title="Calculator">
            <Tabs value={tab} set={setTab} items={[['x', 'At x'], ['range', 'Range'], ['inv', 'Find x']]} />
            {tab === 'x' && <>
              <Field label="Value of x" value={x} set={setX} />
              {xv !== null && <>
                <Result label={dist.discrete ? `P(X = ${fmt(xv)})` : `P(X ≤ ${fmt(xv)})`} value={dist.discrete ? dist.f(xv, P) : dist.cdf(xv, P)} />
                <dl>{(dist.discrete
                  ? [['P(X < x)', below(xv)], ['P(X ≤ x)', dist.cdf(xv, P)], ['P(X > x)', 1 - dist.cdf(xv, P)], ['P(X ≥ x)', 1 - below(xv)]]
                  : [['P(X > x)', 1 - dist.cdf(xv, P)], ['Density f(x)', dist.f(xv, P)], ['P(X = x)', 0]]
                ).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{fmt(Math.max(0, v))}</dd></div>)}</dl>
              </>}
            </>}
            {tab === 'range' && <>
              <div className="pair"><Field label="From a" value={a} set={setA} /><Field label="To b" value={b} set={setB} /></div>
              {range ? <Result label="P(a ≤ X ≤ b)" value={Math.max(0, dist.cdf(bv, P) - below(av))} /> : <p className="muted">Enter a and b, with a no larger than b.</p>}
            </>}
            {tab === 'inv' && <>
              <Field label="Probability P(X ≤ x)" value={q} set={setQ} />
              {qv > 0 && qv < 1 ? <>
                <div className="result"><span>{dist.discrete ? 'Smallest x' : 'x'}</span><strong>{fmt(quantile(id, qv, P))}</strong></div>
                <button onClick={() => { setX(String(+quantile(id, qv, P).toFixed(4))); setTab('x'); }}>Show on graph</button>
              </> : <p className="muted">Enter a number above 0 and below 1.</p>}
            </>}
          </Card>
          <Card id="formulas" icon={BookOpen} title="Formulas">
            <p className="muted">{info.use}</p>
            {[[dist.discrete ? 'Probability mass function' : 'Probability density function', info.pdf], ['Cumulative distribution function', info.cdf]].map(([l, t]) => (
              <figure key={l}><figcaption>{l}</figcaption><Tex t={t} /></figure>
            ))}
            <div className="pair">
              <figure><figcaption>Mean</figcaption><Tex t={info.mean} /></figure>
              <figure><figcaption>Variance</figcaption><Tex t={info.variance} /></figure>
            </div>
          </Card>
        </div>
        <Card id="table" icon={Table2} title="Value table" action={
          <div className="actions">
            {!dist.discrete && <select aria-label="Number of points" value={count} onChange={(e) => setCount(+e.target.value)}>{[11, 21, 51].map((c) => <option key={c} value={c}>{c} points</option>)}</select>}
            <a className="button" href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csv)} download={`${id}.csv`}><Download size={15} aria-hidden />CSV</a>
          </div>}>
          <div className="scroll">
            <table>
              <thead><tr><th>x</th><th>{fName}</th><th>P(X ≤ x)</th><th>P(X ≥ x)</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.k} className={r.k === xv ? 'on' : ''} onClick={() => { setX(String(r.k)); setTab('x'); }}>
                  <td><button>{fmt(r.k)}</button></td>{bar(r.f, peak)}{bar(r.F, 1)}<td>{cell(r.up)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="muted">Select a row to use that x. Bars show relative size.</p>
        </Card>
      </>
    );
  }

  const picker = (cls) => (
    <nav className={cls} aria-label="Distributions">
      {Object.entries(DISTS).map(([k, d]) => { const Icon = ICONS[k]; return <button key={k} aria-pressed={id === k} onClick={() => choose(k)}><Icon />{d.name}</button>; })}
    </nav>
  );

  return (
    <main>
      <header>
        <button className="mobile" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} /></button>
        <h1><Sigma aria-hidden />Distribution grapher</h1>
        {picker('top')}
      </header>
      <button className="mobile chips" onClick={() => setOpen(true)}>
        <span><b>{dist.name}</b> {dist.params.map((p) => `${p.key === 'l' ? 'λ' : p.key === 'm' ? 'μ' : p.key === 's' ? 'σ' : p.key} = ${raw[p.key]}`).join(', ')}</span>
        <SlidersHorizontal size={18} aria-label="Edit parameters" />
      </button>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <div className="layout">
        <aside className={open ? 'open' : ''}>
          <div className="mobile head"><b>Menu</b><button aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button></div>
          {picker('side')}
          <Card icon={SlidersHorizontal} title="Parameters" action={<button aria-label="Reset values" title="Reset values" onClick={() => choose(id)}><RotateCcw size={15} /></button>}>
            {dist.params.map((p) => {
              const [min, max] = info.sliders[p.key], set = (v) => setRaw({ ...raw, [p.key]: v });
              return (
                <div key={p.key}>
                  <Field label={p.label} value={raw[p.key]} set={set} />
                  <input type="range" aria-label={p.label} min={min} max={max} step={p.step} value={raw[p.key] || min} onChange={(e) => set(e.target.value)} />
                </div>
              );
            })}
          </Card>
          {stats && <Card icon={Sigma} title="Summary">
            <dl className="tiles">{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </Card>}
          <button className="mobile done" onClick={() => setOpen(false)}>Show graph</button>
        </aside>
        <div className="work">{main}</div>
      </div>
      <footer className="credit">
        <a href="https://github.com/Hamedsabaghy/distribution-grapher" target="_blank" rel="noopener noreferrer">
          powered by H.S
        </a>
      </footer>
      <nav className="mobile dock" aria-label="Sections">
        {[['graph', 'Graph', ChartSpline], ['calc', 'Calculator', Calculator], ['formulas', 'Formulas', BookOpen], ['table', 'Table', Table2]].map(([h, l, Icon]) => <a key={h} href={'#' + h}><Icon size={20} aria-hidden />{l}</a>)}
      </nav>
    </main>
  );
}
