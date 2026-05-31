use crate::classification::ClassificationEngine;
use crate::database::Database;
use crate::tracker::types::{SessionChangedPayload, WindowInfo};
use chrono::{Local, NaiveTime, Timelike};
use tauri::Emitter;

pub struct SessionManager {
    db: Database,
    app_handle: tauri::AppHandle,
    current_session: Option<ActiveSession>,
    is_idle: bool,
    last_foreground_time: Option<chrono::DateTime<Local>>,
}

struct ActiveSession {
    session_id: i64,
    application_id: i64,
    exe_name: String,
    app_name: String,
    _category: String,
    start_time: chrono::DateTime<Local>,
}

impl SessionManager {
    pub fn new(db: Database, app_handle: tauri::AppHandle) -> Self {
        Self {
            db,
            app_handle,
            current_session: None,
            is_idle: false,
            last_foreground_time: None,
        }
    }

    pub async fn on_foreground_changed(&mut self, info: WindowInfo) {
        let now = Local::now();

        // Coalesce rapid switches (< 2 seconds)
        if let Some(last_time) = self.last_foreground_time {
            let elapsed = now.signed_duration_since(last_time);
            if elapsed.num_seconds() < 2 {
                // Update the last time but don't create a new session yet
                self.last_foreground_time = Some(now);

                // If same app, just skip
                if let Some(ref current) = self.current_session {
                    if current.exe_name.to_lowercase() == info.process_name.to_lowercase() {
                        return;
                    }
                }
            }
        }

        self.last_foreground_time = Some(now);

        // If same app as current, skip
        if let Some(ref current) = self.current_session {
            if current.exe_name.to_lowercase() == info.process_name.to_lowercase() {
                return;
            }
        }

        // End current session
        self.end_current_session(now).await;

        // Classify the new app
        let (category, subcategory) =
            ClassificationEngine::classify(&self.db, &info.process_name).await;
        let display_name = ClassificationEngine::display_name_from_exe(&info.process_name);

        // Get or create application record
        let app = match self
            .db
            .get_or_create_application(
                &info.process_name,
                &display_name,
                &category,
                subcategory.as_deref(),
            )
            .await
        {
            Ok(app) => app,
            Err(e) => {
                log::error!("Failed to get/create application: {}", e);
                return;
            }
        };

        // Start new session
        let start_time_str = now.format("%Y-%m-%dT%H:%M:%S").to_string();
        let session_id = match self
            .db
            .start_session(app.id, Some(&info.window_title), &start_time_str)
            .await
        {
            Ok(id) => id,
            Err(e) => {
                log::error!("Failed to start session: {}", e);
                return;
            }
        };

        log::info!(
            "Session started: {} ({}) [{}]",
            app.name,
            app.exe_name,
            app.category
        );

        // Emit event to frontend
        let payload = SessionChangedPayload {
            app_name: app.name.clone(),
            exe_name: app.exe_name.clone(),
            category: app.category.clone(),
            start_time: start_time_str,
        };
        let _ = self.app_handle.emit("session-changed", &payload);

        self.current_session = Some(ActiveSession {
            session_id,
            application_id: app.id,
            exe_name: app.exe_name,
            app_name: app.name,
            _category: app.category,
            start_time: now,
        });
    }

    pub async fn on_idle_start(&mut self) {
        if self.is_idle {
            return;
        }
        self.is_idle = true;

        let now = Local::now();
        self.end_current_session(now).await;

        let _ = self.app_handle.emit(
            "idle-state-changed",
            &crate::tracker::types::IdlePayload {
                is_idle: true,
                reason: "locked".to_string(),
            },
        );

        log::info!("Session idle started");
    }

    pub async fn on_idle_end(&mut self) {
        if !self.is_idle {
            return;
        }
        self.is_idle = false;

        let _ = self.app_handle.emit(
            "idle-state-changed",
            &crate::tracker::types::IdlePayload {
                is_idle: false,
                reason: "unlocked".to_string(),
            },
        );

        log::info!("Session idle ended");
    }

    async fn end_current_session(&mut self, end_time: chrono::DateTime<Local>) {
        if let Some(session) = self.current_session.take() {
            let duration = end_time
                .signed_duration_since(session.start_time)
                .num_seconds();

            // Skip sessions shorter than 2 seconds
            if duration < 2 {
                return;
            }

            // Handle midnight splitting
            let start_date = session.start_time.date_naive();
            let end_date = end_time.date_naive();

            if start_date != end_date {
                // Split at midnight
                self.split_session_at_midnight(
                    session.session_id,
                    session.application_id,
                    session.start_time,
                    end_time,
                )
                .await;
            } else {
                let end_time_str = end_time.format("%Y-%m-%dT%H:%M:%S").to_string();
                if let Err(e) = self
                    .db
                    .end_session(session.session_id, &end_time_str, duration)
                    .await
                {
                    log::error!("Failed to end session: {}", e);
                }
            }

            log::info!(
                "Session ended: {} ({}s)",
                session.app_name,
                duration
            );
        }
    }

    async fn split_session_at_midnight(
        &self,
        original_session_id: i64,
        application_id: i64,
        start_time: chrono::DateTime<Local>,
        end_time: chrono::DateTime<Local>,
    ) {
        let start_date = start_time.date_naive();
        let end_date = end_time.date_naive();

        // End the original session at midnight
        let midnight = start_date
            .succ_opt()
            .unwrap_or(start_date)
            .and_time(NaiveTime::from_hms_opt(0, 0, 0).unwrap());
        let midnight_local = midnight
            .and_local_timezone(Local)
            .single()
            .unwrap_or(end_time.with_hour(0).unwrap().with_minute(0).unwrap().with_second(0).unwrap());

        let first_duration = midnight_local
            .signed_duration_since(start_time)
            .num_seconds();
        let midnight_str = midnight_local.format("%Y-%m-%dT%H:%M:%S").to_string();

        if first_duration >= 2 {
            if let Err(e) = self
                .db
                .end_session(original_session_id, &midnight_str, first_duration)
                .await
            {
                log::error!("Failed to end session at midnight: {}", e);
            }
        }

        // Create session(s) for remaining day(s)
        let mut current_start = midnight_local;
        let mut current_date = start_date.succ_opt().unwrap_or(start_date);

        while current_date <= end_date {
            let session_end = if current_date == end_date {
                end_time
            } else {
                let next_midnight = current_date
                    .succ_opt()
                    .unwrap_or(current_date)
                    .and_time(NaiveTime::from_hms_opt(0, 0, 0).unwrap());
                next_midnight
                    .and_local_timezone(Local)
                    .single()
                    .unwrap_or(end_time)
            };

            let dur = session_end
                .signed_duration_since(current_start)
                .num_seconds();

            if dur >= 2 {
                let start_str = current_start.format("%Y-%m-%dT%H:%M:%S").to_string();
                let end_str = session_end.format("%Y-%m-%dT%H:%M:%S").to_string();

                match self.db.start_session(application_id, None, &start_str).await {
                    Ok(new_id) => {
                        if let Err(e) = self.db.end_session(new_id, &end_str, dur).await {
                            log::error!("Failed to end split session: {}", e);
                        }
                    }
                    Err(e) => {
                        log::error!("Failed to create split session: {}", e);
                    }
                }
            }

            current_start = session_end;
            current_date = current_date.succ_opt().unwrap_or(current_date);
            if current_date > end_date {
                break;
            }
        }
    }
}
