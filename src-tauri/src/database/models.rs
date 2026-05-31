use serde::{Deserialize, Serialize};
use sqlx::FromRow;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Application {
    pub id: i64,
    pub name: String,
    pub exe_name: String,
    pub category: String,
    pub subcategory: Option<String>,
    pub icon_path: Option<String>,
    pub is_hidden: bool,
    pub user_override: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Session {
    pub id: i64,
    pub application_id: i64,
    pub window_title: Option<String>,
    pub start_time: String,
    pub end_time: Option<String>,
    pub duration_seconds: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct SessionWithApp {
    pub id: i64,
    pub application_id: i64,
    pub window_title: Option<String>,
    pub start_time: String,
    pub end_time: Option<String>,
    pub duration_seconds: Option<i64>,
    pub app_name: String,
    pub exe_name: String,
    pub category: String,
    pub subcategory: Option<String>,
    pub icon_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CategoryTotal {
    pub category: String,
    pub total_seconds: i64,
    pub session_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct AppUsage {
    pub id: i64,
    pub name: String,
    pub exe_name: String,
    pub category: String,
    pub icon_path: Option<String>,
    pub total_seconds: i64,
    pub session_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct HourlyData {
    pub hour: i64,
    pub total_seconds: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct HeatmapDay {
    pub date: String,
    pub total_seconds: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct CategoryAvg {
    pub category: String,
    pub avg_seconds: f64,
    pub session_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct DailyTotal {
    pub date: String,
    pub total_seconds: i64,
}

// ─── Response types for frontend ───

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DashboardData {
    pub total_tracked_seconds: i64,
    pub category_breakdown: Vec<CategoryBreakdown>,
    pub top_applications: Vec<AppUsage>,
    pub longest_session: Option<SessionWithApp>,
    pub avg_session_seconds: f64,
    pub hourly_distribution: Vec<HourlyData>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CategoryBreakdown {
    pub category: String,
    pub total_seconds: i64,
    pub percentage: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailyReport {
    pub date: String,
    pub total_seconds: i64,
    pub category_breakdown: Vec<CategoryBreakdown>,
    pub top_applications: Vec<AppUsage>,
    pub session_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WeeklyReport {
    pub start_date: String,
    pub end_date: String,
    pub total_seconds: i64,
    pub category_breakdown: Vec<CategoryBreakdown>,
    pub daily_totals: Vec<DailyTotal>,
    pub top_applications: Vec<AppUsage>,
    pub prev_week_seconds: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonthlyReport {
    pub year: i32,
    pub month: i32,
    pub total_seconds: i64,
    pub category_breakdown: Vec<CategoryBreakdown>,
    pub daily_totals: Vec<DailyTotal>,
    pub top_applications: Vec<AppUsage>,
    pub avg_daily_seconds: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct YearlyReport {
    pub year: i32,
    pub total_seconds: i64,
    pub category_breakdown: Vec<CategoryBreakdown>,
    pub monthly_totals: Vec<MonthlyTotal>,
    pub top_applications: Vec<AppUsage>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonthlyTotal {
    pub month: i32,
    pub total_seconds: i64,
}
