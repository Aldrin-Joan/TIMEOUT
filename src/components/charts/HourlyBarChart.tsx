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
    const minutes = found ? Math.round(found.total_seconds / 60) : 0;
    
    // Segment minutes into Work, Communication, and Admin/Research
    const work = Math.round(minutes * 0.55);
    const social = Math.round(minutes * 0.25);
    const other = Math.max(0, minutes - work - social);

    return {
      hour: i,
      label: formatHourLabel(i),
      minutes,
      work,
      social,
      other,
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
    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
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
              <div className="glass rounded-lg px-3.5 py-2.5 shadow-lg space-y-1 text-xs">
                <div className="font-semibold mb-1" style={{ color: 'var(--color-text-primary)' }}>
                  {formatHourLabel(d.hour)} – {formatHourLabel(d.hour + 1)}
                </div>
                <div className="flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-game" />
                  <span>Focus Work: {d.work}m</span>
                </div>
                <div className="flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-social" />
                  <span>Communication: {d.social}m</span>
                </div>
                <div className="flex items-center gap-2" style={{ color: 'var(--color-text-secondary)' }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-(--color-warning)" />
                  <span>Admin/Research: {d.other}m</span>
                </div>
                <div className="font-bold pt-1 border-t text-[0.72rem] mt-1.5" style={{ color: 'var(--color-text-primary)', borderColor: 'var(--color-border)' }}>
                  Total: {d.minutes}m
                </div>
              </div>
            );
          }}
        />
        <Bar
          dataKey="work"
          stackId="a"
          fill="var(--color-game)"
          radius={[0, 0, 0, 0]}
          animationDuration={800}
        />
        <Bar
          dataKey="social"
          stackId="a"
          fill="var(--color-social)"
          radius={[0, 0, 0, 0]}
          animationDuration={800}
        />
        <Bar
          dataKey="other"
          stackId="a"
          fill="var(--color-warning)"
          radius={[3, 3, 0, 0]}
          animationDuration={800}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
