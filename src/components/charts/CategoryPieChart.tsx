import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { CategoryBreakdown } from '../../lib/types';
import { CATEGORY_HEX, CATEGORY_CONFIG } from '../../lib/constants';
import { formatDuration } from '../../lib/formatters';
import type { Category } from '../../lib/types';

interface CategoryPieChartProps {
  data: CategoryBreakdown[];
}

export function CategoryPieChart({ data }: CategoryPieChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full"
        style={{ color: 'var(--color-text-muted)' }}>
        No data yet
      </div>
    );
  }

  const chartData = data.map((d) => ({
    name: CATEGORY_CONFIG[d.category as Category]?.label || d.category,
    value: d.total_seconds,
    category: d.category,
    percentage: d.percentage,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius="55%"
          outerRadius="80%"
          paddingAngle={3}
          dataKey="value"
          stroke="none"
          animationBegin={0}
          animationDuration={800}
        >
          {chartData.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={CATEGORY_HEX[entry.category as Category] || '#4b5563'}
              style={{ filter: 'brightness(1.1)' }}
            />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.[0]) return null;
            const data = payload[0].payload;
            return (
              <div className="glass rounded-lg px-3 py-2 shadow-lg">
                <div className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  {data.name}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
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
