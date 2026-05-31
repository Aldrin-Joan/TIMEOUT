import { useEffect, useState, useMemo } from 'react';
import { getApplications, updateApplicationCategory, toggleAppHidden } from '../lib/api';
import type { Application, Category } from '../lib/types';
import { CATEGORIES, CATEGORY_CONFIG } from '../lib/constants';
import { Search, Eye, EyeOff, ShieldCheck, HelpCircle } from 'lucide-react';
import { CategoryBadge } from '../components/common/CategoryBadge';

export function Applications() {
  const [apps, setApps] = useState<Application[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getApplications()
      .then((res) => {
        if (active) {
          setApps(res);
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
  }, []);

  const handleCategoryChange = async (appId: number, newCategory: string) => {
    try {
      await updateApplicationCategory(appId, newCategory);
      setApps((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, category: newCategory as Category, user_override: true } : app))
      );
    } catch (err) {
      console.error('Failed to update category:', err);
    }
  };

  const handleToggleHide = async (appId: number) => {
    try {
      await toggleAppHidden(appId);
      setApps((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, is_hidden: !app.is_hidden } : app))
      );
    } catch (err) {
      console.error('Failed to toggle app visibility:', err);
    }
  };

  // Filter apps
  const filteredApps = useMemo(() => {
    return apps.filter((app) => {
      const matchesSearch =
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.exe_name.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategoryFilter === 'all' || app.category === selectedCategoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [apps, searchQuery, selectedCategoryFilter]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 card border-dashed border-red-500/30 bg-red-950/5">
        <ShieldCheck size={48} className="text-red-500 mb-3" />
        <h3 className="text-base font-bold text-red-400">Failed to load applications</h3>
        <p className="text-xs text-red-500/70 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Description */}
      <div className="flex flex-col gap-1.5 border-b border-border/40 pb-4">
        <h2 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
          Classification Management
        </h2>
        <p className="text-xs text-muted max-w-xl">
          Override categories of applications tracked by TimeOut. Hidden applications will be excluded from all dashboards, reporting totals, and timeline listings.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div
          className="relative flex-1 flex items-center rounded-lg border px-3 py-1.5 transition-all duration-200"
          style={{
            backgroundColor: 'var(--color-bg-secondary)',
            borderColor: 'var(--color-border)',
          }}
          onFocusCapture={(e) => (e.currentTarget.style.borderColor = 'var(--color-accent)')}
          onBlurCapture={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
        >
          <Search size={16} className="text-muted mr-2" />
          <input
            type="text"
            placeholder="Filter by application display name or executable..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent border-0 outline-none text-sm"
            style={{ color: 'var(--color-text-primary)' }}
          />
        </div>

        <select
          value={selectedCategoryFilter}
          onChange={(e) => setSelectedCategoryFilter(e.target.value)}
          className="rounded-lg border px-3 py-2 text-xs font-semibold uppercase tracking-wider outline-none cursor-pointer"
          style={{
            backgroundColor: 'var(--color-bg-secondary)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-primary)',
          }}
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_CONFIG[cat]?.label || cat}
            </option>
          ))}
        </select>
      </div>

      {/* Applications Table */}
      {filteredApps.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 card text-center min-h-[300px]">
          <HelpCircle size={40} className="text-muted mb-3 animate-pulse-soft" />
          <h3 className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
            No applications found
          </h3>
          <p className="text-xs text-muted mt-1">
            Try adjusting your search filters or open other applications on your PC.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border/40 text-[0.7rem] uppercase tracking-wider text-muted font-bold" style={{ backgroundColor: 'var(--color-bg-tertiary)' }}>
                <th className="px-4 py-3">Display Name</th>
                <th className="px-4 py-3">Executable</th>
                <th className="px-4 py-3">Override Category</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20 text-xs">
              {filteredApps.map((app) => (
                <tr
                  key={app.id}
                  className={`hover:bg-hover/20 transition-all duration-150 ${
                    app.is_hidden ? 'opacity-50' : ''
                  }`}
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <td className="px-4 py-3.5 font-bold" style={{ color: 'var(--color-text-primary)' }}>
                    <div className="flex items-center gap-2">
                      <span>{app.name}</span>
                      {app.user_override && (
                        <span className="text-[0.6rem] px-1.5 py-0.5 rounded font-mono font-semibold uppercase bg-accent-muted text-accent border border-accent/20" style={{ backgroundColor: 'var(--color-accent-muted)', color: 'var(--color-accent)', borderColor: 'var(--color-accent)30' }}>
                          Manual
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-muted text-[0.7rem]">
                    {app.exe_name}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <CategoryBadge category={app.category} size="sm" />
                      <select
                        value={app.category}
                        onChange={(e) => handleCategoryChange(app.id, e.target.value)}
                        className="rounded border border-border px-1.5 py-0.5 text-[0.7rem] bg-tertiary outline-none cursor-pointer"
                        style={{
                          backgroundColor: 'var(--color-bg-tertiary)',
                          borderColor: 'var(--color-border)',
                          color: 'var(--color-text-secondary)',
                        }}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_CONFIG[cat]?.label || cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      onClick={() => handleToggleHide(app.id)}
                      className="p-1.5 rounded hover:bg-tertiary border transition-all duration-150 cursor-pointer"
                      style={{
                        borderColor: 'var(--color-border)',
                        color: app.is_hidden ? 'var(--color-warning)' : 'var(--color-text-secondary)',
                        backgroundColor: 'var(--color-bg-tertiary)',
                      }}
                      title={app.is_hidden ? 'Show app in dashboards' : 'Exclude app from dashboards'}
                    >
                      {app.is_hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
