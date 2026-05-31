use crate::database::models::Application;
use crate::AppState;
use tauri::State;

#[tauri::command]
pub async fn get_applications(
    state: State<'_, AppState>,
) -> Result<Vec<Application>, String> {
    state
        .db
        .get_all_applications()
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn update_application_category(
    state: State<'_, AppState>,
    app_id: i64,
    category: String,
    subcategory: Option<String>,
) -> Result<(), String> {
    state
        .db
        .update_app_category(app_id, &category, subcategory.as_deref())
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn toggle_app_hidden(
    state: State<'_, AppState>,
    app_id: i64,
) -> Result<(), String> {
    state
        .db
        .toggle_hidden(app_id)
        .await
        .map_err(|e| e.to_string())
}
