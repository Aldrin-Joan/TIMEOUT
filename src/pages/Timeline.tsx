import { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../stores/appStore';
import { getTimeline, searchSessions } from '../lib/api';
import type { SessionWithApp } from '../lib/types';
import { formatDuration, formatTime, getTodayStr } from '../lib/formatters';
import { Search, ChevronLeft, ChevronRight, Clock3, Sparkles, ShieldAlert, ArrowUpRight } from 'lucide-react';
import { getCategoryColor } from '../lib/constants';

const t = (value: string) => value;

type TimelineRow = {
  id: string;
  rank: number;
  session: SessionWithApp;
  durationSeconds: number;
  startLabel: string;
  endLabel: string;
  categoryLabel: string;
  themeColor: string;
};

function beautifyAppName(name: string, exeName: string): string {
  const normalized = name.toLowerCase();

  if (normalized.includes('explorer')) return 'Explorer';
  if (normalized.includes('brave')) return 'Brave';
  if (normalized.includes('msedge') || normalized.includes('edge')) return 'MSEdge';
  if (normalized.includes('spotify')) return 'Spotify';
  if (normalized.includes('snippingtool')) return 'SnippingTool';
  if (normalized.includes('outlook') || normalized.includes('mail')) return 'Microsoft Outlook';
  if (normalized.includes('timeout')) return 'TimeOut';

  return name || exeName;
}

function getCategoryLabel(category?: string): string {
  if (!category) return 'Unknown';
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function getAppGlyph(category?: string): string {
  switch (category) {
    case 'browser':
      return '🌐';
    case 'system':
      return '🖥';
    case 'entertainment':
      return '♪';
    case 'work':
      return '⌘';
    case 'social':
      return '◌';
    case 'learning':
      return '✦';
    default:
      return '◈';
  }
}

function buildRows(sessions: SessionWithApp[]): TimelineRow[] {
  return [...sessions]
    .sort((left, right) => {
      const rightDuration = right.duration_seconds ?? 0;
      const leftDuration = left.duration_seconds ?? 0;
      if (rightDuration !== leftDuration) return rightDuration - leftDuration;
      return left.start_time.localeCompare(right.start_time);
    })
    .map((session, index) => ({
      id: String(session.id),
      rank: index + 1,
      session,
      durationSeconds: session.duration_seconds ?? 0,
      startLabel: formatTime(session.start_time),
      endLabel: session.end_time ? formatTime(session.end_time) : 'Active',
      categoryLabel: getCategoryLabel(session.category),
      themeColor: getCategoryColor(session.category),
    }));
}

export function Timeline() {
  const { selectedDate, refreshKey } = useAppStore();
  const [sessions, setSessions] = useState<SessionWithApp[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const query = searchQuery.trim();
    const request = query
      ? searchSessions(query, selectedDate, selectedDate)
      : getTimeline(selectedDate);

    request
      .then((result) => {
        if (!active) return;
        setSessions(result);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(String(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate, searchQuery, refreshKey]);

  const rows = useMemo(() => buildRows(sessions), [sessions]);
  const totalDuration = useMemo(
    () => rows.reduce((sum, row) => sum + row.durationSeconds, 0),
    [rows],
  );

  const selectedDayLabel = useMemo(() => {
    const date = new Date(`${selectedDate}T00:00:00`);
    return date.toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedDate]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-12 rounded-2xl border border-border/60 bg-bg-secondary/70" />
        <div className="h-130 rounded-2xl border border-border/60 bg-bg-secondary/70" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 card border-dashed border-red-500/30 bg-red-950/5">
        <ShieldAlert size={48} className="text-red-500 mb-3" />
        <h3 className="text-base font-bold text-red-400">{t('Failed to load timeline')}</h3>
        <p className="text-xs text-red-500/70 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="rounded-2xl border border-border/60 bg-bg-secondary/80 shadow-[0_20px_60px_rgba(0,0,0,0.22)] overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-border/50 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border border-border/60 bg-bg-primary/70 text-text-secondary transition-colors hover:text-text-primary"
              aria-label="Previous day"
            >
              <ChevronLeft size={16} />
            </button>
            <div>
              <div className="text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-muted">
                {t('Timeline')}
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-text-primary">
                <Clock3 size={14} className="text-accent" />
                {selectedDayLabel}
              </div>
            </div>
            <button
              type="button"
              className="grid h-9 w-9 place-items-center rounded-full border border-border/60 bg-bg-primary/70 text-text-secondary transition-colors hover:text-text-primary"
              aria-label="Next day"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="rounded-full border border-border/60 bg-bg-primary/70 px-4 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-muted">
              {formatDuration(totalDuration)} tracked
            </div>
            <div className="relative w-full sm:w-[320px]">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t('Search')}
                className="h-10 w-full rounded-full border border-border/60 bg-bg-primary/70 pl-9 pr-4 text-sm text-text-primary outline-none transition-colors placeholder:text-muted focus:border-accent"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-0">
            <thead>
              <tr className="text-left text-[0.68rem] uppercase tracking-[0.24em] text-muted">
                <th className="w-16 px-5 py-4 font-semibold">Rank</th>
                <th className="px-5 py-4 font-semibold">App / Site</th>
                <th className="w-32 px-5 py-4 font-semibold">Category</th>
                <th className="w-32 px-5 py-4 font-semibold">Total Duration</th>
                <th className="w-28 px-5 py-4 text-right font-semibold">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-center">
                      <Sparkles size={28} className="text-accent/70" />
                      <div className="text-sm font-semibold text-text-primary">{t('No sessions found')}</div>
                      <div className="text-xs text-muted">
                        {searchQuery ? 'Try a different search term.' : 'No activity logged for this day.'}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => {
                  const session = row.session;
                  const appName = beautifyAppName(session.app_name, session.exe_name);
                  const isActive = !session.end_time && selectedDate === getTodayStr();

                  return (
                    <tr
                      key={row.id}
                      className={`border-t border-border/40 transition-colors ${index % 2 === 0 ? 'bg-bg-primary/20' : 'bg-transparent'} hover:bg-bg-primary/40`}
                    >
                      <td className="px-5 py-4 align-middle">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-bg-primary/80 text-xs font-bold text-text-primary">
                          {row.rank}
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="flex items-center gap-3">
                          <div
                            className="grid h-9 w-9 place-items-center rounded-xl border border-border/60 bg-bg-primary/80 text-sm font-bold"
                            style={{ color: row.themeColor }}
                          >
                            {getAppGlyph(session.category)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-text-primary">{appName}</div>
                            <div className="truncate text-[0.72rem] text-muted">{session.exe_name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <span
                          className="inline-flex items-center rounded-full border px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.18em]"
                          style={{
                            borderColor: `${row.themeColor}40`,
                            color: row.themeColor,
                            backgroundColor: `${row.themeColor}12`,
                          }}
                        >
                          {row.categoryLabel}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="text-sm font-semibold text-text-primary">{formatDuration(row.durationSeconds)}</div>
                        <div className="mt-1 text-[0.7rem] text-muted">
                          {row.startLabel} - {isActive ? 'Active now' : row.endLabel}
                        </div>
                      </td>
                      <td className="px-5 py-4 align-middle text-right">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-bg-primary/70 px-3 py-1.5 text-[0.7rem] font-semibold text-text-secondary transition-colors hover:text-text-primary"
                        >
                          Details
                          <ArrowUpRight size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}