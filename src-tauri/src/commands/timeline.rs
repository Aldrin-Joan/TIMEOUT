use crate::database::models::SessionWithApp;
use crate::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_timeline(
    state: State<'_, AppState>,
    date: String,
) -> Result<Vec<SessionWithApp>, String> {
    state
        .db
        .get_sessions_for_date(&date)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn search_sessions(
    state: State<'_, AppState>,
    query: String,
    start_date: Option<String>,
    end_date: Option<String>,
) -> Result<Vec<SessionWithApp>, String> {
    state
        .db
        .search_sessions_by_query(
            &query,
            start_date.as_deref(),
            end_date.as_deref(),
        )
        .await
        .map_err(|e| e.to_string())
}
