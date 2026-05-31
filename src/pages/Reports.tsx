import { useEffect, useState, useMemo } from 'react';
import { useAppStore } from '../stores/appStore';
import { getDailyReport, getWeeklyReport, getMonthlyReport, getYearlyReport } from '../lib/api';
import { CategoryPieChart } from '../components/charts/CategoryPieChart';
import { CategoryBadge } from '../components/common/CategoryBadge';
import { formatDuration, formatDate, getWeekStartStr } from '../lib/formatters';
import { getCategoryColor } from '../lib/constants';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Calendar, TrendingUp, TrendingDown, Clock, Activity, ShieldAlert } from 'lucide-react';

const t = (s: string) => s;


type ReportTab = 'daily' | 'weekly' | 'monthly' | 'yearly';

export function Reports() {
  const { selectedDate, weekStart, selectedYear, selectedMonth, setWeekStart, setSelectedMonth, setSelectedYear, refreshKey } = useAppStore();
  const [activeTab, setActiveTab] = useState<ReportTab>('daily');
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset loading skeletons only on configuration/range changes
  useEffect(() => {
    setLoading(true);
  }, [activeTab, selectedDate, weekStart, selectedYear, selectedMonth]);

  useEffect(() => {
    let active = true;
    setError(null);

    const fetchData = async () => {
      try {
        let res: any = null;
        switch (activeTab) {
          case 'daily':
            res = await getDailyReport(selectedDate);
            break;
          case 'weekly':
            res = await getWeeklyReport(weekStart);
            break;
          case 'monthly':
            res = await getMonthlyReport(selectedYear, selectedMonth);
            break;
          case 'yearly':
            res = await getYearlyReport(selectedYear);
            break;
        }
        if (active) {
          setReportData(res);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(String(err));
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, [activeTab, selectedDate, weekStart, selectedYear, selectedMonth, refreshKey]);

  // Transform daily totals or monthly totals for the bar chart
  const barChartData = useMemo(() => {
    if (!reportData) return [];

    if (activeTab === 'weekly' || activeTab === 'monthly') {
      const totals = reportData.daily_totals || [];
      return totals.map((d: any) => ({
        label: formatDate(d.date),
        hours: Number((d.total_seconds / 3600).toFixed(1)),
      }));
    }

    if (activeTab === 'yearly') {
      const totals = reportData.monthly_totals || [];
      const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return totals.map((m: any) => ({
        label: typeof m.month === 'number' && m.month >= 1 && m.month <= 12 ? MONTHS.at(m.month - 1) || String(m.month) : String(m.month),
        hours: Number((m.total_seconds / 3600).toFixed(1)),
      }));
    }

    return [];
  }, [reportData, activeTab]);

  const maxAppDuration = useMemo(() => {
    if (!reportData?.top_applications?.length) return 0;
    return Math.max(...reportData.top_applications.map((app: any) => app.total_seconds));
  }, [reportData]);

  // Navigate reports date helpers
  const handlePrevWeek = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() - 7);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setWeekStart(`${yyyy}-${mm}-${dd}`);
  };

  const handleNextWeek = () => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + 7);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setWeekStart(`${yyyy}-${mm}-${dd}`);
  };

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-12 w-full" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
        </div>
        <div className="skeleton h-[300px] w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 card border-dashed border-red-500/30 bg-red-950/5">
        <ShieldAlert size={48} className="text-red-500 mb-3" />
        <h3 className="text-base font-bold text-red-400">{t('Failed to load report')}</h3>
        <p className="text-xs text-red-500/70 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Reports navigation tab */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/40 pb-4">
        <div className="flex p-0.5 rounded-lg border bg-secondary shrink-0" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
          {(['daily', 'weekly', 'monthly', 'yearly'] as ReportTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-3.5 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider transition-all duration-150 cursor-pointer"
              style={{
                backgroundColor: activeTab === tab ? 'var(--color-bg-active)' : 'transparent',
                color: activeTab === tab ? 'var(--color-text-primary)' : 'var(--color-text-secondary)',
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Local Range Navigation */}
        {activeTab === 'weekly' && (
          <div className="flex items-center gap-2">
            <button onClick={handlePrevWeek} className="px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
              {t('Prev Week')}
            </button>
            <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-tertiary border" style={{ backgroundColor: 'var(--color-bg-tertiary)', borderColor: 'var(--color-border)' }}>
              {t('Week of ')}{weekStart}
            </span>
            <button onClick={handleNextWeek} disabled={weekStart === getWeekStartStr()} className="px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
              {t('Next Week')}
            </button>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div className="flex items-center gap-2">
            <button onClick={handlePrevMonth} className="px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
              {t('Prev Month')}
            </button>
            <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-tertiary border" style={{ backgroundColor: 'var(--color-bg-tertiary)', borderColor: 'var(--color-border)' }}>
              {new Date(selectedYear, selectedMonth - 1).toLocaleDateString([], { year: 'numeric', month: 'long' })}
            </span>
            <button onClick={handleNextMonth} disabled={selectedYear === new Date().getFullYear() && selectedMonth === new Date().getMonth() + 1} className="px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
              {t('Next Month')}
            </button>
          </div>
        )}

        {activeTab === 'yearly' && (
          <div className="flex items-center gap-2">
            <button onClick={() => setSelectedYear(selectedYear - 1)} className="px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
              {t('Prev Year')}
            </button>
            <span className="text-xs font-mono font-bold px-2 py-1 rounded bg-tertiary border" style={{ backgroundColor: 'var(--color-bg-tertiary)', borderColor: 'var(--color-border)' }}>
              {selectedYear}
            </span>
            <button onClick={() => setSelectedYear(selectedYear + 1)} disabled={selectedYear === new Date().getFullYear()} className="px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed" style={{ backgroundColor: 'var(--color-bg-secondary)', borderColor: 'var(--color-border)' }}>
              {t('Next Year')}
            </button>
          </div>
        )}
      </div>

      {/* Comparative cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <span className="text-[0.7rem] text-muted font-bold uppercase tracking-wider block mb-1">{t('Total Time')}</span>
          <div className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
            <Clock size={18} className="text-accent" />
            {formatDuration(reportData.total_seconds)}
          </div>
          <span className="text-[0.65rem] text-muted mt-1 block">{t('Active window focus logged')}</span>
        </div>

        {activeTab === 'weekly' && (
          <div className="card p-4">
            <span className="text-[0.7rem] text-muted font-bold uppercase tracking-wider block mb-1">{t('vs Previous Week')}</span>
            {reportData.total_seconds >= reportData.prev_week_seconds ? (
              <div className="text-xl font-bold text-success flex items-center gap-1.5">
                <TrendingUp size={18} />
                +{formatDuration(reportData.total_seconds - reportData.prev_week_seconds)}
              </div>
            ) : (
              <div className="text-xl font-bold text-error flex items-center gap-1.5">
                <TrendingDown size={18} />
                -{formatDuration(reportData.prev_week_seconds - reportData.total_seconds)}
              </div>
            )}
            <span className="text-[0.65rem] text-muted mt-1 block">{t('Compared to last 7 days')}</span>
          </div>
        )}

        {activeTab === 'monthly' && (
          <div className="card p-4">
            <span className="text-[0.7rem] text-muted font-bold uppercase tracking-wider block mb-1">{t('Daily Average')}</span>
            <div className="text-xl font-bold text-accent flex items-center gap-1.5">
              <Activity size={18} />
              {formatDuration(reportData.avg_daily_seconds)}
            </div>
            <span className="text-[0.65rem] text-muted mt-1 block">{t('Across the entire month')}</span>
          </div>
        )}

        {activeTab === 'daily' && (
          <div className="card p-4">
            <span className="text-[0.7rem] text-muted font-bold uppercase tracking-wider block mb-1">{t('Session Count')}</span>
            <div className="text-xl font-bold text-success flex items-center gap-1.5">
              <Activity size={18} />
              {reportData.session_count} sessions
            </div>
            <span className="text-[0.65rem] text-muted mt-1 block">{t('Window switches today')}</span>
          </div>
        )}

        <div className="card p-4">
          <span className="text-[0.7rem] text-muted font-bold uppercase tracking-wider block mb-1">{t('Application Count')}</span>
          <div className="text-xl font-bold text-accent flex items-center gap-1.5">
            <Calendar size={18} />
            {reportData.top_applications?.length || 0} unique apps
          </div>
          <span className="text-[0.65rem] text-muted mt-1 block">{t('Used during this range')}</span>
        </div>
      </div>

      {/* Row with charts */}
      {activeTab !== 'daily' && barChartData.length > 0 && (
        <div className="card p-5 h-[320px]">
          <h3 className="text-sm font-bold tracking-tight mb-4" style={{ color: 'var(--color-text-primary)' }}>
            {t('Activity Trend')}
          </h3>
          <div className="w-full h-[220px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
              <BarChart data={barChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}h`} width={30} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.[0]) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="glass rounded-lg px-3 py-2 shadow-lg">
                        <div className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>{d.label}</div>
                        <div className="text-xs mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{d.hours} hours</div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="hours" fill="#a855f7" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Category distribution and applications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-5 h-[340px] flex flex-col">
          <h3 className="text-sm font-bold tracking-tight mb-4" style={{ color: 'var(--color-text-primary)' }}>{t('Category Breakdown')}</h3>
          <div className="flex-1 min-h-0 relative">
            <CategoryPieChart data={reportData.category_breakdown} />
          </div>
        </div>

        <div className="card p-5 lg:col-span-2 flex flex-col max-h-[340px]">
          <h3 className="text-sm font-bold tracking-tight mb-4" style={{ color: 'var(--color-text-primary)' }}>{t('Top Applications')}</h3>
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {reportData.top_applications?.slice(0, 10).map((app: any, index: number) => {
              const pct = maxAppDuration > 0 ? (app.total_seconds / maxAppDuration) * 100 : 0;
              const themeColor = getCategoryColor(app.category);

              return (
                <div key={app.id || index} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-muted w-4 font-mono font-medium text-right">{index + 1}</span>
                      <span className="font-semibold text-primary">{app.name}</span>
                      <span className="text-[0.7rem] text-muted">{app.exe_name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CategoryBadge category={app.category} size="sm" />
                      <span className="font-semibold text-primary w-16 text-right">{formatDuration(app.total_seconds)}</span>
                    </div>
                  </div>
                  <div className="w-full h-1 bg-tertiary rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-bg-tertiary)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: themeColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
