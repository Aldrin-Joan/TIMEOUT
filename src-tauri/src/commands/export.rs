use crate::AppState;
use tauri::State;

#[tauri::command]
pub async fn export_csv(
    state: State<'_, AppState>,
    path: String,
) -> Result<(), String> {
    let sessions = state
        .db
        .get_all_sessions_for_export()
        .await
        .map_err(|e| e.to_string())?;

    let mut wtr = csv::Writer::from_path(&path).map_err(|e| e.to_string())?;

    wtr.write_record(&[
        "App Name",
        "Exe Name",
        "Category",
        "Start Time",
        "End Time",
        "Duration (seconds)",
        "Window Title",
    ])
    .map_err(|e| e.to_string())?;

    for s in &sessions {
        wtr.write_record(&[
            &s.app_name,
            &s.exe_name,
            &s.category,
            &s.start_time,
            s.end_time.as_deref().unwrap_or(""),
            &s.duration_seconds.unwrap_or(0).to_string(),
            s.window_title.as_deref().unwrap_or(""),
        ])
        .map_err(|e| e.to_string())?;
    }

    wtr.flush().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn export_json(
    state: State<'_, AppState>,
    path: String,
) -> Result<(), String> {
    let sessions = state
        .db
        .get_all_sessions_for_export()
        .await
        .map_err(|e| e.to_string())?;

    let json = serde_json::to_string_pretty(&sessions).map_err(|e| e.to_string())?;
    std::fs::write(&path, json).map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn backup_database(
    state: State<'_, AppState>,
    path: String,
) -> Result<(), String> {
    // Use SQLite backup by copying the file
    sqlx::query("PRAGMA wal_checkpoint(TRUNCATE)")
        .execute(&state.db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get the source db path from the pool
    // We'll use a VACUUM INTO for a clean backup
    sqlx::query(&format!("VACUUM INTO '{}'", path.replace('\'', "''")))
        .execute(&state.db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn get_default_export_path(filename: String) -> Result<String, String> {
    if let Some(mut path) = dirs::document_dir() {
        path.push(filename);
        Ok(path.to_string_lossy().to_string())
    } else if let Some(mut path) = dirs::home_dir() {
        path.push(filename);
        Ok(path.to_string_lossy().to_string())
    } else {
        Ok(filename)
    }
}
