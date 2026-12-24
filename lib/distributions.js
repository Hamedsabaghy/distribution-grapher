const LF = [0];
const logFact = (n) => { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n]; };
const erf = (x) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
};
const sumTo = (f, x, p) => { let s = 0; for (let k = 0; k <= x; k++) s += f(k, p); return Math.min(s, 1); };
const param = (key, label, value, step) => ({ key, label, value, step });

export const DISTS = {
  binomial: {
    name: 'Binomial', discrete: true,
    params: [param('n', 'Trials (n)', 20, 1), param('p', 'Success probability (p)', 0.5, 0.05)],
    check: ({ n, p }) => (!Number.isInteger(n) || n < 1 || n > 1000) ? 'n must be a whole number from 1 to 1000.' : (p < 0 || p > 1) && 'p must be between 0 and 1.',
    f(k, { n, p }) {
      if (!Number.isInteger(k) || k < 0 || k > n) return 0;
      if (p === 0 || p === 1) return k === n * p ? 1 : 0;
      return Math.exp(logFact(n) - logFact(k) - logFact(n - k) + k * Math.log(p) + (n - k) * Math.log1p(-p));
    },
    cdf(x, q) { return x >= q.n ? 1 : sumTo(this.f, x, q); },
    range: ({ n }) => [-1, n + 1],
    stats: ({ n, p }) => [n * p, n * p * (1 - p)],
  },
  poisson: {
    name: 'Poisson', discrete: true,
    params: [param('l', 'Average rate (λ)', 4, 0.5)],
    check: ({ l }) => (l <= 0 || l > 500) && 'λ must be above 0 and at most 500.',
    f: (k, { l }) => (!Number.isInteger(k) || k < 0) ? 0 : Math.exp(k * Math.log(l) - l - logFact(k)),
    cdf(x, q) { return x > q.l + 40 * Math.sqrt(q.l) + 40 ? 1 : sumTo(this.f, x, q); },
    range: ({ l }) => [-1, Math.ceil(l + 4 * Math.sqrt(l) + 2)],
    stats: ({ l }) => [l, l],
  },
  normal: {
    name: 'Normal',
    params: [param('m', 'Mean (μ)', 0, 0.5), param('s', 'Standard deviation (σ)', 1, 0.1)],
    check: ({ s }) => s <= 0 && 'σ must be above 0.',
    f: (x, { m, s }) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI)),
    cdf: (x, { m, s }) => 0.5 * (1 + erf((x - m) / (s * Math.SQRT2))),
    range: ({ m, s }) => [m - 4 * s, m + 4 * s],
    stats: ({ m, s }) => [m, s * s],
  },
  uniform: {
    name: 'Uniform',
    params: [param('a', 'Minimum (a)', 0, 1), param('b', 'Maximum (b)', 10, 1)],
    check: ({ a, b }) => a >= b && 'a must be smaller than b.',
    f: (x, { a, b }) => (x >= a && x <= b ? 1 / (b - a) : 0),
    cdf: (x, { a, b }) => Math.min(1, Math.max(0, (x - a) / (b - a))),
    range: ({ a, b }) => [a - (b - a) * 0.25, b + (b - a) * 0.25],
    stats: ({ a, b }) => [(a + b) / 2, (b - a) ** 2 / 12],
  },
  exponential: {
    name: 'Exponential',
    params: [param('l', 'Rate (λ)', 1, 0.1)],
    check: ({ l }) => l <= 0 && 'λ must be above 0.',
    f: (x, { l }) => (x < 0 ? 0 : l * Math.exp(-l * x)),
    cdf: (x, { l }) => (x < 0 ? 0 : 1 - Math.exp(-l * x)),
    range: ({ l }) => [-0.5 / l, 6 / l],
    stats: ({ l }) => [1 / l, 1 / l ** 2],
  },
};

export const fmt = (v) => Math.abs(v) < 1e-10 ? '0' : Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6 ? v.toExponential(3) : String(+v.toFixed(5));
