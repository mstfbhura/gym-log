// Custom visuals with no Astryx equivalent: progress rings, the line chart,
// the 14-day calorie bars and the water glass. All colors are theme tokens.

import * as stylex from '@stylexjs/stylex';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/Stack';

const C = 2 * Math.PI * 52;

const s = stylex.create({
  ring: {position: 'relative', flexShrink: 0, display: 'grid', placeItems: 'center'},
  ringSvg: {position: 'absolute', inset: 0, width: '100%', height: '100%', transform: 'rotate(-90deg)'},
  ringArc: {transition: 'stroke-dasharray 0.8s cubic-bezier(.2,.8,.2,1)'},
  ringMid: {position: 'relative', textAlign: 'center'},
  chart: {display: 'block', width: '100%', height: 210, touchAction: 'pan-y'},
  tip: {
    position: 'absolute',
    pointerEvents: 'none',
    transform: 'translate(-50%, calc(-100% - var(--spacing-2)))',
    backgroundColor: 'var(--color-background-popover)',
    color: 'var(--color-text-primary)',
    borderRadius: 'var(--radius-element)',
    boxShadow: 'var(--shadow-med)',
    paddingBlock: 'var(--spacing-1)',
    paddingInline: 'var(--spacing-2)',
    whiteSpace: 'nowrap',
  },
  rel: {position: 'relative'},
  bar: {display: 'block', width: '100%', height: 14, overflow: 'visible'},
  glass: {display: 'block', flexShrink: 0},
});

export function Ring({
  value,
  color = 'var(--color-text-accent)',
  size = 84,
  stroke = 12,
  label,
  children,
}: {
  /** 0 to 1. */
  value: number;
  color?: string;
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(Math.max(0, Math.min(1, value || 0))));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <VStack {...stylex.props(s.ring)} style={{width: size, height: size}} role="img" aria-label={label}>
      <svg viewBox="0 0 120 120" {...stylex.props(s.ringSvg)} aria-hidden="true">
        <circle cx="60" cy="60" r="52" stroke="var(--color-track)" strokeWidth={stroke} fill="none" />
        <circle
          {...stylex.props(s.ringArc)}
          cx="60"
          cy="60"
          r="52"
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeOpacity={shown > 0 ? 1 : 0}
          strokeDasharray={`${(shown * C).toFixed(1)} ${C}`}
        />
      </svg>
      <VStack {...stylex.props(s.ringMid)}>{children}</VStack>
    </VStack>
  );
}

export type Point = {t: number; v: number; label?: string};

