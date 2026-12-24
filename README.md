# Distribution Grapher

An interactive grapher and calculator for common probability distributions, built with Next.js.

This is a small, basic project made for learning and quick exploration. It focuses on the essentials and is not intended as a full statistics package.

## Features

- Binomial, Poisson, Normal, Uniform and Exponential distributions
- Interactive graph with PMF/PDF and CDF views, zoom, pan and point selection
- Probability at a value, over a range, and inverse lookup
- Formulas, summary statistics and a value table with CSV export
- Responsive layout for desktop and mobile

## Getting started

Requires Node.js 18.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

For a production build:

```bash
npm run build
npm start
```

## Project structure

```
app/          page, layout and styles
components/   graph and icons
lib/          distribution math and reference info
```

## Built with

Next.js, React, KaTeX and Lucide.

## Note

Results use standard floating-point calculations, and Normal probabilities are approximated. Verify important values with a dedicated statistics tool.
