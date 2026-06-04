import { NavLink } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Clock,
  BarChart3,
  TrendingUp,
  AppWindow,
  Settings,
  Hourglass,
} from 'lucide-react';
import { useAppStore } from '../../stores/appStore';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/timeline', icon: Clock, label: 'Timeline' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/analytics', icon: TrendingUp, label: 'Analytics' },
  { to: '/applications', icon: AppWindow, label: 'Applications' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const { currentAppName, isIdle } = useAppStore();
  const [lastSyncStr, setLastSyncStr] = useState('');

  useEffect(() => {
    const now = new Date();
    setLastSyncStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, [currentAppName, isIdle]);

  return (
    <aside
      className="flex h-screen w-60 shrink-0 flex-col justify-between border-r select-none bg-bg-secondary"
      style={{
        backgroundColor: 'var(--color-bg-secondary)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex flex-col">
        <div className="flex items-center gap-3 px-5 py-4">
          <div className="grid h-8 w-8 place-items-center rounded-lg border border-border/50 bg-bg-tertiary shadow-sm">
            <Hourglass size={16} className="text-accent" />
          </div>
          <div className="leading-none">
            <div className="text-[0.72rem] font-medium text-muted">TimeOut (v2.0)</div>
            <h1 className="mt-1 text-[1.05rem] font-extrabold tracking-tight text-text-primary">TimeOut</h1>
          </div>
        </div>

        <nav className="px-3 pt-2">
          <div className="space-y-1">
            {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-[0.82rem] font-medium transition-colors',
                    isActive
                      ? 'bg-bg-hover/70 text-text-primary'
                      : 'text-text-secondary hover:bg-bg-tertiary/50 hover:text-text-primary',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon size={16} className={isActive ? 'text-text-primary' : 'text-text-secondary'} />
                    <span>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      <div className="border-t border-border/50">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-5 py-3 text-[0.82rem] font-medium text-text-secondary hover:bg-bg-tertiary/50 hover:text-text-primary transition-colors"
        >
          <Settings size={16} className="text-text-secondary" />
          <span>Settings</span>
        </NavLink>

        <div className="border-t border-border/30 bg-bg-primary/40 px-4 py-3 text-[0.68rem] font-semibold tracking-wide text-[#6ee7b7]">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#6ee7b7]" />
            <span className="uppercase">
              Now Tracking | {currentAppName ?? 'TimeOut (v2.0)'}
            </span>
          </div>
          <div className="mt-1 text-[0.64rem] uppercase text-[#6ee7b7]/80">
            {isIdle ? 'Idle' : 'Active'}{lastSyncStr ? ` • Last Sync ${lastSyncStr}` : ''}
          </div>
        </div>
      </div>
    </aside>
  );
}

