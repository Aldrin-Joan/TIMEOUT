import { useEffect, useState, useMemo } from 'react';
import { useAppStore } from '../stores/appStore';
import { getHeatmapData, getPeakHours, getLongestSessions, getCategoryAverages } from '../lib/api';
import type { HeatmapDay, HourlyData, SessionWithApp, CategoryAvg } from '../lib/types';
import { CategoryBadge } from '../components/common/CategoryBadge';
import { HourlyBarChart } from '../components/charts/HourlyBarChart';
import { formatDuration, formatDate } from '../lib/formatters';
import { ShieldAlert, HelpCircle } from 'lucide-react';
import { CATEGORY_HEX } from '../lib/constants';

export function Analytics() {
  const { selectedYear, refreshKey } = useAppStore();
  const [heatmapData, setHeatmapData] = useState<HeatmapDay[]>([]);
  const [peakHours, setPeakHours] = useState<HourlyData[]>([]);
  const [longestSessions, setLongestSessions] = useState<SessionWithApp[]>([]);
  const [categoryAvgs, setCategoryAvgs] = useState<CategoryAvg[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset loading skeletons only on year changes
  useEffect(() => {
    setLoading(true);
  }, [selectedYear]);

  useEffect(() => {
    let active = true;
    setError(null);

    const loadAll = async () => {
      try {
        const [heat, peaks, longest, avgs] = await Promise.all([
          getHeatmapData(selectedYear),
          getPeakHours(30), // past 30 days
          getLongestSessions(5),
          getCategoryAverages(),
        ]);

        if (active) {
          setHeatmapData(heat);
          setPeakHours(peaks);
          setLongestSessions(longest);
          setCategoryAvgs(avgs);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(String(err));
          setLoading(false);
        }
      }
    };

    loadAll();

    return () => {
      active = false;
    };
  }, [selectedYear, refreshKey]);

  // Heatmap generation logic
  const heatmapGrid = useMemo(() => {
    // Generate all days for the selected year
    const start = new Date(selectedYear, 0, 1);
    const end = new Date(selectedYear, 11, 31);
    const days: Date[] = [];
    let curr = new Date(start);

    while (curr <= end) {
      days.push(new Date(curr));
      curr.setDate(curr.getDate() + 1);
    }

    // Index the DB heatmap data by YYYY-MM-DD
    const dataMap = new Map<string, number>();
    heatmapData.forEach((d) => {
      dataMap.set(d.date, d.total_seconds);
    });

    // Group days into 53 weeks (columns), each containing 7 days (rows)
    // Sunday is index 0, Saturday is index 6 (or Monday start, let's do Sunday)
    const weeks: { date: Date; seconds: number; key: string }[][] = [];
    let currentWeek: { date: Date; seconds: number; key: string }[] = [];

    // Fill empty slots at start of year for correct alignment
    const firstDayOfWeek = days[0].getDay();
    for (let i = 0; i < firstDayOfWeek; i++) {
      currentWeek.push({
        date: new Date(selectedYear, 0, 1 - (firstDayOfWeek - i)),
        seconds: -1, // out of range
        key: `pad-start-${i}`,
      });
    }

    days.forEach((day) => {
      const yyyy = day.getFullYear();
      const mm = String(day.getMonth() + 1).padStart(2, '0');
      const dd = String(day.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      const seconds = dataMap.get(key) || 0;

      currentWeek.push({
        date: day,
        seconds,
        key,
      });

      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });

    // Pad end of year
    if (currentWeek.length > 0) {
      const paddingNeeded = 7 - currentWeek.length;
      const lastDay = days[days.length - 1];
      for (let i = 1; i <= paddingNeeded; i++) {
        currentWeek.push({
          date: new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate() + i),
          seconds: -1,
          key: `pad-end-${i}`,
        });
      }
      weeks.push(currentWeek);
    }

    return weeks;
  }, [heatmapData, selectedYear]);

  // Color mapper for heatmap intensities
  const getIntensityColor = (seconds: number) => {
    if (seconds < 0) return 'transparent'; // Padding
    if (seconds === 0) return 'var(--color-bg-tertiary)'; // Zero
    if (seconds < 1800) return 'rgba(168, 85, 247, 0.15)'; // < 30m
    if (seconds < 7200) return 'rgba(168, 85, 247, 0.4)'; // < 2h
    if (seconds < 18000) return 'rgba(168, 85, 247, 0.7)'; // < 5h
    return 'var(--color-accent)'; // > 5h
  };

  const getIntensityLabel = (seconds: number) => {
    if (seconds < 0) return '';
    return `${formatDuration(seconds)}`;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-48 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton h-96" />
          <div className="skeleton h-96" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 card border-dashed border-red-500/30 bg-red-950/5">
        <ShieldAlert size={48} className="text-red-500 mb-3" />
        <h3 className="text-base font-bold text-red-400">Failed to load analytics</h3>
        <p className="text-xs text-red-500/70 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Activity Heatmap Grid */}
      <div className="card p-5 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
            Annual Tracker Activity Heatmap
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <span>Less</span>
            <span className="w-3 h-3 rounded-sm bg-[var(--color-bg-tertiary)]" />
            <span className="w-3 h-3 rounded-sm bg-[rgba(168,85,247,0.15)]" />
            <span className="w-3 h-3 rounded-sm bg-[rgba(168,85,247,0.4)]" />
            <span className="w-3 h-3 rounded-sm bg-[rgba(168,85,247,0.7)]" />
            <span className="w-3 h-3 rounded-sm bg-[var(--color-accent)]" />
            <span>More</span>
          </div>
        </div>

        {/* Scrollable grid box */}
        <div className="overflow-x-auto pb-2 pr-1 custom-scrollbar">
          <div className="flex flex-col gap-1 min-w-[760px] pl-4">
            {/* Rows of days (0 to 6 representing Sunday to Saturday) */}
            {Array.from({ length: 7 }).map((_, rIdx) => {
              const daysOfWeek = ['Sun', '', 'Tue', '', 'Thu', '', 'Sat'];
              return (
                <div key={rIdx} className="flex items-center gap-1.5">
                  <span className="text-[0.65rem] text-muted w-6 text-right font-medium mr-2">
                    {daysOfWeek[rIdx]}
                  </span>
                  {heatmapGrid.map((week) => {
                    const day = week[rIdx];
                    if (!day) return null;
                    const color = getIntensityColor(day.seconds);
                    const isPadding = day.seconds < 0;

                    return (
                      <div
                        key={day.key}
                        className={`w-3.5 h-3.5 rounded-[3px] border border-transparent transition-all duration-150 hover:scale-115 cursor-pointer ${
                          !isPadding ? 'tooltip' : ''
                        }`}
                        style={{
                          backgroundColor: color,
                        }}
                        data-tooltip={
                          !isPadding
                            ? `${day.date.toLocaleDateString([], {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}: ${getIntensityLabel(day.seconds)}`
                            : ''
                        }
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grid for Peak Hours and Category Averages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Peak Usage Hours */}
        <div className="card p-5 h-[340px] flex flex-col">
          <h3 className="text-sm font-bold tracking-tight mb-4" style={{ color: 'var(--color-text-primary)' }}>
            Peak Usage Hours (Past 30 Days)
          </h3>
          <div className="flex-1 min-h-0">
            <HourlyBarChart data={peakHours} />
          </div>
        </div>

        {/* Category Averages */}
        <div className="card p-5 flex flex-col max-h-[340px]">
          <h3 className="text-sm font-bold tracking-tight mb-4" style={{ color: 'var(--color-text-primary)' }}>
            Category Averages (All-Time)
          </h3>
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {categoryAvgs.length === 0 ? (
              <div className="text-xs text-muted flex items-center gap-2 justify-center h-full">
                <HelpCircle size={14} /> No aggregation data computed yet
              </div>
            ) : (
              categoryAvgs.map((avg) => (
                <div key={avg.category} className="flex items-center justify-between border-b border-border/40 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <CategoryBadge category={avg.category} size="md" />
                    <span className="text-[0.7rem] text-muted">{avg.session_count} sessions</span>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-xs block" style={{ color: 'var(--color-text-primary)' }}>
                      {formatDuration(avg.avg_seconds)}
                    </span>
                    <span className="text-[0.65rem] text-muted uppercase tracking-wider block">Average focus duration</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Longest Sessions */}
      <div className="card p-5">
        <h3 className="text-sm font-bold tracking-tight mb-4" style={{ color: 'var(--color-text-primary)' }}>
          Longest Active Sessions Record
        </h3>
        <div className="space-y-3.5">
          {longestSessions.map((session, index) => {
            const themeColor = CATEGORY_HEX[session.category] || 'var(--color-accent)';
            return (
              <div key={session.id || index} className="flex items-center justify-between text-xs border-b border-border/20 pb-3 last:border-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full border flex items-center justify-center font-bold font-mono text-[0.65rem]" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-tertiary)' }}>
                    {index + 1}
                  </span>
                  <div>
                    <h4 className="font-bold" style={{ color: 'var(--color-text-primary)' }}>
                      {session.app_name}
                    </h4>
                    <p className="text-[0.7rem] text-muted font-mono">{session.exe_name}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-right">
                  <div>
                    <span className="text-[0.7rem] text-muted block">{formatDate(session.start_time)}</span>
                    <CategoryBadge category={session.category} size="sm" />
                  </div>
                  <span className="font-bold text-sm" style={{ color: themeColor }}>
                    {formatDuration(session.duration_seconds || 0)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
