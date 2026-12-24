import { DISTS } from './distributions';

const S = String.raw;
export const INFO = {
  binomial: { x: '10', a: '8', b: '12', sliders: { n: [1, 100], p: [0, 1] },
    use: 'Number of successes in n independent trials, each succeeding with probability p.',
    pdf: S`P(X=k)=\binom{n}{k}p^{k}(1-p)^{n-k},\quad k=0,1,\dots,n`,
    cdf: S`F(x)=\sum_{k=0}^{\lfloor x\rfloor}\binom{n}{k}p^{k}(1-p)^{n-k}`,
    mean: S`\mu=np`, variance: S`\sigma^{2}=np(1-p)`,
    mode: ({ n, p }) => Math.min(n, Math.floor((n + 1) * p)), skew: ({ n, p }) => (1 - 2 * p) / Math.sqrt(n * p * (1 - p)) },
  poisson: { x: '4', a: '2', b: '6', sliders: { l: [0.5, 30] },
    use: 'Number of independent events in a fixed interval, at average rate λ.',
    pdf: S`P(X=k)=\frac{\lambda^{k}e^{-\lambda}}{k!},\quad k=0,1,2,\dots`,
    cdf: S`F(x)=e^{-\lambda}\sum_{k=0}^{\lfloor x\rfloor}\frac{\lambda^{k}}{k!}`,
    mean: S`\mu=\lambda`, variance: S`\sigma^{2}=\lambda`,
    mode: ({ l }) => Math.floor(l), skew: ({ l }) => 1 / Math.sqrt(l) },
  normal: { x: '0', a: '-1', b: '1', sliders: { m: [-10, 10], s: [0.1, 5] },
    use: 'Symmetric bell curve for quantities shaped by many small effects.',
    pdf: S`f(x)=\frac{1}{\sigma\sqrt{2\pi}}\,e^{-\frac{(x-\mu)^{2}}{2\sigma^{2}}}`,
    cdf: S`F(x)=\Phi\!\left(\frac{x-\mu}{\sigma}\right)`,
    mean: S`E[X]=\mu`, variance: S`\operatorname{Var}(X)=\sigma^{2}`,
    mode: ({ m }) => m, skew: () => 0 },
  uniform: { x: '5', a: '2', b: '8', sliders: { a: [-20, 20], b: [-20, 20] },
    use: 'Every value between a and b is equally likely.',
    pdf: S`f(x)=\begin{cases}\dfrac{1}{b-a}, & a\le x\le b\\ 0, & \text{otherwise}\end{cases}`,
    cdf: S`F(x)=\begin{cases}0, & x<a\\ \dfrac{x-a}{b-a}, & a\le x\le b\\ 1, & x>b\end{cases}`,
    mean: S`\mu=\frac{a+b}{2}`, variance: S`\sigma^{2}=\frac{(b-a)^{2}}{12}`,
    mode: () => null, skew: () => 0 },
  exponential: { x: '1', a: '0.5', b: '2', sliders: { l: [0.1, 5] },
    use: 'Waiting time until the next event, when events happen at rate λ.',
    pdf: S`f(x)=\lambda e^{-\lambda x},\quad x\ge 0`,
    cdf: S`F(x)=1-e^{-\lambda x},\quad x\ge 0`,
    mean: S`\mu=\frac{1}{\lambda}`, variance: S`\sigma^{2}=\frac{1}{\lambda^{2}}`,
    mode: () => 0, skew: () => 2 },
};

// Smallest x with P(X ≤ x) ≥ q.
export function quantile(id, q, p) {
  const d = DISTS[id];
  if (d.discrete) {
    let s = 0, k = 0;
    const max = id === 'binomial' ? p.n : p.l + 40 * Math.sqrt(p.l) + 40;
    for (; k < max; k++) { s += d.f(k, p); if (s >= q - 1e-12) break; }
    return k;
  }
  if (id === 'uniform') return p.a + q * (p.b - p.a);
  if (id === 'exponential') return -Math.log(1 - q) / p.l;
  let lo = p.m - 10 * p.s, hi = p.m + 10 * p.s;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (d.cdf(mid, p) < q) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
