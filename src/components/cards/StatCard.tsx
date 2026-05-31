import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  subValue?: string;
  delay?: number;
  valueClass?: string;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  subValue,
  delay = 0,
  valueClass = 'text-accent',
}: StatCardProps) {
  return (
    <div
      className="card p-5 animate-fade-in flex flex-col justify-between h-[135px] transition-all duration-300 hover:border-accent/40 hover:shadow-glow relative"
      style={{
        animationDelay: `${delay}ms`,
        backgroundColor: 'var(--color-bg-secondary)',
        borderColor: 'var(--color-border)',
      }}
    >
      <div className="flex items-center justify-between w-full">
        <span
          className="text-[0.68rem] font-bold uppercase tracking-wider"
          style={{ color: 'var(--color-text-secondary)' }}
        >
          {label}
        </span>
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-bg-tertiary border border-border/50 shadow-sm shrink-0">
          <Icon size={14} style={{ color: 'var(--color-text-secondary)' }} />
        </div>
      </div>

      <div className="flex flex-col items-start text-left mt-2">
        <div className={`text-2xl font-extrabold tracking-tight select-all leading-none ${valueClass}`}>
          {value}
        </div>
        {subValue && (
          <div
            className="text-[0.72rem] font-medium mt-1 leading-snug"
            style={{ color: 'var(--color-text-secondary)', opacity: 0.7 }}
          >
            {subValue}
          </div>
        )}
      </div>
    </div>
  );
}


