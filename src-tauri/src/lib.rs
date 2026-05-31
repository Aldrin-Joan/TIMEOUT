pub mod commands;
pub mod classification;
pub mod database;
pub mod tracker;
pub mod analytics;
pub mod export;

// Warning and high-fidelity layout visual updates

#[cfg(windows)]
pub mod windows_api;

use database::Database;
use std::sync::Arc;
use tauri::Manager;
use tokio::sync::Mutex;
use tracker::session_manager::SessionManager;

pub struct AppState {
    pub db: Database,
    pub session_manager: Arc<Mutex<SessionManager>>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let app_handle = app.handle().clone();

            // Initialize database
            let data_dir = app
                .path()
                .app_data_dir()
                .expect("Failed to get app data dir");
            std::fs::create_dir_all(&data_dir).expect("Failed to create app data dir");

            let db_path = data_dir.join("timeout.db");
            log::info!("Database path: {:?}", db_path);

            // Spawn async initialization
            let app_handle_clone = app_handle.clone();
            tauri::async_runtime::spawn(async move {
                let db = Database::new(&db_path)
                    .await
                    .expect("Failed to initialize database");

                let session_manager = SessionManager::new(db.clone(), app_handle_clone.clone());

                let state = AppState {
                    db,
                    session_manager: Arc::new(Mutex::new(session_manager)),
                };

                app_handle_clone.manage(state);

                // Start the foreground tracker
                #[cfg(windows)]
                {
                    let app_handle_for_tracker = app_handle_clone.clone();
                    std::thread::spawn(move || {
                        tracker::foreground::start_tracking(app_handle_for_tracker);
                    });
                }

                log::info!("TimeOut initialized successfully");
            });

            // Setup system tray
            setup_tray(&app_handle)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::dashboard::get_dashboard_data,
            commands::dashboard::get_current_session,
            commands::timeline::get_timeline,
            commands::timeline::search_sessions,
            commands::reports::get_daily_report,
            commands::reports::get_weekly_report,
            commands::reports::get_monthly_report,
            commands::reports::get_yearly_report,
            commands::analytics::get_peak_hours,
            commands::analytics::get_longest_sessions,
            commands::analytics::get_heatmap_data,
            commands::analytics::get_category_averages,
            commands::classification::get_applications,
            commands::classification::update_application_category,
            commands::classification::toggle_app_hidden,
            commands::settings::get_setting,
            commands::settings::set_setting,
            commands::export::export_csv,
            commands::export::export_json,
            commands::export::backup_database,
            commands::export::get_default_export_path,
        ])
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // Hide window instead of closing (minimize to tray)
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn setup_tray(app: &tauri::AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    use tauri::menu::{Menu, MenuItem};
    use tauri::tray::TrayIconEvent;

    let show = MenuItem::with_id(app, "show", "Show TimeOut", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &quit])?;

    if let Some(tray) = app.tray_by_id("main-tray") {
        tray.set_menu(Some(menu))?;
        tray.on_menu_event(move |app, event| match event.id.as_ref() {
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        });
        tray.on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::DoubleClick { .. } = event {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        });
    }

    Ok(())
}
