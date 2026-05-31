import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import type { HourlyData } from '../../lib/types';
import { formatHourLabel } from '../../lib/formatters';

interface HourlyBarChartProps {
  data: HourlyData[];
}

export function HourlyBarChart({ data }: HourlyBarChartProps) {
  // Fill all 24 hours
  const fullData = Array.from({ length: 24 }, (_, i) => {
    const found = data.find((d) => d.hour === i);
    return {
      hour: i,
      label: formatHourLabel(i),
      minutes: found ? Math.round(found.total_seconds / 60) : 0,
    };
  });

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full"
        style={{ color: 'var(--color-text-muted)' }}>
        No data yet
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={fullData} barCategoryGap="15%">
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10 }}
          interval={2}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${v}m`}
          width={35}
        />
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.[0]) return null;
            const d = payload[0].payload;
            return (
              <div className="glass rounded-lg px-3 py-2 shadow-lg">
                <div className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  {formatHourLabel(d.hour)} – {formatHourLabel(d.hour + 1)}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>
                  {d.minutes} minutes
                </div>
              </div>
            );
          }}
        />
        <Bar
          dataKey="minutes"
          fill="#a855f7"
          radius={[3, 3, 0, 0]}
          animationDuration={800}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
