import { invoke } from '@tauri-apps/api/core';
import type {
  Application,
  CategoryAvg,
  DailyReport,
  DashboardData,
  HeatmapDay,
  HourlyData,
  MonthlyReport,
  SessionWithApp,
  WeeklyReport,
  YearlyReport,
} from './types';

// ─── Dashboard ───

export async function getDashboardData(date: string): Promise<DashboardData> {
  return invoke('get_dashboard_data', { date });
}

export async function getCurrentSession(): Promise<SessionWithApp | null> {
  return invoke('get_current_session');
}

// ─── Timeline ───

export async function getTimeline(date: string): Promise<SessionWithApp[]> {
  return invoke('get_timeline', { date });
}

export async function searchSessions(
  query: string,
  startDate?: string,
  endDate?: string,
): Promise<SessionWithApp[]> {
  return invoke('search_sessions', { query, startDate, endDate });
}

// ─── Reports ───

export async function getDailyReport(date: string): Promise<DailyReport> {
  return invoke('get_daily_report', { date });
}

export async function getWeeklyReport(weekStart: string): Promise<WeeklyReport> {
  return invoke('get_weekly_report', { weekStart });
}

export async function getMonthlyReport(year: number, month: number): Promise<MonthlyReport> {
  return invoke('get_monthly_report', { year, month });
}

export async function getYearlyReport(year: number): Promise<YearlyReport> {
  return invoke('get_yearly_report', { year });
}

// ─── Analytics ───

export async function getPeakHours(days: number): Promise<HourlyData[]> {
  return invoke('get_peak_hours', { days });
}

export async function getLongestSessions(limit: number): Promise<SessionWithApp[]> {
  return invoke('get_longest_sessions', { limit });
}

export async function getHeatmapData(year: number): Promise<HeatmapDay[]> {
  return invoke('get_heatmap_data', { year });
}

export async function getCategoryAverages(): Promise<CategoryAvg[]> {
  return invoke('get_category_averages');
}

// ─── Classification ───

export async function getApplications(): Promise<Application[]> {
  return invoke('get_applications');
}

export async function updateApplicationCategory(
  appId: number,
  category: string,
  subcategory?: string,
): Promise<void> {
  return invoke('update_application_category', { appId, category, subcategory });
}

export async function toggleAppHidden(appId: number): Promise<void> {
  return invoke('toggle_app_hidden', { appId });
}

// ─── Settings ───

export async function getSetting(key: string): Promise<string> {
  return invoke('get_setting', { key });
}

export async function setSetting(key: string, value: string): Promise<void> {
  return invoke('set_setting', { key, value });
}

// ─── Export ───

export async function exportCsv(path: string): Promise<void> {
  return invoke('export_csv', { path });
}

export async function exportJson(path: string): Promise<void> {
  return invoke('export_json', { path });
}

export async function backupDatabase(path: string): Promise<void> {
  return invoke('backup_database', { path });
}

export async function getDefaultExportPath(filename: string): Promise<string> {
  return invoke('get_default_export_path', { filename });
}
