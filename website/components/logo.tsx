import type { SVGProps } from 'react';
import type { Name } from '@/lib/frameworks';

const letters = {
  e: { path: 'M1-20H40A20 20 0 1 0 34-6', width: 40 },
  m: { path: 'M0-40V0M0-24a14 16 0 0 1 28 0V0M28-24a14 16 0 0 1 28 0V0', width: 56 },
  n: { path: 'M0-40V0M0-20a18 20 0 0 1 36 0V0', width: 36 },
  o: { path: 'M20-40a20 20 0 1 0 .01 0z', width: 40 },
  r: { path: 'M0-40V0M0-18a20 22 0 0 1 20-22', width: 20 },
  s: {
    path: 'M30-33C27-38 22-40 16-40 8-40 2-36 2-30 2-16 31-25 31-10 31-4 25 0 16 0 9 0 3-3 0-8',
    width: 31,
  },
  v: { path: 'M0-40 18 0 36-40', width: 36 },
  y: { path: 'M0-40 18 0M36-40 13 11q-4 9-13 8', width: 36 },
};

// Everyone, standing where the ring of the @ would be. The first is @someone
const crowd = [
  [102, 43.8],
  [86.4, 27.3],
  [64.5, 21],
  [42.5, 26.8],
  [26.5, 42.9],
  [21, 65],
  [27.5, 86.8],
  [44.3, 102.2],
  [66.5, 106.9],
  [88, 99.6],
];

/** The same drawing as in `assets`, in whatever colour the text around it is. */
function Mark({ name }: { name: Name }) {
  return (
    <g strokeWidth={12}>
      <path d="M81 64a17 17 0 1 0-34 0 17 17 0 1 0 34 0M81 47V68a13 13 0 0 0 26 0V64" />
      {name === 'someone' && <path d="M85.5 26.8A43 43 0 1 0 88 99.7" />}
      <g fill="currentColor" stroke="none">
        {(name === 'someone' ? crowd.slice(0, 1) : crowd).map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="8" />
        ))}
      </g>
    </g>
  );
}

const pen = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 11,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function Icon({ name, ...props }: { name: Name } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  return (
    <svg viewBox="12 12 104 104" aria-hidden {...pen} {...props}>
      <Mark name={name} />
    </svg>
  );
}

export function Wordmark({ name, className }: { name: Name; className?: string }) {
  let x = 136;
  const word = [...name].map((letter, index) => {
    const { path, width } = letters[letter as keyof typeof letters];
    const left = x;
    x += width + 20;
    return <path key={index} transform={`translate(${left} 84)`} d={path} />;
  });

  return (
    <svg
      viewBox={`14 12 ${x - 28} 104`}
      role="img"
      aria-label={`@${name}`}
      className={className}
      {...pen}
    >
      <Mark name={name} />
      {word}
    </svg>
  );
}
