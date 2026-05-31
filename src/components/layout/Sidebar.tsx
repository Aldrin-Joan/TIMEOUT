import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Clock,
  BarChart3,
  TrendingUp,
  AppWindow,
  Settings,
  Activity,
} from 'lucide-react';
import { useAppStore } from '../../stores/appStore';
import { CATEGORY_CONFIG } from '../../lib/constants';
import type { Category } from '../../lib/types';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/timeline', icon: Clock, label: 'Timeline' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/analytics', icon: TrendingUp, label: 'Analytics' },
  { to: '/applications', icon: AppWindow, label: 'Applications' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export function Sidebar() {
  const { currentAppName, currentCategory, isIdle } = useAppStore();

  return (
    <aside className="flex flex-col w-[220px] h-screen border-r shrink-0"
      style={{
        backgroundColor: 'var(--color-bg-secondary)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #a855f7, #6366f1)' }}
        >
          <Activity size={18} color="white" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight"
            style={{ color: 'var(--color-text-primary)' }}>
            TimeOut
          </h1>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 px-3 space-y-0.5">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-[0.82rem] font-medium transition-all duration-200 ${
                isActive ? 'nav-active' : 'nav-inactive'
              }`
            }
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--color-accent-muted)' : 'transparent',
              color: isActive ? 'var(--color-accent)' : 'var(--color-text-secondary)',
            })}
            onMouseEnter={(e) => {
              const el = e.currentTarget;
              if (!el.classList.contains('nav-active')) {
                el.style.backgroundColor = 'var(--color-bg-hover)';
                el.style.color = 'var(--color-text-primary)';
              }
            }}
            onMouseLeave={(e) => {
              const el = e.currentTarget;
              if (!el.classList.contains('nav-active')) {
                el.style.backgroundColor = 'transparent';
                el.style.color = 'var(--color-text-secondary)';
              }
            }}
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Current tracking indicator */}
      <div className="px-4 py-4 border-t" style={{ borderColor: 'var(--color-border)' }}>
        <div className="text-[0.7rem] font-medium uppercase tracking-wider mb-2"
          style={{ color: 'var(--color-text-muted)' }}>
          {isIdle ? 'Status' : 'Now Tracking'}
        </div>
        {isIdle ? (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse-soft"
              style={{ backgroundColor: 'var(--color-warning)' }} />
            <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
              Idle
            </span>
          </div>
        ) : currentAppName ? (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full animate-pulse-soft"
              style={{
                backgroundColor: currentCategory
                  ? CATEGORY_CONFIG[currentCategory as Category]?.color || 'var(--color-accent)'
                  : 'var(--color-accent)',
              }}
            />
            <span className="text-xs truncate" style={{ color: 'var(--color-text-primary)' }}>
              {currentAppName}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full"
              style={{ backgroundColor: 'var(--color-text-muted)' }} />
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              Waiting...
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
