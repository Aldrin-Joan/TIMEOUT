# ⏱️ TimeOut

> **Privacy-first, lightweight, offline activity tracker for Windows.**
>
> Built with **Tauri 2 · Rust · React · TypeScript · SQLite · Tailwind CSS v4 · Recharts**

TimeOut is a native Windows desktop application that passively tracks active foreground applications to help you understand how you spend time on gaming, work, social, learning, and entertainment. All data is stored strictly on your local machine—no accounts, no cloud sync, and absolutely no telemetry.

---

## ✨ Features

- 🏎️ **Zero-CPU WinEvent Tracker**: Employs Windows OS-level event hooks (`SetWinEventHook`) to passively monitor window focus changes. Spawns an event-driven thread running a Win32 message loop that consumes **0% CPU** when idle.
- ⏳ **Smart Alt-Tab Debouncing**: Focus switches lasting less than 2 seconds are ignored to avoid cluttering your reports with quick transitions.
- 🌙 **Midnight Session Splitting**: Continuous activity stretching across midnight (e.g. gaming past 12 AM) automatically splits at `00:00` for perfectly accurate daily logging.
- ☕ **AFK & Idle Gap Detection**: Automatically evaluates gaps between adjacent logged focus sessions. Gaps longer than 5 seconds are dynamically visualized on your timeline as **Idle Time** cards.
- 📊 **Rich Reporting & Analytics**:
  - **Dynamic Dashboard**: Overall stats cards, responsive category donut charts, hourly focus distribution, and top apps with relative progress indicators.
  - **Timeline Feed**: Scrollable chronological listing of your focus history with live search.
  - **Timeframe Aggregates**: View daily, weekly (with compared percentage changes vs previous week), monthly (with daily averages), and yearly metrics.
  - **Annual Heatmap**: Beautiful GitHub-style contribution grid matching your active year with interactive hover date tooltips.
- 🛡️ **Privacy & Classifications**:
  - Manual category overrides and background process hidden lists.
  - Optional window title tracking toggle (disabled by default to maintain extreme privacy).
- 💾 **Data Exporter Hub**: Exports local sessions to spreadsheet-friendly CSVs, raw developer JSON payloads, or creates checkpoints of your SQLite database.

---

## 🛠️ Tech Stack

- **Core**: [Tauri 2](https://tauri.app/) (Desktop runtime shell)
- **Backend (Rust)**:
  - `windows` crate (Win32 APIs)
  - `sqlx` + `tokio` (Async pool, SQLite engine, compile-time prepared queries)
  - `dirs` (Dynamic system folder resolutions)
  - `csv` (Structured exporters)
- **Frontend**:
  - [React 19](https://react.dev/) + TypeScript
  - [Tailwind CSS v4](https://tailwindcss.com/) (Modern CSS-first design system)
  - [Zustand](https://github.com/pmndrs/zustand) (Minimal global state store)
  - [Recharts](https://recharts.org/) (Interactive SVG charts)
  - [Lucide React](https://lucide.dev/) (Vibrant iconography)

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the native build tools installed on your Windows machine:
1. **Rust & Cargo**: [Rustup installer](https://rustup.rs/)
2. **C++ Build Tools**: Download Visual Studio Build Tools and check **"Desktop development with C++"**
3. **Node.js**: [Node LTS installer](https://nodejs.org/)

### Installation & Run

1. Clone the repository and navigate to the project directory:
   ```bash
   cd TimeOut
   ```

2. Install frontend dependencies:
   ```bash
   npm install
   ```

3. Launch TimeOut in development mode:
   ```bash
   npm run tauri dev
   ```

### Building for Production

Compile a fully optimized, native, self-contained Windows installer:
```bash
npm run tauri build
```
Your compiled `.exe` installer will be located under `src-tauri/target/release/bundle/`.

---

## 🔒 Privacy Architecture

TimeOut runs entirely offline. All data is saved in a local SQLite file (`timeout.db`) residing inside your local application data folder:
`C:\Users\<Username>\AppData\Roaming\com.timeout.app\timeout.db`

No network permissions are granted in the Tauri capabilities configuration (`capabilities/default.json`), meaning the application is physically incapable of making outbound web requests.
