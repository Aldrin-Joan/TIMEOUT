use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowInfo {
    pub process_name: String,
    pub window_title: String,
    pub exe_path: Option<String>,
}

#[derive(Debug, Clone)]
pub enum TrackerEvent {
    ForegroundChanged(WindowInfo),
    SessionLocked,
    SessionUnlocked,
    SystemSleep,
    SystemWake,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SessionChangedPayload {
    pub app_name: String,
    pub exe_name: String,
    pub category: String,
    pub start_time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IdlePayload {
    pub is_idle: bool,
    pub reason: String,
}
