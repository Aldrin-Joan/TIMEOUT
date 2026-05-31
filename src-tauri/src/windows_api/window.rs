use windows::Win32::Foundation::HWND;
use windows::Win32::UI::WindowsAndMessaging::{GetWindowTextLengthW, GetWindowTextW};

/// Get the title of a window by HWND
pub fn get_window_title(hwnd: HWND) -> String {
    unsafe {
        let length = GetWindowTextLengthW(hwnd);
        if length == 0 {
            return String::new();
        }

        let mut buffer = vec![0u16; (length + 1) as usize];
        let read = GetWindowTextW(hwnd, &mut buffer);
        if read == 0 {
            return String::new();
        }

        String::from_utf16_lossy(&buffer[..read as usize])
    }
}
