import { useAppStore } from '../../stores/appStore';
import { ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { formatDateFull, getTodayStr } from '../../lib/formatters';
import { useNavigate } from 'react-router-dom';

export function Header() {
  const { selectedDate, setSelectedDate } = useAppStore();
  const navigate = useNavigate();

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

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      setSelectedDate(e.target.value);
    }
  };

  return (
    <header
      className="flex items-center justify-between px-6 py-4 shrink-0 select-none border-b-0 bg-bg-primary"
      style={{
        backgroundColor: 'var(--color-bg-primary)',
      }}
    >
      {/* Sleek Date navigation matching MockUI perfectly */}
      <div className="flex items-center gap-4">
        {/* Left Flat Chevron */}
        <button
          onClick={handlePrevDay}
          className="p-1 rounded-lg transition-colors cursor-pointer text-text-secondary hover:text-text-primary"
        >
          <ChevronLeft size={18} />
        </button>

        {/* Clickable transparent date box */}
        <div className="relative flex items-center gap-2 font-bold text-text-primary text-sm cursor-pointer select-none">
          <span>{formatDateFull(selectedDate)}</span>
          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </div>

        {/* Right Flat Chevron */}
        <button
          onClick={handleNextDay}
          disabled={selectedDate === getTodayStr()}
          className="p-1 rounded-lg transition-colors cursor-pointer text-text-secondary hover:text-text-primary disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Settings Cog Action */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/settings')}
          className="p-1.5 rounded-lg transition-colors cursor-pointer text-text-secondary hover:text-text-primary"
          title="Settings"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}

