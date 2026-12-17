// Front and back muscle map. Tap a muscle to select it.

import * as stylex from '@stylexjs/stylex';
import {cap} from '../lib/dates';
import {SHAPES} from '../lib/shapes';
import type {MuscleStat, MuscleState} from '../lib/logic';

export const STATE_COLOR: Record<MuscleState, string> = {
  Fresh: 'var(--color-track)',
  Ready: 'var(--color-text-accent)',
  Recovering: 'var(--color-warning)',
  Fatigued: 'var(--color-error)',
};

export const volColor = (v: number) =>
  v <= 0
    ? 'var(--color-track)'
    : v < 10
      ? 'var(--color-warning)'
      : v <= 20
        ? 'var(--color-text-accent)'
        : 'var(--color-data-blue-3)';

const s = stylex.create({
  map: {display: 'block', width: '100%', maxWidth: 520, marginInline: 'auto'},
  part: {
    cursor: 'pointer',
    transition: 'fill 0.3s',
    stroke: 'var(--color-background-card)',
    strokeWidth: 1.5,
    outline: 'none',
  },
  sel: {stroke: 'var(--color-text-primary)', strokeWidth: 2.5},
  base: {fill: 'var(--color-track)', stroke: 'var(--color-background-card)', strokeWidth: 1.5},
});

export function MuscleMap({
  stats,
  mode,
  selected,
  onSelect,
}: {
  stats: Record<string, MuscleStat>;
  mode: 'rec' | 'vol';
  selected: string;
  onSelect: (m: string) => void;
}) {
  const col = (m: string) => (mode === 'rec' ? STATE_COLOR[stats[m].state] : volColor(stats[m].vol));
  const part = (m: string, d: string, k: string, transform?: string) => (
    <path
      key={k}
      d={d}
      transform={transform}
      fill={col(m)}
      {...stylex.props(s.part, m === selected && s.sel)}
      role="button"
      tabIndex={-1}
      aria-label={cap(m)}
      onClick={() => onSelect(m)}>
      <title>{cap(m)}</title>
    </path>
  );
  const side = (shapes: Record<string, string>, p: string) =>
    Object.entries(shapes).flatMap(([m, d]) => [
      part(m, d, `${p}-${m}-l`),
      part(m, d, `${p}-${m}-r`, 'translate(200 0) scale(-1 1)'),
    ]);
  const base = (
    <>
      <circle {...stylex.props(s.base)} cx="100" cy="34" r="19" />
      <rect {...stylex.props(s.base)} x="91" y="52" width="18" height="16" rx="4" />
      <path {...stylex.props(s.base)} d="M86 192L114 192L112 204L100 212L88 204Z" />
      <ellipse {...stylex.props(s.base)} cx="44" cy="198" rx="7" ry="10" />
      <ellipse {...stylex.props(s.base)} cx="156" cy="198" rx="7" ry="10" />
      <ellipse {...stylex.props(s.base)} cx="84" cy="298" rx="8" ry="6" />
      <ellipse {...stylex.props(s.base)} cx="116" cy="298" rx="8" ry="6" />
      <ellipse {...stylex.props(s.base)} cx="80" cy="384" rx="9" ry="7" />
      <ellipse {...stylex.props(s.base)} cx="120" cy="384" rx="9" ry="7" />
    </>
  );
  const abs = [112, 130, 148].flatMap(y => [
    part('abs', `M87 ${y}h12v15h-12z`, `abs-${y}-l`),
    part('abs', `M101 ${y}h12v15h-12z`, `abs-${y}-r`),
  ]);
  return (
    <svg viewBox="0 0 420 410" {...stylex.props(s.map)} role="img" aria-label="Muscle map, front and back. Choose a muscle from the list below the map, or tap it.">
      <g>
        {base}
        {part('traps', 'M86 60L74 70L88 70Z', 'ft-l')}
        {part('traps', 'M114 60L126 70L112 70Z', 'ft-r')}
        {side(SHAPES.front, 'f')}
        {abs}
        {part('abs', 'M87 166L113 166L109 190L91 190Z', 'abs-low')}
        <text x="100" y="405" textAnchor="middle" fill="var(--color-text-secondary)" fontSize="13">
          Front
        </text>
      </g>
      <g transform="translate(220 0)">
        {base}
        {side(SHAPES.back, 'b')}
        {part('traps', 'M100 56L82 66L74 74L90 78L100 96L110 78L126 74L118 66Z', 'bt')}
        <text x="100" y="405" textAnchor="middle" fill="var(--color-text-secondary)" fontSize="13">
          Back
        </text>
      </g>
    </svg>
  );
}
