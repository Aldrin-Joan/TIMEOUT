import type { Category } from '../../lib/types';
import { CATEGORY_CONFIG } from '../../lib/constants';

interface CategoryBadgeProps {
  category: Category;
  size?: 'sm' | 'md';
}

export function CategoryBadge({ category, size = 'sm' }: CategoryBadgeProps) {
  const config = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.unknown;

  return (
    <span
      className="badge"
      style={{
        backgroundColor: config.mutedColor,
        color: config.color,
        fontSize: size === 'sm' ? '0.65rem' : '0.72rem',
        padding: size === 'sm' ? '1px 6px' : '2px 8px',
      }}
    >
      <span>{config.emoji}</span>
      <span>{config.label}</span>
    </span>
  );
}
