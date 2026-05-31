import { useEffect, useState } from 'react';
import { getSetting, setSetting, exportCsv, exportJson, backupDatabase, getDefaultExportPath } from '../lib/api';
import { Save, Shield, Download, FileJson, Database, CheckCircle, AlertTriangle } from 'lucide-react';

export function Settings() {
  // Settings states
  const [retention, setRetention] = useState('forever');
  const [saveTitles, setSaveTitles] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(true);

  // Exporter path states
  const [csvPath, setCsvPath] = useState('');
  const [jsonPath, setJsonPath] = useState('');
  const [backupPath, setBackupPath] = useState('');

  // Notification state
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    let active = true;

    // Load settings from DB
    const loadSettings = async () => {
      try {
        const [ret, titles, defaultCsv, defaultJson, defaultBackup] = await Promise.all([
          getSetting('data_retention').catch(() => 'forever'),
          getSetting('save_window_titles').catch(() => 'false'),
          getDefaultExportPath('timeout_export.csv').catch(() => 'timeout_export.csv'),
          getDefaultExportPath('timeout_export.json').catch(() => 'timeout_export.json'),
          getDefaultExportPath('timeout_backup.db').catch(() => 'timeout_backup.db'),
        ]);

        if (active) {
          setRetention(ret || 'forever');
          setSaveTitles(titles === 'true');
          setCsvPath(defaultCsv);
          setJsonPath(defaultJson);
          setBackupPath(defaultBackup);
          setSettingsLoading(false);
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
        if (active) {
          setSettingsLoading(false);
        }
      }
    };

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  const triggerNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleSaveSettings = async () => {
    try {
      await Promise.all([
        setSetting('data_retention', retention),
        setSetting('save_window_titles', String(saveTitles)),
      ]);
      triggerNotification('Preferences saved successfully!');
    } catch (err) {
      triggerNotification(String(err), 'error');
    }
  };

  const handleExportCsv = async () => {
    if (!csvPath.trim()) return;
    try {
      await exportCsv(csvPath);
      triggerNotification(`CSV exported successfully to ${csvPath}`);
    } catch (err) {
      triggerNotification(String(err), 'error');
    }
  };

  const handleExportJson = async () => {
    if (!jsonPath.trim()) return;
    try {
      await exportJson(jsonPath);
      triggerNotification(`JSON exported successfully to ${jsonPath}`);
    } catch (err) {
      triggerNotification(String(err), 'error');
    }
  };

  const handleBackupDb = async () => {
    if (!backupPath.trim()) return;
    try {
      await backupDatabase(backupPath);
      triggerNotification(`Database backup created at ${backupPath}`);
    } catch (err) {
      triggerNotification(String(err), 'error');
    }
  };

  if (settingsLoading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-48 w-full" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* Toast Notification */}
      {notification && (
        <div
          className="fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg glass border flex items-center gap-2.5 z-50 animate-slide-in"
          style={{
            borderColor: notification.type === 'success' ? 'var(--color-success)' : 'var(--color-error)',
          }}
        >
          {notification.type === 'success' ? (
            <CheckCircle size={16} className="text-success" />
          ) : (
            <AlertTriangle size={16} className="text-error" />
          )}
          <span className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            {notification.message}
          </span>
        </div>
      )}

      {/* Description */}
      <div className="flex flex-col gap-1.5 border-b border-border/40 pb-4">
        <h2 className="text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
          Application Settings
        </h2>
        <p className="text-xs text-muted">
          Manage your local database backup, export options, and privacy constraints. All operations take place strictly on your local device.
        </p>
      </div>

      {/* Section 1: Preferences */}
      <div className="card p-5 space-y-5">
        <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
          <Shield size={16} className="text-accent" /> Privacy & Retention Options
        </h3>

        <div className="space-y-4">
          {/* Data Retention */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
              Data Retention Limit
            </label>
            <p className="text-[0.7rem] text-muted">
              Configure how long TimeOut retains your detailed foreground usage history on this machine.
            </p>
            <select
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              className="rounded-lg border px-3 py-2 text-xs max-w-xs outline-none bg-secondary cursor-pointer mt-1"
              style={{
                backgroundColor: 'var(--color-bg-secondary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
            >
              <option value="forever">Keep Forever (Recommended)</option>
              <option value="30">Delete older than 30 Days</option>
              <option value="90">Delete older than 90 Days</option>
              <option value="365">Delete older than 1 Year</option>
            </select>
          </div>

          {/* Save Window Titles */}
          <div className="flex items-start gap-3 pt-2">
            <input
              type="checkbox"
              id="saveTitles"
              checked={saveTitles}
              onChange={(e) => setSaveTitles(e.target.checked)}
              className="w-4 h-4 rounded border cursor-pointer mt-0.5 accent-accent"
            />
            <div className="flex flex-col">
              <label htmlFor="saveTitles" className="text-xs font-semibold cursor-pointer" style={{ color: 'var(--color-text-primary)' }}>
                Track Specific Window Titles
              </label>
              <p className="text-[0.7rem] text-muted max-w-lg mt-0.5">
                By default, specific window titles are not saved to maintain strict privacy. Enabling this option stores active document, folder name, or browser tab names alongside executable files.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={handleSaveSettings}
            className="px-4 py-2 rounded-lg bg-accent text-xs font-bold text-black hover:opacity-90 flex items-center gap-1.5 transition-all duration-150 cursor-pointer"
          >
            <Save size={14} /> Save Preferences
          </button>
        </div>
      </div>

      {/* Section 2: Exporters */}
      <div className="card p-5 space-y-5">
        <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--color-text-primary)' }}>
          <Download size={16} className="text-accent" /> Data Export & Backup Hub
        </h3>

        <div className="space-y-4">
          {/* CSV Exporter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 border-b border-border/20 pb-4 last:border-0 last:pb-0">
            <div className="flex-1 flex flex-col gap-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                Export Sessions to CSV
              </label>
              <p className="text-[0.7rem] text-muted mb-1">
                Generates a clean spreadsheet-ready CSV file of all recorded sessions.
              </p>
              <input
                type="text"
                value={csvPath}
                onChange={(e) => setCsvPath(e.target.value)}
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-mono bg-tertiary select-text"
                style={{
                  backgroundColor: 'var(--color-bg-tertiary)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              />
            </div>
            <button
              onClick={handleExportCsv}
              className="px-3.5 py-2.5 rounded-lg border text-xs font-semibold hover:border-accent hover:text-accent flex items-center gap-1.5 transition-all duration-150 shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--color-bg-tertiary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
            >
              <Download size={13} /> Export CSV
            </button>
          </div>

          {/* JSON Exporter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 border-b border-border/20 pb-4 last:border-0 last:pb-0">
            <div className="flex-1 flex flex-col gap-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                Export Sessions to JSON
              </label>
              <p className="text-[0.7rem] text-muted mb-1">
                Generates a raw JSON payload of application usage logs for developer integration.
              </p>
              <input
                type="text"
                value={jsonPath}
                onChange={(e) => setJsonPath(e.target.value)}
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-mono bg-tertiary select-text"
                style={{
                  backgroundColor: 'var(--color-bg-tertiary)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              />
            </div>
            <button
              onClick={handleExportJson}
              className="px-3.5 py-2.5 rounded-lg border text-xs font-semibold hover:border-accent hover:text-accent flex items-center gap-1.5 transition-all duration-150 shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--color-bg-tertiary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
            >
              <FileJson size={13} /> Export JSON
            </button>
          </div>

          {/* SQLite Backup */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3 border-b border-border/20 pb-4 last:border-0 last:pb-0">
            <div className="flex-1 flex flex-col gap-1.5">
              <label className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                Create Database Backup
              </label>
              <p className="text-[0.7rem] text-muted mb-1">
                Generates a clean backup copy of the SQLite database.
              </p>
              <input
                type="text"
                value={backupPath}
                onChange={(e) => setBackupPath(e.target.value)}
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-mono bg-tertiary select-text"
                style={{
                  backgroundColor: 'var(--color-bg-tertiary)',
                  borderColor: 'var(--color-border)',
                  color: 'var(--color-text-secondary)',
                }}
              />
            </div>
            <button
              onClick={handleBackupDb}
              className="px-3.5 py-2.5 rounded-lg border text-xs font-semibold hover:border-accent hover:text-accent flex items-center gap-1.5 transition-all duration-150 shrink-0 cursor-pointer"
              style={{
                backgroundColor: 'var(--color-bg-tertiary)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text-primary)',
              }}
            >
              <Database size={13} /> Backup DB
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
