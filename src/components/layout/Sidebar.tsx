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
  { to: '/reports', icon: BarChart3, label: 'Deep Reports' },
  { to: '/analytics', icon: TrendingUp, label: 'Analytics Studio' },
  { to: '/applications', icon: AppWindow, label: 'App & Site Manager' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const { currentAppName, isIdle } = useAppStore();
  const [lastSyncStr, setLastSyncStr] = useState('5:45 PM');

  useEffect(() => {
    const now = new Date();
    setLastSyncStr(
      now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    );
  }, [currentAppName, isIdle]);

  return (
    <aside
      className="flex flex-col w-[240px] h-screen border-r shrink-0 justify-between select-none bg-bg-secondary"
      style={{
        backgroundColor: 'var(--color-bg-secondary)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex flex-col flex-1">
        {/* Sleek Hourglass Logo */}
        <div
          className="flex items-center gap-3 px-6 py-6 border-b-0"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-bg-tertiary border border-border/50 shadow-sm shrink-0">
            <Hourglass size={16} className="text-accent animate-pulse-soft" />
          </div>
          <div>
            <h1
              className="text-base font-extrabold tracking-tight text-text-primary"
              style={{ color: 'var(--color-text-primary)' }}
            >
              TimeOut
            </h1>
          </div>
        </div>

        {/* Navigation List with MockUI styles */}
        <nav className="flex-1 py-4 px-3 space-y-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-[0.82rem] font-bold transition-all duration-200 ${
                  isActive ? 'bg-bg-hover/60 text-text-primary' : 'text-text-secondary hover:bg-bg-tertiary/50 hover:text-text-primary'
                }`
              }
              style={({ isActive }) => ({
                backgroundColor: isActive ? 'rgba(255, 255, 255, 0.06)' : undefined,
                color: isActive ? '#f3f4f6' : undefined,
              })}
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={16}
                    className={isActive ? 'text-accent' : 'text-text-secondary'}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer Settings & Status Bar */}
      <div className="flex flex-col border-t border-border/50">
        {/* Bottom flat Settings row */}
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-6 py-3.5 text-[0.82rem] font-bold text-text-secondary hover:bg-bg-tertiary/50 hover:text-text-primary transition-colors"
        >
          <Settings size={16} className="text-text-secondary" />
          <span>Settings</span>
        </NavLink>

        {/* Dynamic status tracking bar in high-fidelity success green */}
        <div className="px-6 py-4 bg-bg-primary/40 border-t border-border/30 text-[0.68rem] font-bold tracking-wider font-mono select-none text-[#22c55e]">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse-soft shrink-0" />
            <span className="uppercase text-[#22c55e]" style={{ color: 'var(--color-work)' }}>
              STATUS: {isIdle ? 'IDLE' : 'TRACKING ACTIVE'} | Last Sync: {lastSyncStr}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

