use windows::Win32::Foundation::HWND;
use windows::Win32::System::Threading::{
    OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_FORMAT, PROCESS_QUERY_LIMITED_INFORMATION,
};
use windows::Win32::UI::WindowsAndMessaging::GetWindowThreadProcessId;

/// Get the process name and full exe path from an HWND.
/// Returns (process_name, full_path) or None if it fails.
pub fn get_process_info_from_hwnd(hwnd: HWND) -> Option<(String, String)> {
    unsafe {
        let mut process_id: u32 = 0;
        GetWindowThreadProcessId(hwnd, Some(&mut process_id));

        if process_id == 0 {
            return None;
        }

        let handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, process_id).ok()?;

        let mut buffer = vec![0u16; 1024];
        let mut size = buffer.len() as u32;

        let result = QueryFullProcessImageNameW(
            handle,
            PROCESS_NAME_FORMAT(0),
            windows::core::PWSTR(buffer.as_mut_ptr()),
            &mut size,
        );

        let _ = windows::Win32::Foundation::CloseHandle(handle);

        if result.is_err() {
            return None;
        }

        let full_path = String::from_utf16_lossy(&buffer[..size as usize]);

        // Extract just the filename
        let process_name = full_path
            .rsplit('\\')
            .next()
            .unwrap_or(&full_path)
            .to_string();

        if process_name.is_empty() {
            return None;
        }

        Some((process_name, full_path))
    }
}
