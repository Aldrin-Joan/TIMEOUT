use crate::database::models::*;
use crate::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_peak_hours(
    state: State<'_, AppState>,
    days: i32,
) -> Result<Vec<HourlyData>, String> {
    state
        .db
        .get_peak_hours_data(days)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_longest_sessions(
    state: State<'_, AppState>,
    limit: i32,
) -> Result<Vec<SessionWithApp>, String> {
    state
        .db
        .get_longest_sessions_all(limit)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_heatmap_data(
    state: State<'_, AppState>,
    year: i32,
) -> Result<Vec<HeatmapDay>, String> {
    state
        .db
        .get_heatmap_data(year)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_category_averages(
    state: State<'_, AppState>,
) -> Result<Vec<CategoryAvg>, String> {
    state
        .db
        .get_category_averages()
        .await
        .map_err(|e| e.to_string())
}
