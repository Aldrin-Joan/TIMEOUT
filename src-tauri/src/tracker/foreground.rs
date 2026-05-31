#[cfg(windows)]
use crate::windows_api;
use crate::tracker::types::{TrackerEvent, WindowInfo};
use crate::AppState;
use std::sync::mpsc;
use tauri::Manager;

#[cfg(windows)]
pub fn start_tracking(app_handle: tauri::AppHandle) {
    use windows::Win32::UI::Accessibility::SetWinEventHook;
    use windows::Win32::UI::WindowsAndMessaging::{
        DispatchMessageW, GetMessageW, TranslateMessage, EVENT_SYSTEM_FOREGROUND,
        WINEVENT_OUTOFCONTEXT,
    };
    use windows::Win32::Foundation::HWND;

    log::info!("Starting foreground window tracker");

    // Channel to send events from the hook callback to the processing thread
    let (tx, rx) = mpsc::channel::<TrackerEvent>();

    // Store sender in thread-local for the callback
    HOOK_SENDER.with(|cell| {
        *cell.borrow_mut() = Some(tx);
    });

    // Spawn a processing thread that handles events from the hook
    let app_handle_clone = app_handle.clone();
    std::thread::spawn(move || {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .expect("Failed to create tokio runtime for tracker");

        rt.block_on(async {
            while let Ok(event) = rx.recv() {
                process_tracker_event(&app_handle_clone, event).await;
            }
        });
    });

    // Set up the Windows event hook — this thread runs the message loop
    unsafe {
        let _hook = SetWinEventHook(
            EVENT_SYSTEM_FOREGROUND,
            EVENT_SYSTEM_FOREGROUND,
            None,
            Some(win_event_callback),
            0,
            0,
            WINEVENT_OUTOFCONTEXT,
        );

        if _hook.is_invalid() {
            log::error!("Failed to set WinEventHook");
            return;
        }

        log::info!("WinEventHook installed successfully");

        // Also capture the currently focused window at startup
        capture_current_foreground();

        // Message loop — required for the hook to work
        let mut msg = std::mem::zeroed();
        while GetMessageW(&mut msg, HWND::default(), 0, 0).as_bool() {
            let _ = TranslateMessage(&msg);
            DispatchMessageW(&msg);
        }
    }
}

thread_local! {
    static HOOK_SENDER: std::cell::RefCell<Option<mpsc::Sender<TrackerEvent>>> =
        std::cell::RefCell::new(None);
}

#[cfg(windows)]
unsafe extern "system" fn win_event_callback(
    _h_hook: windows::Win32::UI::Accessibility::HWINEVENTHOOK,
    event: u32,
    hwnd: windows::Win32::Foundation::HWND,
    _id_object: i32,
    _id_child: i32,
    _id_event_thread: u32,
    _dwms_event_time: u32,
) {
    use windows::Win32::UI::WindowsAndMessaging::EVENT_SYSTEM_FOREGROUND;

    if event != EVENT_SYSTEM_FOREGROUND {
        return;
    }

    if hwnd.is_invalid() {
        return;
    }

    // Get window info — lightweight, in callback
    let window_title = windows_api::window::get_window_title(hwnd);
    let process_info = windows_api::process::get_process_info_from_hwnd(hwnd);

    if let Some((process_name, exe_path)) = process_info {
        // Skip empty process names
        if process_name.is_empty() {
            return;
        }

        let info = WindowInfo {
            process_name,
            window_title,
            exe_path: Some(exe_path),
        };

        HOOK_SENDER.with(|cell| {
            if let Some(sender) = cell.borrow().as_ref() {
                let _ = sender.send(TrackerEvent::ForegroundChanged(info));
            }
        });
    }
}

#[cfg(windows)]
fn capture_current_foreground() {
    use windows::Win32::UI::WindowsAndMessaging::GetForegroundWindow;

    unsafe {
        let hwnd = GetForegroundWindow();
        if !hwnd.is_invalid() {
            let window_title = windows_api::window::get_window_title(hwnd);
            let process_info = windows_api::process::get_process_info_from_hwnd(hwnd);

            if let Some((process_name, exe_path)) = process_info {
                if !process_name.is_empty() {
                    let info = WindowInfo {
                        process_name,
                        window_title,
                        exe_path: Some(exe_path),
                    };

                    HOOK_SENDER.with(|cell| {
                        if let Some(sender) = cell.borrow().as_ref() {
                            let _ = sender.send(TrackerEvent::ForegroundChanged(info));
                        }
                    });
                }
            }
        }
    }
}

async fn process_tracker_event(app_handle: &tauri::AppHandle, event: TrackerEvent) {
    match event {
        TrackerEvent::ForegroundChanged(info) => {
            // Wait for AppState to be managed (it's initialized async)
            let state = loop {
                if let Some(state) = app_handle.try_state::<AppState>() {
                    break state;
                }
                tokio::time::sleep(tokio::time::Duration::from_millis(100)).await;
            };

            let mut session_manager = state.session_manager.lock().await;
            session_manager.on_foreground_changed(info).await;
        }
        TrackerEvent::SessionLocked | TrackerEvent::SystemSleep => {
            if let Some(state) = app_handle.try_state::<AppState>() {
                let mut session_manager = state.session_manager.lock().await;
                session_manager.on_idle_start().await;
            }
        }
        TrackerEvent::SessionUnlocked | TrackerEvent::SystemWake => {
            if let Some(state) = app_handle.try_state::<AppState>() {
                let mut session_manager = state.session_manager.lock().await;
                session_manager.on_idle_end().await;
            }
        }
    }
}
