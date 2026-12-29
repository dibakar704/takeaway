import type { PriceSnapshot } from '../types/trip';

interface PriceSparklineProps {
  snapshots: PriceSnapshot[];
  targetPriceInr?: number;
  height?: number;
}

export function PriceSparkline({
  snapshots,
  targetPriceInr,
  height = 48,
}: PriceSparklineProps) {
  if (snapshots.length === 0) return null;

  const width = 220;
  const padX = 6;
  const padY = 6;
  const values = snapshots.map((s) => s.totalInr);
  const allVals =
    targetPriceInr && targetPriceInr > 0 ? [...values, targetPriceInr] : values;
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const range = Math.max(100, maxVal - minVal);

  const toX = (i: number) =>
    snapshots.length === 1
      ? width / 2
      : padX + (i / (snapshots.length - 1)) * (width - padX * 2);
  const toY = (v: number) =>
    padY + (1 - (v - minVal) / range) * (height - padY * 2);

  const linePoints = snapshots
    .map((s, i) => `${toX(i).toFixed(1)},${toY(s.totalInr).toFixed(1)}`)
    .join(' ');
  const first = snapshots[0].totalInr;
  const last = snapshots[snapshots.length - 1].totalInr;
  const strokeColor =
    last < first ? '#059669' : last > first ? '#d97706' : '#1d4ed8';

  const targetY =
    targetPriceInr && targetPriceInr > 0 ? toY(targetPriceInr) : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full overflow-visible"
      style={{ height }}
      role="img"
      aria-label={`Price trend across ${snapshots.length} check${snapshots.length === 1 ? '' : 's'}`}
    >
      {targetY !== null && (
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#94a3b8"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
      )}
      {snapshots.length > 1 && (
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={linePoints}
        />
      )}
      {snapshots.map((s, i) => (
        <circle
          key={`${s.ts}-${i}`}
          cx={toX(i)}
          cy={toY(s.totalInr)}
          r={i === snapshots.length - 1 ? 3.5 : 2}
          fill={i === snapshots.length - 1 ? strokeColor : '#ffffff'}
          stroke={strokeColor}
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}
