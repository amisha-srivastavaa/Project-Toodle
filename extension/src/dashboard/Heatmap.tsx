import { useMemo, useState } from 'react';
import type { Attempt } from '../types/attempt';
import { computeHeatmapCells, type HeatmapCell } from '../storage/attemptsStorage';

interface HeatmapProps {
  attempts: Attempt[];
  weeks?: number;
}

const MONTH_NAMES = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
];

export default function Heatmap({ attempts, weeks = 26 }: HeatmapProps) {
  const [hovered, setHovered] = useState<HeatmapCell | null>(null);

  const grid = useMemo(
    () => computeHeatmapCells(attempts, weeks),
    [attempts, weeks],
  );

  const monthLabels = useMemo(() => {
    const labels: string[] = [];
    let lastMonth = -1;
    for (let idx = 0; idx < grid.length; idx += 1) {
      const firstKey = grid[idx][0]?.dateKey;
      if (!firstKey) {
        labels.push('');
        continue;
      }
      const monthIdx = Number(firstKey.slice(5, 7)) - 1;
      if (monthIdx !== lastMonth && idx < grid.length - 1) {
        lastMonth = monthIdx;
        labels.push(MONTH_NAMES[monthIdx] || '');
      } else {
        labels.push('');
      }
    }
    return labels;
  }, [grid]);

  const { activeDays, maxDayCount } = useMemo(() => {
    let active = 0;
    let peak = 0;
    for (const col of grid) {
      for (const cell of col) {
        if (cell.count > 0) active += 1;
        if (cell.count > peak) peak = cell.count;
      }
    }
    return { activeDays: active, maxDayCount: peak };
  }, [grid]);

  const totalDays = weeks * 7;

  return (
    <section className="workspace-band">
      <div className="band-header">
        <span className="band-title">
          Contribution Matrix
          <span className="mono" style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>
            {totalDays}d
          </span>
        </span>
        <span className="band-meta">
          <span className="heatmap-readout">
            {hovered ? (
              <>
                <span style={{ color: '#94a3b8' }}>{hovered.dateKey}</span>
                <span style={{ color: '#38bdf8', fontWeight: 700 }}>
                  {hovered.count} {hovered.count === 1 ? 'attempt' : 'attempts'}
                </span>
              </>
            ) : (
              <>
                <span style={{ color: '#94a3b8' }}>hover cell</span>
                <span>{attempts.length} logged</span>
              </>
            )}
          </span>
          <span className="mono" style={{ fontSize: 11 }}>{activeDays}/{totalDays} active</span>
          <span className="mono" style={{ fontSize: 11 }}>peak {maxDayCount}/d</span>
          <span className="heatmap-legend" aria-hidden="true">
            <span>0</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`heatmap-cell heat-${lvl}`}
                style={{ width: 9, height: 9, cursor: 'default' }}
              />
            ))}
            <span>4+</span>
          </span>
        </span>
      </div>

      <div className="heatmap-band-body">
        <div className="heatmap-scroll-inner">
          <div className="heatmap-months" aria-hidden="true">
            {monthLabels.map((label, idx) => (
              <span key={grid[idx]?.[0]?.dateKey ?? idx}>{label}</span>
            ))}
          </div>

          <div
            className="heatmap-grid"
            role="img"
            aria-label={`Contribution matrix: ${activeDays} active days over ${totalDays} days`}
            onMouseLeave={() => setHovered(null)}
          >
            {grid.map((col, colIdx) => (
              <div className="heatmap-col" key={col[0]?.dateKey ?? colIdx}>
                {col.map((cell) => (
                  <div
                    key={cell.dateKey}
                    className={`heatmap-cell heat-${cell.level}`}
                    onMouseEnter={() => setHovered(cell)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
