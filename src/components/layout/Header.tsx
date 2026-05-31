import { useAppStore } from '../../stores/appStore';
import { ChevronLeft, ChevronRight, Calendar, RefreshCw } from 'lucide-react';
import { formatDateFull, getTodayStr } from '../../lib/formatters';

export function Header() {
  const { selectedDate, setSelectedDate, triggerRefresh } = useAppStore();

  const handlePrevDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setSelectedDate(`${yyyy}-${mm}-${dd}`);
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    setSelectedDate(`${yyyy}-${mm}-${dd}`);
  };

  const handleToday = () => {
    setSelectedDate(getTodayStr());
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      setSelectedDate(e.target.value);
    }
  };

  return (
    <header
      className="flex items-center justify-between px-6 py-4 border-b shrink-0"
      style={{
        backgroundColor: 'var(--color-bg-secondary)',
        borderColor: 'var(--color-border)',
      }}
    >
      {/* Date navigation */}
      <div className="flex items-center gap-3">
        <button
          onClick={handlePrevDay}
          className="p-1.5 rounded-lg border transition-all duration-150 cursor-pointer"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-secondary)',
            backgroundColor: 'var(--color-bg-tertiary)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border-hover)';
            e.currentTarget.style.color = 'var(--color-text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border)';
            e.currentTarget.style.color = 'var(--color-text-secondary)';
          }}
        >
          <ChevronLeft size={16} />
        </button>

        <div className="relative flex items-center gap-2 px-3 py-1.5 rounded-lg border bg-tertiary font-medium text-xs cursor-pointer group"
          style={{
            borderColor: 'var(--color-border)',
            backgroundColor: 'var(--color-bg-tertiary)',
            color: 'var(--color-text-primary)',
          }}
        >
          <Calendar size={14} style={{ color: 'var(--color-accent)' }} />
          <span>{formatDateFull(selectedDate)}</span>
          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </div>

        <button
          onClick={handleNextDay}
          disabled={selectedDate === getTodayStr()}
          className="p-1.5 rounded-lg border transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-secondary)',
            backgroundColor: 'var(--color-bg-tertiary)',
          }}
          onMouseEnter={(e) => {
            if (selectedDate !== getTodayStr()) {
              e.currentTarget.style.borderColor = 'var(--color-border-hover)';
              e.currentTarget.style.color = 'var(--color-text-primary)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border)';
            e.currentTarget.style.color = 'var(--color-text-secondary)';
          }}
        >
          <ChevronRight size={16} />
        </button>

        {selectedDate !== getTodayStr() && (
          <button
            onClick={handleToday}
            className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all duration-150 cursor-pointer"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-accent)',
              backgroundColor: 'var(--color-bg-tertiary)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-accent)';
              e.currentTarget.style.backgroundColor = 'var(--color-accent-muted)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.backgroundColor = 'var(--color-bg-tertiary)';
            }}
          >
            Today
          </button>
        )}
      </div>

      {/* Sync/Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={triggerRefresh}
          className="p-1.5 rounded-lg border transition-all duration-150 cursor-pointer"
          style={{
            borderColor: 'var(--color-border)',
            color: 'var(--color-text-secondary)',
            backgroundColor: 'var(--color-bg-tertiary)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border-hover)';
            e.currentTarget.style.color = 'var(--color-text-primary)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-border)';
            e.currentTarget.style.color = 'var(--color-text-secondary)';
          }}
        >
          <RefreshCw size={14} className="hover:animate-spin" />
        </button>
      </div>
    </header>
  );
}
