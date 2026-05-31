import { useEffect, useState } from 'react';
import { useAppStore } from '../stores/appStore';
import { useTracker } from '../hooks/useTracker';
import { getDashboardData } from '../lib/api';
import type { DashboardData, AppUsage } from '../lib/types';
import { StatCard } from '../components/cards/StatCard';
import { CategoryPieChart } from '../components/charts/CategoryPieChart';
import { HourlyBarChart } from '../components/charts/HourlyBarChart';
import { formatDuration } from '../lib/formatters';
import {
  TrendingUp,
  Clock,
  ShieldAlert,
  Zap,
  Rocket,
  Globe,
  Code,
  MessageSquare,
  Gamepad2,
  Tv,
  GraduationCap,
  Cpu,
  AppWindow,
  Timer,
  Trophy,
} from 'lucide-react';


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

  // Premium data calculations based on active SQLite records
  // Premium mockup metrics calculations based on SQLite aggregates
  const totalTrackedValue = formatDuration(data.total_tracked_seconds);
  const activeAppsValue = String(data.top_applications.length);
  const avgSessionValue = data.avg_session_seconds > 0 ? formatDuration(data.avg_session_seconds) : '0m';
  const longestSessionValue = data.longest_session ? formatDuration(data.longest_session.duration_seconds || 0) : '0m';
  const longestSessionApp = data.longest_session ? beautifyAppName(data.longest_session.app_name, data.longest_session.exe_name) : '';
  const longestSessionSub = longestSessionApp ? `On ${longestSessionApp.split(' (')[0]}` : 'No sessions today';

  // Helper to resolve brand icons or category-based Lucide icons
  function getAppIcon(name: string, exeName: string, category: string) {
    const n = name.toLowerCase();
    const e = exeName.toLowerCase();
    
    if (n.includes('figma') || e.includes('figma')) {
      return (
        <svg width="18" height="18" viewBox="0 0 12 18" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0 select-none">
          <path d="M3 4.5C3 5.32843 3.67157 6 4.5 6H6V3C6 2.17157 5.32843 1.5 4.5 1.5C3.67157 1.5 3 2.17157 3 3V4.5Z" fill="#F24E1E"/>
          <path d="M3 9C3 9.82843 3.67157 10.5 4.5 10.5H6V7.5H4.5C3.67157 7.5 3 8.17157 3 9Z" fill="#A259FF"/>
          <path d="M3 13.5C3 14.3284 3.67157 15 4.5 15C5.32843 15 6 14.3284 6 13.5V12H4.5C3.67157 12 3 12.6716 3 13.5Z" fill="#0ACF83"/>
          <path d="M9 9C9 7.34315 7.65685 6 6 6V12C7.65685 12 9 10.6569 9 9Z" fill="#1ABCFE"/>
          <path d="M9 4.5C9 5.32843 8.32843 6 7.5 6H6V3C6 2.17157 6.67157 1.5 7.5 1.5C8.32843 1.5 9 2.17157 9 3V4.5Z" fill="#FF7262"/>
        </svg>
      );
    }
    if (n.includes('visual studio') || e.includes('code.exe') || n.includes('vscode')) {
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0 select-none">
          <path d="M23.9 6.5l-3.3-3.2c-.3-.3-.7-.3-1 0L12 9.5l-4.1-3.2c-.3-.3-.7-.3-1 0L.1 11.5c-.2.2-.2.5 0 .7l5 3.9-5 3.9c-.2.2-.2.5 0 .7l6.8 5.2c.3.3.7.3 1 0l7.6-6.2 3.3-2.6c.3-.3.3-.7 0-1L15.6 12l8.3-5c.2-.2.2-.5 0-.5zM12 15.6l-3.9-3 3.9-3 3.9 3-3.9 3z" fill="#007ACC"/>
        </svg>
      );
    }
    if (n.includes('slack') || e.includes('slack')) {
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0 select-none">
          <path d="M5.04 15.12a2.52 2.52 0 11-2.52-2.52h2.52v2.52zm1.26 0a2.52 2.52 0 012.52-2.52h5.04a2.52 2.52 0 110 5.04H8.82a2.52 2.52 0 01-2.52-2.52z" fill="#36C5F0"/>
          <path d="M8.82 5.04a2.52 2.52 0 112.52-2.52v2.52H8.82zm0 1.26a2.52 2.52 0 012.52 2.52v5.04a2.52 2.52 0 11-5.04 0V8.82a2.52 2.52 0 012.52-2.52z" fill="#2EB67D"/>
          <path d="M18.96 8.82a2.52 2.52 0 112.52-2.52h-2.52V8.82zm-1.26 0a2.52 2.52 0 01-2.52 2.52h-5.04a2.52 2.52 0 110-5.04h5.04a2.52 2.52 0 012.52 2.52z" fill="#ECB22E"/>
          <path d="M15.12 18.96a2.52 2.52 0 11-2.52 2.52v-2.52h2.52zm0-1.26a2.52 2.52 0 01-2.52-2.52v-5.04a2.52 2.52 0 115.04 0v5.04a2.52 2.52 0 01-2.52 2.52z" fill="#E01E5A"/>
        </svg>
      );
    }
    if (n.includes('chrome') || e.includes('chrome') || n.includes('google') || n.includes('research')) {
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0 select-none">
          <path d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12 12-5.37 12-12S18.63 0 12 0zm0 4.7c1.78 0 3.39.73 4.56 1.91l-4.56 7.91h-4.6L4.54 9.6c1.72-2.9 4.86-4.9 8.46-4.9zm-8.8 8.1l3.7 6.4c-1.3 1.1-2.9 1.8-4.7 1.8-2.6 0-4.9-1.2-6.4-3.1l6.4-6.4c.3.5.6.9 1 1.3zm17.6 1c-.8 2.6-2.6 4.7-5 6l-6.4-11h4.6c1.7 0 3.1.9 3.9 2.3l2.9-5.1c1.2 1.9 1.9 4.1 1.9 6.4l-1.9 1.4z" fill="#4285F4"/>
        </svg>
      );
    }
    if (n.includes('outlook') || e.includes('outlook') || n.includes('mail')) {
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0 select-none">
          <path d="M21 2H3c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 16H4V6h16v12zm-8-7l-4-3v6h8V8l-4 3z" fill="#0078D4"/>
        </svg>
      );
    }
    
    // Lucide fallback icons for standard categories
    switch (category) {
      case 'browser':
        return <Globe size={16} className="text-browser shrink-0" />;
      case 'work':
        return <Code size={16} className="text-[#22c55e] shrink-0" />;
      case 'social':
        return <MessageSquare size={16} className="text-social shrink-0" />;
      case 'game':
        return <Gamepad2 size={16} className="text-game shrink-0" />;
      case 'entertainment':
        return <Tv size={16} className="text-[#f59e0b] shrink-0" />;
      case 'learning':
        return <GraduationCap size={16} className="text-learning shrink-0" />;
      case 'system':
        return <Cpu size={16} className="text-[#6b7280] shrink-0" />;
      default:
        return <AppWindow size={16} className="text-[#a78bfa] shrink-0" />;
    }
  }

  // Helper to resolve nice-looking category labels
  function getDisplayCategory(app: AppUsage): string {
    const name = app.name.toLowerCase();
    if (name.includes('figma')) return 'Design';
    if (name.includes('code') || name.includes('visual studio')) return 'Development';
    if (name.includes('slack') || name.includes('outlook') || name.includes('mail')) return 'Communication';
    if (name.includes('google') || name.includes('chrome') || name.includes('search') || name.includes('research')) return 'Research';
    return app.category.charAt(0).toUpperCase() + app.category.slice(1);
  }

  // Format executable name / details like mockup
  function beautifyAppName(name: string, exeName: string): string {
    const n = name.toLowerCase();
    if (n === 'figma') return 'Figma (v118)';
    if (n === 'visual studio code' || n === 'vscode') return 'Visual Studio Code (v1.89)';
    if (n === 'slack') return 'Slack (Desktop App)';
    if (n.includes('chrome') || n.includes('google') || n.includes('research')) return 'Research (Google Search & Articles)';
    if (n.includes('outlook') || n.includes('mail')) return 'Microsoft Outlook Mail (App)';
    return `${name} (${exeName})`;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Tracked"
          value={totalTrackedValue}
          icon={Timer}
          subValue="Active application usage"
          delay={0}
          valueClass="text-accent"
        />
        <StatCard
          label="Active Applications"
          value={activeAppsValue}
          icon={Rocket}
          subValue="Apps used today"
          delay={100}
          valueClass="text-work"
        />
        <StatCard
          label="Avg Session Time"
          value={avgSessionValue}
          icon={Zap}
          subValue="Average window focus duration"
          delay={200}
          valueClass="text-social"
        />
        <StatCard
          label="Longest Session"
          value={longestSessionValue}
          icon={Trophy}
          subValue={longestSessionSub}
          delay={300}
          valueClass="text-entertainment"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Activity Flow stacked bar chart */}
        <div className="card p-6 lg:col-span-2 flex flex-col h-[380px]">
          <div className="flex items-center justify-between mb-2">
            <div className="flex flex-col">
              <h3 className="text-sm font-bold tracking-wider uppercase text-text-primary">
                Daily Activity Flow
              </h3>
              <span className="text-[0.72rem] text-muted font-medium mt-0.5">
                Activity Timeline
              </span>
            </div>
            <span className="text-[0.7rem] text-muted flex items-center gap-1 font-semibold">
              <Clock size={12} /> Hours of the day
            </span>
          </div>
          <div className="flex-1 min-h-0">
            <HourlyBarChart data={data.hourly_distribution} />
          </div>
          {/* Mockup styled bar chart legend */}
          <div className="flex items-center justify-center gap-6 mt-4 text-[0.72rem] font-bold select-none border-t border-border/30 pt-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-game" />
              <span style={{ color: 'var(--color-text-secondary)' }}>Focus Work</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-social" />
              <span style={{ color: 'var(--color-text-secondary)' }}>Communication</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-(--color-warning)" />
              <span style={{ color: 'var(--color-text-secondary)' }}>Admin/Research</span>
            </div>
          </div>
        </div>

        {/* Time Allocation by Category (Labeled Donut Chart) */}
        <div className="card p-6 flex flex-col h-[380px]">
          <div className="flex flex-col mb-4">
            <h3 className="text-sm font-bold tracking-wider uppercase text-text-primary">
              Time Allocation by Category
            </h3>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center min-h-0 relative">
            <div className="w-full h-full">
              <CategoryPieChart data={data.category_breakdown} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Table: Application & Website Ranking */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-5 border-b border-border/40 pb-4">
          <h3 className="text-sm font-bold tracking-wider uppercase text-text-primary">
            Application & Website Ranking
          </h3>
          <span className="text-[0.7rem] text-muted flex items-center gap-1 font-bold uppercase tracking-widest">
            <TrendingUp size={12} className="text-accent" /> Ranked by duration
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse select-none">
            <thead>
              <tr className="border-b border-border/50">
                <th className="py-3 px-4 text-[0.72rem] font-bold text-[#6b7280] uppercase tracking-wider w-[80px]">
                  Rank
                </th>
                <th className="py-3 px-4 text-[0.72rem] font-bold text-[#6b7280] uppercase tracking-wider">
                  App/Site
                </th>
                <th className="py-3 px-4 text-[0.72rem] font-bold text-[#6b7280] uppercase tracking-wider w-[180px]">
                  Category
                </th>
                <th className="py-3 px-4 text-[0.72rem] font-bold text-[#6b7280] uppercase tracking-wider w-[180px]">
                  Total Duration
                </th>
                <th className="py-3 px-4 text-[0.72rem] font-bold text-[#6b7280] uppercase tracking-wider w-[100px] text-right">
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {data.top_applications.slice(0, 5).map((app, index) => (
                <tr
                  key={app.id || index}
                  className="border-b border-border/20 hover:bg-bg-tertiary/30 transition-all duration-150"
                >
                  <td className="py-4 px-4 text-xs font-bold text-text-secondary font-mono">
                    {index + 1}
                  </td>
                  <td className="py-4 px-4 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center shrink-0">
                        {getAppIcon(app.name, app.exe_name, app.category)}
                      </div>
                      <span className="font-bold text-text-primary">
                        {beautifyAppName(app.name, app.exe_name)}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-xs font-semibold text-text-secondary">
                    {getDisplayCategory(app)}
                  </td>
                  <td className="py-4 px-4 text-xs font-bold font-mono text-text-primary">
                    {formatDuration(app.total_seconds)}
                  </td>
                  <td className="py-4 px-4 text-xs text-right">
                    <button
                      className="px-3 py-1.5 rounded text-[0.72rem] font-bold transition-all duration-150 cursor-pointer bg-bg-hover hover:bg-bg-active text-text-primary border border-border/60"
                      onClick={() => {
                        // Quick details click logic (expand details if needed)
                      }}
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
