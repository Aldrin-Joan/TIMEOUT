use crate::database::models::*;
use crate::AppState;
use chrono::{Datelike, NaiveDate};
use tauri::State;

#[tauri::command]
pub async fn get_daily_report(
    state: State<'_, AppState>,
    date: String,
) -> Result<DailyReport, String> {
    let db = &state.db;

    let category_totals = db
        .get_category_totals_for_date(&date)
        .await
        .map_err(|e| e.to_string())?;

    let total: i64 = category_totals.iter().map(|c| c.total_seconds).sum();
    let sessions: i64 = category_totals.iter().map(|c| c.session_count).sum();

    let breakdown: Vec<CategoryBreakdown> = category_totals
        .iter()
        .map(|c| CategoryBreakdown {
            category: c.category.clone(),
            total_seconds: c.total_seconds,
            percentage: if total > 0 {
                (c.total_seconds as f64 / total as f64) * 100.0
            } else {
                0.0
            },
        })
        .collect();

    let top_apps = db
        .get_top_apps_for_date(&date, 10)
        .await
        .map_err(|e| e.to_string())?;

    Ok(DailyReport {
        date,
        total_seconds: total,
        category_breakdown: breakdown,
        top_applications: top_apps,
        session_count: sessions,
    })
}

#[tauri::command]
pub async fn get_weekly_report(
    state: State<'_, AppState>,
    week_start: String,
) -> Result<WeeklyReport, String> {
    let db = &state.db;

    let start = NaiveDate::parse_from_str(&week_start, "%Y-%m-%d")
        .map_err(|e| e.to_string())?;
    let end = start + chrono::Duration::days(6);
    let end_str = end.format("%Y-%m-%d").to_string();

    // Previous week
    let prev_start = start - chrono::Duration::days(7);
    let prev_end = start - chrono::Duration::days(1);
    let prev_start_str = prev_start.format("%Y-%m-%d").to_string();
    let prev_end_str = prev_end.format("%Y-%m-%d").to_string();

    let category_totals = db
        .get_category_totals_for_range(&week_start, &end_str)
        .await
        .map_err(|e| e.to_string())?;

    let total: i64 = category_totals.iter().map(|c| c.total_seconds).sum();

    let breakdown: Vec<CategoryBreakdown> = category_totals
        .iter()
        .map(|c| CategoryBreakdown {
            category: c.category.clone(),
            total_seconds: c.total_seconds,
            percentage: if total > 0 {
                (c.total_seconds as f64 / total as f64) * 100.0
            } else {
                0.0
            },
        })
        .collect();

    let daily_totals = db
        .get_daily_totals_for_range(&week_start, &end_str)
        .await
        .map_err(|e| e.to_string())?;

    let top_apps = db
        .get_top_apps_for_range(&week_start, &end_str, 10)
        .await
        .map_err(|e| e.to_string())?;

    let prev_totals = db
        .get_category_totals_for_range(&prev_start_str, &prev_end_str)
        .await
        .map_err(|e| e.to_string())?;

    let prev_total: i64 = prev_totals.iter().map(|c| c.total_seconds).sum();

    Ok(WeeklyReport {
        start_date: week_start,
        end_date: end_str,
        total_seconds: total,
        category_breakdown: breakdown,
        daily_totals,
        top_applications: top_apps,
        prev_week_seconds: prev_total,
    })
}

#[tauri::command]
pub async fn get_monthly_report(
    state: State<'_, AppState>,
    year: i32,
    month: i32,
) -> Result<MonthlyReport, String> {
    let db = &state.db;

    let start = NaiveDate::from_ymd_opt(year, month as u32, 1)
        .ok_or("Invalid date")?;
    let end = if month == 12 {
        NaiveDate::from_ymd_opt(year + 1, 1, 1).unwrap() - chrono::Duration::days(1)
    } else {
        NaiveDate::from_ymd_opt(year, (month + 1) as u32, 1).unwrap() - chrono::Duration::days(1)
    };

    let start_str = start.format("%Y-%m-%d").to_string();
    let end_str = end.format("%Y-%m-%d").to_string();

    let category_totals = db
        .get_category_totals_for_range(&start_str, &end_str)
        .await
        .map_err(|e| e.to_string())?;

    let total: i64 = category_totals.iter().map(|c| c.total_seconds).sum();
    let days_in_month = end.day() as f64;

    let breakdown: Vec<CategoryBreakdown> = category_totals
        .iter()
        .map(|c| CategoryBreakdown {
            category: c.category.clone(),
            total_seconds: c.total_seconds,
            percentage: if total > 0 {
                (c.total_seconds as f64 / total as f64) * 100.0
            } else {
                0.0
            },
        })
        .collect();

    let daily_totals = db
        .get_daily_totals_for_range(&start_str, &end_str)
        .await
        .map_err(|e| e.to_string())?;

    let top_apps = db
        .get_top_apps_for_range(&start_str, &end_str, 10)
        .await
        .map_err(|e| e.to_string())?;

    Ok(MonthlyReport {
        year,
        month,
        total_seconds: total,
        category_breakdown: breakdown,
        daily_totals,
        top_applications: top_apps,
        avg_daily_seconds: if days_in_month > 0.0 {
            total as f64 / days_in_month
        } else {
            0.0
        },
    })
}

#[tauri::command]
pub async fn get_yearly_report(
    state: State<'_, AppState>,
    year: i32,
) -> Result<YearlyReport, String> {
    let db = &state.db;

    let start_str = format!("{}-01-01", year);
    let end_str = format!("{}-12-31", year);

    let category_totals = db
        .get_category_totals_for_range(&start_str, &end_str)
        .await
        .map_err(|e| e.to_string())?;

    let total: i64 = category_totals.iter().map(|c| c.total_seconds).sum();

    let breakdown: Vec<CategoryBreakdown> = category_totals
        .iter()
        .map(|c| CategoryBreakdown {
            category: c.category.clone(),
            total_seconds: c.total_seconds,
            percentage: if total > 0 {
                (c.total_seconds as f64 / total as f64) * 100.0
            } else {
                0.0
            },
        })
        .collect();

    // Monthly totals
    let mut monthly_totals = Vec::new();
    for m in 1..=12 {
        let m_start = NaiveDate::from_ymd_opt(year, m, 1).unwrap();
        let m_end = if m == 12 {
            NaiveDate::from_ymd_opt(year + 1, 1, 1).unwrap() - chrono::Duration::days(1)
        } else {
            NaiveDate::from_ymd_opt(year, m + 1, 1).unwrap() - chrono::Duration::days(1)
        };

        let m_start_str = m_start.format("%Y-%m-%d").to_string();
        let m_end_str = m_end.format("%Y-%m-%d").to_string();

        let m_totals = db
            .get_category_totals_for_range(&m_start_str, &m_end_str)
            .await
            .map_err(|e| e.to_string())?;

        let m_total: i64 = m_totals.iter().map(|c| c.total_seconds).sum();
        monthly_totals.push(MonthlyTotal {
            month: m as i32,
            total_seconds: m_total,
        });
    }

    let top_apps = db
        .get_top_apps_for_range(&start_str, &end_str, 10)
        .await
        .map_err(|e| e.to_string())?;

    Ok(YearlyReport {
        year,
        total_seconds: total,
        category_breakdown: breakdown,
        monthly_totals,
        top_applications: top_apps,
    })
}
