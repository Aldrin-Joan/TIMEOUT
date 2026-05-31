export type Category =
  | 'game'
  | 'work'
  | 'social'
  | 'entertainment'
  | 'learning'
  | 'browser'
  | 'system'
  | 'unknown';

export interface Application {
  id: number;
  name: string;
  exe_name: string;
  category: Category;
  subcategory?: string;
  icon_path?: string;
  is_hidden: boolean;
  user_override: boolean;
  created_at: string;
  updated_at: string;
}

export interface SessionWithApp {
  id: number;
  application_id: number;
  window_title?: string;
  start_time: string;
  end_time?: string;
  duration_seconds?: number;
  app_name: string;
  exe_name: string;
  category: Category;
  subcategory?: string;
  icon_path?: string;
}

export interface DashboardData {
  total_tracked_seconds: number;
  category_breakdown: CategoryBreakdown[];
  top_applications: AppUsage[];
  longest_session: SessionWithApp | null;
  avg_session_seconds: number;
  hourly_distribution: HourlyData[];
}

export interface CategoryBreakdown {
  category: Category;
  total_seconds: number;
  percentage: number;
}

export interface AppUsage {
  id: number;
  name: string;
  exe_name: string;
  category: Category;
  icon_path?: string;
  total_seconds: number;
  session_count: number;
}

export interface HourlyData {
  hour: number;
  total_seconds: number;
}

export interface HeatmapDay {
  date: string;
  total_seconds: number;
}

export interface CategoryAvg {
  category: Category;
  avg_seconds: number;
  session_count: number;
}

export interface DailyTotal {
  date: string;
  total_seconds: number;
}

export interface DailyReport {
  date: string;
  total_seconds: number;
  category_breakdown: CategoryBreakdown[];
  top_applications: AppUsage[];
  session_count: number;
}

export interface WeeklyReport {
  start_date: string;
  end_date: string;
  total_seconds: number;
  category_breakdown: CategoryBreakdown[];
  daily_totals: DailyTotal[];
  top_applications: AppUsage[];
  prev_week_seconds: number;
}

export interface MonthlyReport {
  year: number;
  month: number;
  total_seconds: number;
  category_breakdown: CategoryBreakdown[];
  daily_totals: DailyTotal[];
  top_applications: AppUsage[];
  avg_daily_seconds: number;
}

export interface YearlyReport {
  year: number;
  total_seconds: number;
  category_breakdown: CategoryBreakdown[];
  monthly_totals: MonthlyTotal[];
  top_applications: AppUsage[];
}

export interface MonthlyTotal {
  month: number;
  total_seconds: number;
}

export interface SessionChangedPayload {
  app_name: string;
  exe_name: string;
  category: Category;
  start_time: string;
}

export interface IdlePayload {
  is_idle: boolean;
  reason: string;
}
