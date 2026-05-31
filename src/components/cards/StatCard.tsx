interface StatCardProps {
  label: string;
  value: string;
  emoji: string;
  color: string;
  subValue?: string;
  delay?: number;
}

export function StatCard({ label, value, emoji, color, subValue, delay = 0 }: StatCardProps) {
  return (
    <div
      className="card-glow p-4 animate-fade-in"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-[0.72rem] font-medium uppercase tracking-wider"
          style={{ color: 'var(--color-text-muted)' }}>
          {label}
        </span>
        <span className="text-lg">{emoji}</span>
      </div>
      <div className="text-2xl font-bold tracking-tight" style={{ color }}>
        {value}
      </div>
      {subValue && (
        <div className="text-xs mt-1" style={{ color: 'var(--color-text-secondary)' }}>
          {subValue}
        </div>
      )}
    </div>
  );
}
