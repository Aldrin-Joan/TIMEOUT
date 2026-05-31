import type { Category } from './types';

export const CATEGORIES: Category[] = [
  'game',
  'work',
  'social',
  'entertainment',
  'learning',
  'browser',
  'system',
  'unknown',
];

export const CATEGORY_CONFIG: Record<
  Category,
  { label: string; emoji: string; color: string; mutedColor: string }
> = {
  game: {
    label: 'Gaming',
    emoji: '🎮',
    color: 'var(--color-game)',
    mutedColor: 'var(--color-game-muted)',
  },
  work: {
    label: 'Work',
    emoji: '💼',
    color: 'var(--color-work)',
    mutedColor: 'var(--color-work-muted)',
  },
  social: {
    label: 'Social',
    emoji: '💬',
    color: 'var(--color-social)',
    mutedColor: 'var(--color-social-muted)',
  },
  entertainment: {
    label: 'Entertainment',
    emoji: '🎬',
    color: 'var(--color-entertainment)',
    mutedColor: 'var(--color-entertainment-muted)',
  },
  learning: {
    label: 'Learning',
    emoji: '📚',
    color: 'var(--color-learning)',
    mutedColor: 'var(--color-learning-muted)',
  },
  browser: {
    label: 'Browser',
    emoji: '🌐',
    color: 'var(--color-browser)',
    mutedColor: 'var(--color-browser-muted)',
  },
  system: {
    label: 'System',
    emoji: '⚙️',
    color: 'var(--color-system)',
    mutedColor: 'var(--color-system-muted)',
  },
  unknown: {
    label: 'Unknown',
    emoji: '❓',
    color: 'var(--color-unknown)',
    mutedColor: 'var(--color-unknown-muted)',
  },
};

export const CATEGORY_HEX: Record<Category, string> = {
  game: '#a855f7',
  work: '#22c55e',
  social: '#3b82f6',
  entertainment: '#f59e0b',
  learning: '#ec4899',
  browser: '#06b6d4',
  system: '#6b7280',
  unknown: '#4b5563',
};

export function getCategoryColor(category?: string): string {
  if (!category) return '#4b5563';
  switch (category.toLowerCase()) {
    case 'game':
      return '#a855f7';
    case 'work':
      return '#22c55e';
    case 'social':
      return '#3b82f6';
    case 'entertainment':
      return '#f59e0b';
    case 'learning':
      return '#ec4899';
    case 'browser':
      return '#06b6d4';
    case 'system':
      return '#6b7280';
    case 'unknown':
    default:
      return '#4b5563';
  }
}

export function getCategoryLabel(category?: string): string {
  if (!category) return 'Unknown';
  switch (category.toLowerCase()) {
    case 'game':
      return 'Gaming';
    case 'work':
      return 'Work';
    case 'social':
      return 'Social';
    case 'entertainment':
      return 'Entertainment';
    case 'learning':
      return 'Learning';
    case 'browser':
      return 'Browser';
    case 'system':
      return 'System';
    case 'unknown':
    default:
      return 'Unknown';
  }
}


