const icon = (d) => function Icon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
};
export const ICONS = {
  binomial: icon('M2 21h20M4 21v-3M8 21v-9M12 21V4M16 21v-9M20 21v-3'),
  poisson: icon('M2 21h20M4 21v-7M8 21V6M12 21v-10M16 21v-5M20 21v-2M8 3h.01M4 11h.01M12 8h.01M16 13h.01'),
  normal: icon('M2 20c5 0 5-15 10-15s5 15 10 15M12 9v11'),
  uniform: icon('M2 20h4V8h12v12h4'),
  exponential: icon('M3 3v18h18M7 5c1 9 5 12.500 13 13'),
};
