import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { CategoryBreakdown } from '../../lib/types';
import { getCategoryColor, getCategoryLabel } from '../../lib/constants';
import { formatDuration } from '../../lib/formatters';

const t = (s: string) => s;


interface CategoryPieChartProps {
  data: CategoryBreakdown[];
}

export function CategoryPieChart({ data }: CategoryPieChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full"
        style={{ color: 'var(--color-text-muted)' }}>
        {t('No data yet')}
      </div>
    );
  }

  // Map and sort data to have clean breakdown
  const chartData = data
    .map((d) => ({
      name: getCategoryLabel(d.category),
      value: d.total_seconds,
      category: d.category,
      percentage: d.percentage,
    }))
    .sort((a, b) => b.value - a.value);

  // Custom label renderer outside the slices
  const renderCustomLabel = ({
    cx,
    cy,
    midAngle,
    outerRadius,
    percent,
    name,
  }: any) => {
    const RADIAN = Math.PI / 180;
    // Push label further out
    const radius = outerRadius + 22;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text
        x={x}
        y={y}
        fill="var(--color-text-secondary)"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="text-[0.68rem] font-bold tracking-tight"
        style={{ fill: 'var(--color-text-secondary)' }}
      >
        {`${name}\n${Math.round(percent * 100)}%`}
      </text>
    );
  };

  return (
    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
      <PieChart margin={{ top: 20, bottom: 20, left: 35, right: 35 }}>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius="50%"
          outerRadius="72%"
          paddingAngle={3}
          dataKey="value"
          stroke="none"
          label={renderCustomLabel}
          labelLine={{
            stroke: 'var(--color-border)',
            strokeWidth: 1,
            strokeDasharray: '2 2',
          }}
          animationBegin={0}
          animationDuration={800}
        >
          {chartData.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={getCategoryColor(entry.category)}
              style={{ filter: 'brightness(1.1)' }}
            />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.[0]) return null;
            const data = payload[0].payload;
            return (
              <div className="glass rounded-lg px-3 py-2 shadow-lg border border-border bg-bg-elevated/90">
                <div className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  {data.name}
                </div>
                <div className="text-[0.7rem] mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                  {formatDuration(data.value)} · {data.percentage.toFixed(1)}%
                </div>
              </div>
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

