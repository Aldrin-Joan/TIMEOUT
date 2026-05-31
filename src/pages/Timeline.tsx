import { useEffect, useState, useMemo } from 'react';
import { useAppStore } from '../stores/appStore';
import { getTimeline, searchSessions } from '../lib/api';
import type { SessionWithApp, Category } from '../lib/types';
import { CategoryBadge } from '../components/common/CategoryBadge';
import { formatDuration, formatTime, getTodayStr } from '../lib/formatters';
import { Search, Clock, ShieldAlert, Sparkles, Coffee } from 'lucide-react';
import { CATEGORY_HEX } from '../lib/constants';

// Represent a timeline event (either a tracked session or an idle gap)
interface TimelineItem {
  type: 'session' | 'idle';
  id: string; // unique ID
  start_time: string;
  end_time?: string;
  duration_seconds: number;
  // Session fields
  app_name?: string;
  exe_name?: string;
  category?: string;
  window_title?: string;
}

export function Timeline() {
  const { selectedDate, refreshKey } = useAppStore();
  const [rawSessions, setRawSessions] = useState<SessionWithApp[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset loading skeletons only on date or search query changes
  useEffect(() => {
    setLoading(true);
  }, [selectedDate, searchQuery]);

  useEffect(() => {
    let active = true;
    setError(null);

    // If there is a search query, search across all dates (or filter in frontend)
    // For local timeline view, we use the date-specific timeline
    if (searchQuery.trim()) {
      searchSessions(searchQuery.trim(), selectedDate, selectedDate)
        .then((res) => {
          if (active) {
            setRawSessions(res);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (active) {
            setError(String(err));
            setLoading(false);
          }
        });
    } else {
      getTimeline(selectedDate)
        .then((res) => {
          if (active) {
            setRawSessions(res);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (active) {
            setError(String(err));
            setLoading(false);
          }
        });
    }

    return () => {
      active = false;
    };
  }, [selectedDate, searchQuery, refreshKey]);

  // Transform sessions to inject Idle periods
  const timelineItems = useMemo((): TimelineItem[] => {
    if (!rawSessions.length) return [];

    // Sort chronologically (oldest first) to find gaps
    const sorted = [...rawSessions].sort((a, b) =>
      a.start_time.localeCompare(b.start_time)
    );

    const items: TimelineItem[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const current = sorted[i];
      const startMs = new Date(current.start_time).getTime();

      // If there was a previous session, check for a gap
      if (items.length > 0) {
        const prev = items[items.length - 1];
        if (prev.end_time) {
          const prevEndMs = new Date(prev.end_time).getTime();
          const gapSeconds = Math.floor((startMs - prevEndMs) / 1000);

          // If gap is more than 5 seconds, insert an Idle block
          if (gapSeconds > 5) {
            items.push({
              type: 'idle',
              id: `idle-${prev.end_time}-${current.start_time}`,
              start_time: prev.end_time,
              end_time: current.start_time,
              duration_seconds: gapSeconds,
            });
          }
        }
      }

      // Determine end time & duration
      let endTime = current.end_time;
      let duration = current.duration_seconds || 0;

      // If active session (no end time) and it's today, cap it to current time
      if (!endTime) {
        if (selectedDate === getTodayStr()) {
          const now = new Date();
          endTime = now.toISOString().split('.')[0]; // remove millis
          duration = Math.max(0, Math.floor((now.getTime() - startMs) / 1000));
        } else {
          // On past days, if still uncompleted, end at end of day or use a fallback
          endTime = current.start_time;
        }
      }

      items.push({
        type: 'session',
        id: `sess-${current.id}`,
        start_time: current.start_time,
        end_time: endTime,
        duration_seconds: duration,
        app_name: current.app_name,
        exe_name: current.exe_name,
        category: current.category,
        window_title: current.window_title,
      });
    }

    // Return in reverse chronological order (newest first) for timeline scrolling
    return items.reverse();
  }, [rawSessions, selectedDate]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-12 w-full" />
        <div className="skeleton h-48 w-full" />
        <div className="skeleton h-48 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 card border-dashed border-red-500/30 bg-red-950/5">
        <ShieldAlert size={48} className="text-red-500 mb-3" />
        <h3 className="text-base font-bold text-red-400">Failed to load timeline</h3>
        <p className="text-xs text-red-500/70 mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Search Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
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
            placeholder="Search window titles or application names..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-transparent border-0 outline-none text-sm"
            style={{ color: 'var(--color-text-primary)' }}
          />
        </div>
      </div>

      {timelineItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 card text-center min-h-[300px]">
          <Sparkles size={40} className="text-accent/60 mb-3 animate-pulse-soft" />
          <h3 className="text-sm font-bold" style={{ color: 'var(--color-text-primary)' }}>
            No sessions found
          </h3>
          <p className="text-xs max-w-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {searchQuery ? 'Try adjusting your search filters.' : 'No activity logged for this day.'}
          </p>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 border-l border-border/40 space-y-6 ml-3">
          {timelineItems.map((item, index) => {
            const isIdle = item.type === 'idle';
            const themeColor = isIdle ? 'var(--color-text-muted)' : (CATEGORY_HEX[item.category as Category] || 'var(--color-accent)');

            return (
              <div
                key={item.id}
                className="relative group animate-slide-in"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                {/* Timeline Dot Indicator */}
                <div
                  className="absolute -left-[31px] sm:-left-[39px] top-1.5 w-3.5 h-3.5 rounded-full border-2 bg-primary flex items-center justify-center transition-all duration-200 group-hover:scale-125"
                  style={{
                    borderColor: themeColor,
                    backgroundColor: 'var(--color-bg-primary)',
                    boxShadow: `0 0 8px ${themeColor}30`,
                  }}
                />

                {isIdle ? (
                  /* Idle Gap card */
                  <div
                    className="card px-4 py-3 flex items-center justify-between border-dashed opacity-75"
                    style={{
                      backgroundColor: 'rgba(20, 23, 32, 0.4)',
                      borderColor: 'var(--color-border)',
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted/10 border" style={{ borderColor: 'var(--color-border)' }}>
                        <Coffee size={14} className="text-muted" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                          Idle Time
                        </h4>
                        <p className="text-[0.7rem]" style={{ color: 'var(--color-text-muted)' }}>
                          Screen locked, asleep, or no system input
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end text-xs">
                      <span className="font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                        {formatDuration(item.duration_seconds)}
                      </span>
                      <span className="text-[0.65rem] text-muted font-mono">
                        {formatTime(item.start_time)} – {item.end_time ? formatTime(item.end_time) : ''}
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Active session card */
                  <div className="card p-4 transition-all duration-200 hover:translate-x-1">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
                      <div className="flex items-center gap-3">
                        <h4 className="text-sm font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
                          {item.app_name}
                        </h4>
                        <span className="text-[0.7rem] font-medium font-mono text-muted">
                          {item.exe_name}
                        </span>
                        <CategoryBadge category={item.category as any} size="sm" />
                      </div>
                      <div className="flex items-center gap-3 text-xs self-start sm:self-auto">
                        <span className="font-semibold text-accent flex items-center gap-1">
                          <Clock size={12} /> {formatDuration(item.duration_seconds)}
                        </span>
                        <span className="text-muted font-mono text-[0.7rem]">
                          {formatTime(item.start_time)} – {item.end_time ? formatTime(item.end_time) : 'Active Now'}
                        </span>
                      </div>
                    </div>

                    {/* Window title if available */}
                    {item.window_title && (
                      <div
                        className="px-2.5 py-1.5 rounded bg-tertiary border text-[0.75rem] font-mono select-text"
                        style={{
                          borderColor: 'var(--color-border)',
                          backgroundColor: 'var(--color-bg-tertiary)',
                          color: 'var(--color-text-secondary)',
                        }}
                      >
                        {item.window_title}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