/** A one-series line chart with a hover tooltip. */
export function LineChart({
  points,
  goal,
  unit,
  empty,
  label,
}: {
  points: Point[];
  goal?: number;
  unit: string;
  empty: string;
  label: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [W, setW] = useState(320);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth || 320));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 210;
  const pad = {l: 42, r: 14, t: 16, b: 26};
  if (points.length < 2)
    return (
      <svg ref={ref} {...stylex.props(s.chart)} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <text x={W / 2} y={H / 2} textAnchor="middle" fill="var(--color-text-secondary)" fontSize="14">
          {empty}
        </text>
      </svg>
    );
  let lo = Math.min(...points.map(p => p.v));
  let hi = Math.max(...points.map(p => p.v));
  if (goal) {
    lo = Math.min(lo, goal);
    hi = Math.max(hi, goal);
  }
  const span = Math.max(2, hi - lo);
  lo = Math.floor(lo - span * 0.15);
  hi = Math.ceil(hi + span * 0.15);
  const x0 = points[0].t;
  const x1 = points[points.length - 1].t;
  const X = (t: number) => pad.l + ((t - x0) / (x1 - x0 || 1)) * (W - pad.l - pad.r);
  const Y = (v: number) => pad.t + ((hi - v) / (hi - lo)) * (H - pad.t - pad.b);
  const step = Math.max(1, Math.ceil((hi - lo) / 4));
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  const line = points.map(p => `${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const f = (t: number) => new Date(t).toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
  const hp = hover != null ? points[hover] : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    points.forEach((p, i) => {
      if (Math.abs(X(p.t) - mx) < Math.abs(X(points[best].t) - mx)) best = i;
    });
    setHover(best);
  };

  return (
    <VStack {...stylex.props(s.rel)}>
      <svg
        ref={ref}
        {...stylex.props(s.chart)}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${label}: ${points.map(p => `${f(p.t)} ${p.v} ${unit}`).join(', ')}`}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}>
        {ticks.map(v => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={Y(v)} y2={Y(v)} stroke="var(--color-border)" />
            <text x={pad.l - 6} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-text-secondary)">
              {v}
            </text>
          </g>
        ))}
        {goal ? (
          <g>
            <line
              x1={pad.l}
              x2={W - pad.r}
              y1={Y(goal)}
              y2={Y(goal)}
              stroke="var(--color-text-secondary)"
              strokeDasharray="5 4"
            />
            <text x={W - pad.r} y={Y(goal) - 6} textAnchor="end" fontSize="12" fill="var(--color-text-secondary)">
              Goal {goal}
            </text>
          </g>
        ) : null}
        <polygon
          points={`${pad.l},${H - pad.b} ${line} ${X(x1)},${H - pad.b}`}
          fill="var(--color-text-accent)"
          opacity={0.1}
        />
        <polyline points={line} fill="none" stroke="var(--color-text-accent)" strokeWidth={2} strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={X(p.t)}
            cy={Y(p.v)}
            r={hover === i ? 6 : 4}
            fill="var(--color-text-accent)"
            stroke="var(--color-background-card)"
            strokeWidth={2}
          />
        ))}
        {hp ? (
          <line
            x1={X(hp.t)}
            x2={X(hp.t)}
            y1={pad.t}
            y2={H - pad.b}
            stroke="var(--color-text-secondary)"
            strokeDasharray="2 3"
          />
        ) : null}
        <text x={pad.l} y={H - 6} fontSize="12" fill="var(--color-text-secondary)">
          {f(x0)}
        </text>
        <text x={W - pad.r} y={H - 6} textAnchor="end" fontSize="12" fill="var(--color-text-secondary)">
          {f(x1)}
        </text>
      </svg>
      {hp ? (
        <VStack {...stylex.props(s.tip)} style={{left: `${(X(hp.t) / W) * 100}%`, top: Y(hp.v)}}>
          <Text type="label">
            {hp.v} {unit}
          </Text>
          <Text type="supporting" color="secondary">
            {hp.label || f(hp.t)}
          </Text>
        </VStack>
      ) : null}
    </VStack>
  );
}

/** A horizontal bar with a target tick. */
export function TargetBar({value, max, target, isOver, label}: {value: number; max: number; target: number; isOver: boolean; label: string}) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  const tx = Math.min(100, (target / max) * 100);
  return (
    <svg {...stylex.props(s.bar)} viewBox="0 0 100 14" preserveAspectRatio="none" role="img" aria-label={label}>
      <rect x="0" y="0" width="100" height="14" rx="4" fill="var(--color-track)" />
      {w > 0 ? (
        <rect x="0" y="0" width={w} height="14" rx="4" fill={isOver ? 'var(--color-warning)' : 'var(--color-text-accent)'} />
      ) : null}
      <rect x={tx - 0.4} y="-3" width="0.8" height="20" fill="var(--color-text-primary)" />
    </svg>
  );
}

/** A glass that fills with water. */
export function WaterGlass({fill, scale = 1}: {fill: number; scale?: number}) {
  const h = Math.max(0, Math.min(1, fill)) * 74;
  return (
    <svg {...stylex.props(s.glass)} width={64 * scale} height={84 * scale} viewBox="0 0 64 84" aria-hidden="true">
      <defs>
        <clipPath id="glass">
          <path d="M3 2 H61 V70 Q61 82 49 82 H15 Q3 82 3 70 Z" />
        </clipPath>
      </defs>
      <rect x="0" y={82 - h} width="64" height={h} fill="var(--color-data-blue-3)" clipPath="url(#glass)" />
      <path
        d="M3 2 H61 V70 Q61 82 49 82 H15 Q3 82 3 70 Z"
        fill="none"
        stroke="var(--color-data-blue-3)"
        strokeWidth="3"
      />
    </svg>
  );
}
