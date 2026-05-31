import { useEffect, useState, useMemo } from 'react';
import { useAppStore } from '../stores/appStore';
import { useTracker } from '../hooks/useTracker';
import { getDashboardData } from '../lib/api';
import type { DashboardData } from '../lib/types';
import { StatCard } from '../components/cards/StatCard';
import { CategoryPieChart } from '../components/charts/CategoryPieChart';
import { HourlyBarChart } from '../components/charts/HourlyBarChart';
import { CategoryBadge } from '../components/common/CategoryBadge';
import { formatDuration } from '../lib/formatters';
import { CATEGORY_CONFIG, CATEGORY_HEX } from '../lib/constants';
import { TrendingUp, Clock, ShieldAlert, Zap } from 'lucide-react';

export function Dashboard() {
  const { selectedDate, refreshKey } = useAppStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Subscribe to real-time events to refresh when active app changes
  useTracker();

  // Reset loading skeletons only when date changes
  useEffect(() => {
    setData(null);
    setLoading(true);
  }, [selectedDate]);

  useEffect(() => {
    let active = true;
    setError(null);

    getDashboardData(selectedDate)
      .then((res) => {
        if (active) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(String(err));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedDate, refreshKey]);

  // Find max duration in top apps for relative progress bars
  const maxAppDuration = useMemo(() => {
    if (!data?.top_applications?.length) return 0;
    return Math.max(...data.top_applications.map((app) => app.total_seconds));
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-28" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="skeleton h-96 lg:col-span-2" />
          <div className="skeleton h-96" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 card border-dashed border-red-500/30 bg-red-950/5">
        <ShieldAlert size={48} className="text-red-500 mb-3" />
        <h3 className="text-base font-bold text-red-400">Failed to load dashboard data</h3>
        <p className="text-xs text-red-500/70 mt-1">{error}</p>
      </div>
    );
  }

  if (!data || data.total_tracked_seconds === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-16 card text-center min-h-[400px]">
        <Zap size={48} className="text-accent animate-pulse-soft mb-4 animate-bounce" />
        <h2 className="text-lg font-bold" style={{ color: 'var(--color-text-primary)' }}>
          Welcome to TimeOut
        </h2>
        <p className="text-sm max-w-sm mt-2" style={{ color: 'var(--color-text-secondary)' }}>
          Passive, privacy-first tracking is active. As you use your PC, details of foreground applications will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Tracked"
          value={formatDuration(data.total_tracked_seconds)}
          emoji="⏱️"
          color="var(--color-accent)"
          subValue="Active application usage"
          delay={0}
        />
        <StatCard
          label="Active Applications"
          value={`${data.top_applications.length}`}
          emoji="🚀"
          color="var(--color-work)"
          subValue="Apps used today"
          delay={100}
        />
        <StatCard
          label="Avg Session Time"
          value={formatDuration(data.avg_session_seconds)}
          emoji="⚡"
          color="var(--color-social)"
          subValue="Average window focus duration"
          delay={200}
        />
        <StatCard
          label="Longest Session"
          value={
            data.longest_session
              ? formatDuration(data.longest_session.duration_seconds || 0)
              : '0m'
          }
          emoji="🏆"
          color="var(--color-entertainment)"
          subValue={
            data.longest_session
              ? `On ${data.longest_session.app_name}`
              : 'No sessions yet'
          }
          delay={300}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hourly Distribution Bar Chart */}
        <div className="card p-5 lg:col-span-2 flex flex-col h-[360px]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
              Activity Distribution
            </h3>
            <span className="text-[0.7rem] text-muted flex items-center gap-1">
              <Clock size={12} /> Hours of the day
            </span>
          </div>
          <div className="flex-1 min-h-0">
            <HourlyBarChart data={data.hourly_distribution} />
          </div>
        </div>

        {/* Category breakdown (Donut + Side list) */}
        <div className="card p-5 flex flex-col h-[360px]">
          <h3 className="text-sm font-bold tracking-tight mb-2" style={{ color: 'var(--color-text-primary)' }}>
            Category Distribution
          </h3>
          <div className="flex-1 flex flex-col items-center justify-center min-h-0 relative">
            <div className="w-full h-[180px]">
              <CategoryPieChart data={data.category_breakdown} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t overflow-y-auto" style={{ borderColor: 'var(--color-border)' }}>
            {data.category_breakdown.slice(0, 4).map((c) => (
              <div key={c.category} className="flex items-center gap-2 text-xs">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_HEX[c.category] || 'var(--color-text-muted)' }}
                />
                <span className="truncate max-w-[80px]" style={{ color: 'var(--color-text-secondary)' }}>
                  {CATEGORY_CONFIG[c.category]?.label || c.category}
                </span>
                <span className="font-semibold ml-auto" style={{ color: 'var(--color-text-primary)' }}>
                  {c.percentage.toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Applications list */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Top Applications
          </h3>
          <span className="text-[0.7rem] text-muted flex items-center gap-1">
            <TrendingUp size={12} /> Ranked by duration
          </span>
        </div>

        <div className="space-y-4">
          {data.top_applications.slice(0, 5).map((app, index) => {
            const pct = maxAppDuration > 0 ? (app.total_seconds / maxAppDuration) * 100 : 0;
            const themeColor = CATEGORY_HEX[app.category] || 'var(--color-accent)';

            return (
              <div key={app.id || index} className="flex flex-col gap-1.5 animate-slide-in" style={{ animationDelay: `${index * 50}ms` }}>
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-muted w-4 text-right font-medium text-[0.75rem]">
                      {index + 1}
                    </span>
                    <span className="font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                      {app.name}
                    </span>
                    <span className="text-[0.7rem]" style={{ color: 'var(--color-text-muted)' }}>
                      {app.exe_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CategoryBadge category={app.category} size="sm" />
                    <span className="font-semibold w-16 text-right" style={{ color: 'var(--color-text-primary)' }}>
                      {formatDuration(app.total_seconds)}
                    </span>
                  </div>
                </div>

                {/* Progress bar container */}
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--color-bg-tertiary)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: themeColor,
                      boxShadow: `0 0 8px ${themeColor}40`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
