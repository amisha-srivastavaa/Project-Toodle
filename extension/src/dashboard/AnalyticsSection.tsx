import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Attempt, Verdict } from '../types/attempt';
import {
  computeIndependenceTrend,
  computeTopicMastery,
  computeVerdictBreakdown,
} from '../storage/attemptsStorage';

interface AnalyticsSectionProps {
  attempts: Attempt[];
  onSelectVerdict?: (verdict: Verdict) => void;
  onSelectTopic?: (topic: string) => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number | string;
    payload?: { attempts?: number; dateLabel?: string };
  }>;
  label?: string;
  unit?: string;
  showCount?: boolean;
}

function SweTooltip({
  active,
  payload,
  label,
  unit = '',
  showCount = false,
}: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const val = payload[0]?.value;
  const count = payload[0]?.payload?.attempts;
  return (
    <div className="swe-tooltip">
      {label && <div className="swe-tooltip-label">{label}</div>}
      <div>
        {val}
        {unit}
      </div>
      {showCount && count !== undefined && (
        <div style={{ color: '#94a3b8', fontSize: 10 }}>
          {count} problem{count === 1 ? '' : 's'}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsSection({
  attempts,
  onSelectVerdict,
  onSelectTopic,
}: AnalyticsSectionProps) {
  const [masteryMode, setMasteryMode] = useState<'bar' | 'radar'>('bar');

  const topicMastery = useMemo(() => computeTopicMastery(attempts), [attempts]);
  const verdictBreakdown = useMemo(
    () => computeVerdictBreakdown(attempts),
    [attempts],
  );
  const independenceTrend = useMemo(
    () => computeIndependenceTrend(attempts),
    [attempts],
  );

  const tickInterval = useMemo(() => {
    if (independenceTrend.length <= 6) return 0;
    return Math.ceil(independenceTrend.length / 6) - 1;
  }, [independenceTrend.length]);

  if (attempts.length === 0) {
    return (
      <section className="workspace-band">
        <div className="band-header">
          <span className="band-title">TELEMETRY // EMPTY</span>
        </div>
        <div className="empty-pane">
          No attempts recorded. Load sample dataset or run analysis on LeetCode.
        </div>
      </section>
    );
  }

  return (
    <section className="workspace-band">
      <div className="band-header">
        <span className="band-title">Verdict Distribution</span>
        <span className="band-meta">
          <span>Click any segment to filter Inspector</span>
          <span className="mono" style={{ fontSize: 11 }}>{attempts.length} attempts</span>
        </span>
      </div>

      {/* Single-line Horizontal Segmented Verdict Bar */}
      <div className="verdict-bar-wrap">
        <div className="verdict-track" role="img" aria-label="Verdict distribution bar">
          {verdictBreakdown
            .filter((item) => item.count > 0)
            .map((item) => (
              <button
                key={item.verdict}
                type="button"
                className="verdict-seg"
                style={{
                  width: `${item.percentage}%`,
                  backgroundColor: item.color,
                }}
                title={`Filter inspector by ${item.verdict}: ${item.count} (${item.percentage}%)`}
                onClick={() => onSelectVerdict?.(item.verdict)}
              />
            ))}
        </div>

        <div className="verdict-stats-row">
          {verdictBreakdown.map((item) => (
            <button
              type="button"
              className="verdict-stat"
              key={item.verdict}
              onClick={() => onSelectVerdict?.(item.verdict)}
              title={`Inspect ${item.verdict} attempts`}
            >
              <span
                className="verdict-dot"
                style={{ backgroundColor: item.color }}
              />
              <strong style={{ color: '#0f172a' }}>{item.verdict}</strong>
              <span>{item.percentage}%</span>
              <span style={{ color: '#94a3b8' }}>({item.count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Split Hairline Charts */}
      <div className="charts-split">
        {/* Independence Trend (Crisp Linear Curve + Crosshair) */}
        <div className="chart-pane">
          <div className="chart-pane-header">
            <div>
              <div className="chart-pane-title">Independence Trend</div>
              <div className="chart-pane-sub">
                Average hint level over time (1 = solo, 4 = guided)
              </div>
            </div>
            <span className="chart-pane-sub mono" style={{ color: '#047857', fontSize: 11 }}>
              target &le; 1.5
            </span>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={independenceTrend}
                margin={{ top: 8, right: 24, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="skyArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="#e2e8f0"
                  strokeDasharray="2 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="dateLabel"
                  axisLine={false}
                  tickLine={false}
                  interval={tickInterval}
                  tick={{
                    fontSize: 11,
                    fill: '#64748b',
                    fontFamily: 'ui-monospace, monospace',
                  }}
                />
                <YAxis
                  domain={[1, 4]}
                  ticks={[1, 2, 3, 4]}
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fontSize: 11,
                    fill: '#64748b',
                    fontFamily: 'ui-monospace, monospace',
                  }}
                />
                <ReferenceLine y={1.5} stroke="#10b981" strokeDasharray="3 3" />
                <Tooltip
                  cursor={{
                    stroke: '#94a3b8',
                    strokeWidth: 1,
                    strokeDasharray: '2 2',
                  }}
                  content={<SweTooltip unit=" avg lvl" showCount />}
                />
                <Area
                  type="linear"
                  dataKey="avgHintLevel"
                  stroke="#0ea5e9"
                  strokeWidth={1.75}
                  fill="url(#skyArea)"
                  dot={{ r: 2.5, fill: '#0ea5e9', strokeWidth: 0 }}
                  activeDot={{
                    r: 4,
                    fill: '#0f172a',
                    stroke: '#38bdf8',
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Topic Mastery (Horizontal Bar Layout for Clean Labels) */}
        <div className="chart-pane">
          <div className="chart-pane-header">
            <div>
              <div className="chart-pane-title">Topic Mastery</div>
              <div className="chart-pane-sub">
                Composite score (0–100) · Click a bar to practice
              </div>
            </div>
            <div className="mini-toggle" role="group" aria-label="Mastery view">
              <button
                type="button"
                className={masteryMode === 'bar' ? 'active' : ''}
                onClick={() => setMasteryMode('bar')}
              >
                Bar
              </button>
              <button
                type="button"
                className={masteryMode === 'radar' ? 'active' : ''}
                onClick={() => setMasteryMode('radar')}
              >
                Radar
              </button>
            </div>
          </div>

          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              {masteryMode === 'bar' ? (
                <BarChart
                  data={topicMastery.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid
                    stroke="#e2e8f0"
                    strokeDasharray="2 3"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 10,
                      fill: '#64748b',
                      fontFamily: 'ui-monospace, monospace',
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="topic"
                    width={118}
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 11,
                      fill: '#334155',
                      fontFamily: 'Inter, system-ui, sans-serif',
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: '#f0f9ff' }}
                    content={<SweTooltip unit="/100" />}
                  />
                  <Bar
                    dataKey="masteryScore"
                    maxBarSize={14}
                    radius={[0, 2, 2, 0]}
                    style={{ cursor: onSelectTopic ? 'pointer' : 'default' }}
                    onClick={(data) => {
                      const topicName = data?.payload?.topic;
                      if (typeof topicName === 'string') {
                        onSelectTopic?.(topicName);
                      }
                    }}
                  >
                    {topicMastery.slice(0, 8).map((entry, idx) => (
                      <Cell
                        key={entry.topic}
                        fill={
                          idx === 0
                            ? '#0284c7'
                            : idx % 2 === 0
                              ? '#0ea5e9'
                              : '#38bdf8'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <RadarChart data={topicMastery.slice(0, 8)} outerRadius="70%">
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis
                    dataKey="topic"
                    tick={{
                      fontSize: 10,
                      fill: '#475569',
                      fontFamily: 'ui-monospace, monospace',
                    }}
                  />
                  <Tooltip content={<SweTooltip unit="/100" />} />
                  <Radar
                    dataKey="masteryScore"
                    stroke="#0ea5e9"
                    strokeWidth={1.75}
                    fill="#38bdf8"
                    fillOpacity={0.22}
                  />
                </RadarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}
