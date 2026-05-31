use crate::database::models::{CategoryBreakdown, DashboardData, SessionWithApp};
use crate::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_dashboard_data(
    state: State<'_, AppState>,
    date: String,
) -> Result<DashboardData, String> {
    let db = &state.db;
    let min_session_seconds = db
        .get_setting("min_session_seconds")
        .await
        .ok()
        .and_then(|value| value.parse::<i64>().ok())
        .unwrap_or(2)
        .max(1);

    let category_totals = db
        .get_category_totals_for_date(&date)
        .await
        .map_err(|e| e.to_string())?;

    let total_tracked: i64 = category_totals.iter().map(|c| c.total_seconds).sum();
    let total_sessions: i64 = category_totals.iter().map(|c| c.session_count).sum();

    let category_breakdown: Vec<CategoryBreakdown> = category_totals
        .iter()
        .map(|c| CategoryBreakdown {
            category: c.category.clone(),
            total_seconds: c.total_seconds,
            percentage: if total_tracked > 0 {
                (c.total_seconds as f64 / total_tracked as f64) * 100.0
            } else {
                0.0
            },
        })
        .collect();

    let top_applications = db
        .get_top_apps_for_date(&date, 10)
        .await
        .map_err(|e| e.to_string())?;

    let longest_session = db
        .get_longest_session_for_date(&date)
        .await
        .map_err(|e| e.to_string())?;

    let avg_session = if total_sessions > 0 {
        (total_tracked as f64 / total_sessions as f64).max(min_session_seconds as f64)
    } else {
        0.0
    };

    let hourly_distribution = db
        .get_hourly_distribution(&date)
        .await
        .map_err(|e| e.to_string())?;

    Ok(DashboardData {
        total_tracked_seconds: total_tracked,
        category_breakdown,
        top_applications,
        longest_session,
        avg_session_seconds: avg_session,
        hourly_distribution,
    })
}

#[tauri::command]
pub async fn get_current_session(
    state: State<'_, AppState>,
) -> Result<Option<SessionWithApp>, String> {
    state
        .db
        .get_active_session()
        .await
        .map_err(|e| e.to_string())
}
