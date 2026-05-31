pub mod models;

use sqlx::sqlite::{SqlitePool, SqlitePoolOptions};
use std::path::Path;

#[derive(Clone)]
pub struct Database {
    pub pool: SqlitePool,
}

impl Database {
    pub async fn new(db_path: &Path) -> Result<Self, sqlx::Error> {
        let db_url = format!("sqlite:{}?mode=rwc", db_path.display());

        let pool = SqlitePoolOptions::new()
            .max_connections(3)
            .connect(&db_url)
            .await?;

        // Enable WAL mode for concurrent reads/writes
        sqlx::query("PRAGMA journal_mode=WAL")
            .execute(&pool)
            .await?;

        // Performance pragmas
        sqlx::query("PRAGMA synchronous=NORMAL")
            .execute(&pool)
            .await?;
        sqlx::query("PRAGMA cache_size=-8000")
            .execute(&pool)
            .await?;
        sqlx::query("PRAGMA foreign_keys=ON")
            .execute(&pool)
            .await?;

        let db = Self { pool };
        db.run_migrations().await?;
        db.seed_classifications().await?;

        Ok(db)
    }

    async fn run_migrations(&self) -> Result<(), sqlx::Error> {
        // Create tables
        sqlx::query(
            "CREATE TABLE IF NOT EXISTS applications (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                name            TEXT NOT NULL,
                exe_name        TEXT NOT NULL UNIQUE,
                category        TEXT NOT NULL DEFAULT 'unknown',
                subcategory     TEXT,
                icon_path       TEXT,
                is_hidden       INTEGER NOT NULL DEFAULT 0,
                user_override   INTEGER NOT NULL DEFAULT 0,
                created_at      TEXT NOT NULL DEFAULT (datetime('now')),
                updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
            )"
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            "CREATE TABLE IF NOT EXISTS sessions (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                application_id  INTEGER NOT NULL REFERENCES applications(id),
                window_title    TEXT,
                start_time      TEXT NOT NULL,
                end_time        TEXT,
                duration_seconds INTEGER,
                created_at      TEXT NOT NULL DEFAULT (datetime('now'))
            )"
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            "CREATE TABLE IF NOT EXISTS classifications (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                identifier  TEXT NOT NULL UNIQUE,
                category    TEXT NOT NULL,
                subcategory TEXT,
                source      TEXT NOT NULL DEFAULT 'builtin'
            )"
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            "CREATE TABLE IF NOT EXISTS daily_summaries (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                date            TEXT NOT NULL,
                category        TEXT NOT NULL,
                total_seconds   INTEGER NOT NULL DEFAULT 0,
                session_count   INTEGER NOT NULL DEFAULT 0,
                updated_at      TEXT NOT NULL DEFAULT (datetime('now')),
                UNIQUE(date, category)
            )"
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            "CREATE TABLE IF NOT EXISTS settings (
                key     TEXT PRIMARY KEY,
                value   TEXT NOT NULL
            )"
        )
        .execute(&self.pool)
        .await?;

        // Create indexes
        let indexes = [
            "CREATE INDEX IF NOT EXISTS idx_applications_exe ON applications(exe_name)",
            "CREATE INDEX IF NOT EXISTS idx_applications_category ON applications(category)",
            "CREATE INDEX IF NOT EXISTS idx_sessions_app ON sessions(application_id)",
            "CREATE INDEX IF NOT EXISTS idx_sessions_start ON sessions(start_time)",
            "CREATE INDEX IF NOT EXISTS idx_sessions_end ON sessions(end_time)",
            "CREATE INDEX IF NOT EXISTS idx_classifications_identifier ON classifications(identifier)",
            "CREATE INDEX IF NOT EXISTS idx_daily_summaries_date ON daily_summaries(date)",
        ];

        for idx in &indexes {
            sqlx::query(idx).execute(&self.pool).await?;
        }

        // Default settings
        sqlx::query(
            "INSERT OR IGNORE INTO settings (key, value) VALUES
                ('store_window_titles', 'false'),
                ('minimize_to_tray', 'true'),
                ('min_session_seconds', '2'),
                ('data_retention_days', '0'),
                ('theme', 'dark')"
        )
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    async fn seed_classifications(&self) -> Result<(), sqlx::Error> {
        use crate::classification::rules::BUILTIN_RULES;

        for (identifier, category, subcategory) in BUILTIN_RULES {
            let sub = subcategory.unwrap_or("");
            sqlx::query(
                "INSERT OR IGNORE INTO classifications (identifier, category, subcategory, source)
                 VALUES (?, ?, NULLIF(?, ''), 'builtin')"
            )
            .bind(identifier)
            .bind(category)
            .bind(sub)
            .execute(&self.pool)
            .await?;
        }

        Ok(())
    }

    // ─── Application CRUD ───

    pub async fn get_or_create_application(
        &self,
        exe_name: &str,
        display_name: &str,
        category: &str,
        subcategory: Option<&str>,
    ) -> Result<models::Application, sqlx::Error> {
        // Try to find existing
        let existing: Option<models::Application> = sqlx::query_as(
            "SELECT id, name, exe_name, category, subcategory, icon_path,
                    is_hidden, user_override, created_at, updated_at
             FROM applications WHERE exe_name = ?"
        )
        .bind(exe_name)
        .fetch_optional(&self.pool)
        .await?;

        if let Some(app) = existing {
            return Ok(app);
        }

        // Insert new
        let id = sqlx::query(
            "INSERT INTO applications (name, exe_name, category, subcategory)
             VALUES (?, ?, ?, ?)"
        )
        .bind(display_name)
        .bind(exe_name)
        .bind(category)
        .bind(subcategory)
        .execute(&self.pool)
        .await?
        .last_insert_rowid();

        let app: models::Application = sqlx::query_as(
            "SELECT id, name, exe_name, category, subcategory, icon_path,
                    is_hidden, user_override, created_at, updated_at
             FROM applications WHERE id = ?"
        )
        .bind(id)
        .fetch_one(&self.pool)
        .await?;

        Ok(app)
    }

    pub async fn get_all_applications(&self) -> Result<Vec<models::Application>, sqlx::Error> {
        let apps: Vec<models::Application> = sqlx::query_as(
            "SELECT id, name, exe_name, category, subcategory, icon_path,
                    is_hidden, user_override, created_at, updated_at
             FROM applications ORDER BY name"
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(apps)
    }

    pub async fn update_app_category(
        &self,
        app_id: i64,
        category: &str,
        subcategory: Option<&str>,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "UPDATE applications SET category = ?, subcategory = ?, user_override = 1,
             updated_at = datetime('now') WHERE id = ?"
        )
        .bind(category)
        .bind(subcategory)
        .bind(app_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn toggle_hidden(&self, app_id: i64) -> Result<(), sqlx::Error> {
        sqlx::query(
            "UPDATE applications SET is_hidden = NOT is_hidden,
             updated_at = datetime('now') WHERE id = ?"
        )
        .bind(app_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    // ─── Session CRUD ───

    pub async fn start_session(
        &self,
        application_id: i64,
        window_title: Option<&str>,
        start_time: &str,
    ) -> Result<i64, sqlx::Error> {
        // Check if we should store window titles
        let store_titles = self.get_setting("store_window_titles").await
            .unwrap_or_else(|_| "false".to_string());

        let title = if store_titles == "true" { window_title } else { None };

        let id = sqlx::query(
            "INSERT INTO sessions (application_id, window_title, start_time)
             VALUES (?, ?, ?)"
        )
        .bind(application_id)
        .bind(title)
        .bind(start_time)
        .execute(&self.pool)
        .await?
        .last_insert_rowid();

        Ok(id)
    }

    pub async fn end_session(
        &self,
        session_id: i64,
        end_time: &str,
        duration_seconds: i64,
    ) -> Result<(), sqlx::Error> {
        sqlx::query(
            "UPDATE sessions SET end_time = ?, duration_seconds = ? WHERE id = ?"
        )
        .bind(end_time)
        .bind(duration_seconds)
        .bind(session_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn get_sessions_for_date(
        &self,
        date: &str,
    ) -> Result<Vec<models::SessionWithApp>, sqlx::Error> {
        let sessions: Vec<models::SessionWithApp> = sqlx::query_as(
            "SELECT s.id, s.application_id, s.window_title, s.start_time, s.end_time,
                    s.duration_seconds, a.name as app_name, a.exe_name, a.category,
                    a.subcategory, a.icon_path
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) = ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             ORDER BY s.start_time ASC"
        )
        .bind(date)
        .fetch_all(&self.pool)
        .await?;

        Ok(sessions)
    }

    pub async fn search_sessions_by_query(
        &self,
        query: &str,
        start_date: Option<&str>,
        end_date: Option<&str>,
    ) -> Result<Vec<models::SessionWithApp>, sqlx::Error> {
        let pattern = format!("%{}%", query);
        let sessions: Vec<models::SessionWithApp> = sqlx::query_as(
            "SELECT s.id, s.application_id, s.window_title, s.start_time, s.end_time,
                    s.duration_seconds, a.name as app_name, a.exe_name, a.category,
                    a.subcategory, a.icon_path
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE (a.name LIKE ? OR a.exe_name LIKE ? OR s.window_title LIKE ?)
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             AND (? IS NULL OR date(s.start_time) >= ?)
             AND (? IS NULL OR date(s.start_time) <= ?)
             ORDER BY s.start_time DESC
             LIMIT 200"
        )
        .bind(&pattern).bind(&pattern).bind(&pattern)
        .bind(start_date).bind(start_date)
        .bind(end_date).bind(end_date)
        .fetch_all(&self.pool)
        .await?;

        Ok(sessions)
    }

    pub async fn get_active_session(&self) -> Result<Option<models::SessionWithApp>, sqlx::Error> {
        let session: Option<models::SessionWithApp> = sqlx::query_as(
            "SELECT s.id, s.application_id, s.window_title, s.start_time, s.end_time,
                    s.duration_seconds, a.name as app_name, a.exe_name, a.category,
                    a.subcategory, a.icon_path
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE s.end_time IS NULL
             ORDER BY s.start_time DESC LIMIT 1"
        )
        .fetch_optional(&self.pool)
        .await?;

        Ok(session)
    }

    // ─── Analytics Queries ───

    pub async fn get_category_totals_for_date(
        &self,
        date: &str,
    ) -> Result<Vec<models::CategoryTotal>, sqlx::Error> {
        let totals: Vec<models::CategoryTotal> = sqlx::query_as(
            "SELECT a.category, COALESCE(SUM(s.duration_seconds), 0) as total_seconds,
                    COUNT(s.id) as session_count
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) = ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY a.category
             ORDER BY total_seconds DESC"
        )
        .bind(date)
        .fetch_all(&self.pool)
        .await?;

        Ok(totals)
    }

    pub async fn get_category_totals_for_range(
        &self,
        start_date: &str,
        end_date: &str,
    ) -> Result<Vec<models::CategoryTotal>, sqlx::Error> {
        let totals: Vec<models::CategoryTotal> = sqlx::query_as(
            "SELECT a.category, COALESCE(SUM(s.duration_seconds), 0) as total_seconds,
                    COUNT(s.id) as session_count
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) >= ? AND date(s.start_time) <= ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY a.category
             ORDER BY total_seconds DESC"
        )
        .bind(start_date)
        .bind(end_date)
        .fetch_all(&self.pool)
        .await?;

        Ok(totals)
    }

    pub async fn get_top_apps_for_date(
        &self,
        date: &str,
        limit: i32,
    ) -> Result<Vec<models::AppUsage>, sqlx::Error> {
        let apps: Vec<models::AppUsage> = sqlx::query_as(
            "SELECT a.id, a.name, a.exe_name, a.category, a.icon_path,
                    COALESCE(SUM(s.duration_seconds), 0) as total_seconds,
                    COUNT(s.id) as session_count
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) = ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY a.id
             ORDER BY total_seconds DESC
             LIMIT ?"
        )
        .bind(date)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(apps)
    }

    pub async fn get_top_apps_for_range(
        &self,
        start_date: &str,
        end_date: &str,
        limit: i32,
    ) -> Result<Vec<models::AppUsage>, sqlx::Error> {
        let apps: Vec<models::AppUsage> = sqlx::query_as(
            "SELECT a.id, a.name, a.exe_name, a.category, a.icon_path,
                    COALESCE(SUM(s.duration_seconds), 0) as total_seconds,
                    COUNT(s.id) as session_count
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) >= ? AND date(s.start_time) <= ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY a.id
             ORDER BY total_seconds DESC
             LIMIT ?"
        )
        .bind(start_date)
        .bind(end_date)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(apps)
    }

    pub async fn get_longest_session_for_date(
        &self,
        date: &str,
    ) -> Result<Option<models::SessionWithApp>, sqlx::Error> {
        let session: Option<models::SessionWithApp> = sqlx::query_as(
            "SELECT s.id, s.application_id, s.window_title, s.start_time, s.end_time,
                    s.duration_seconds, a.name as app_name, a.exe_name, a.category,
                    a.subcategory, a.icon_path
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) = ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             ORDER BY s.duration_seconds DESC LIMIT 1"
        )
        .bind(date)
        .fetch_optional(&self.pool)
        .await?;

        Ok(session)
    }

    pub async fn get_hourly_distribution(
        &self,
        date: &str,
    ) -> Result<Vec<models::HourlyData>, sqlx::Error> {
        let data: Vec<models::HourlyData> = sqlx::query_as(
            "SELECT CAST(strftime('%H', s.start_time) AS INTEGER) as hour,
                    COALESCE(SUM(s.duration_seconds), 0) as total_seconds
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) = ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY hour
             ORDER BY hour"
        )
        .bind(date)
        .fetch_all(&self.pool)
        .await?;

        Ok(data)
    }

    pub async fn get_peak_hours_data(
        &self,
        days: i32,
    ) -> Result<Vec<models::HourlyData>, sqlx::Error> {
        let data: Vec<models::HourlyData> = sqlx::query_as(
            "SELECT CAST(strftime('%H', s.start_time) AS INTEGER) as hour,
                    COALESCE(SUM(s.duration_seconds), 0) as total_seconds
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) >= date('now', '-' || ? || ' days')
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY hour
             ORDER BY hour"
        )
        .bind(days)
        .fetch_all(&self.pool)
        .await?;

        Ok(data)
    }

    pub async fn get_longest_sessions_all(
        &self,
        limit: i32,
    ) -> Result<Vec<models::SessionWithApp>, sqlx::Error> {
        let sessions: Vec<models::SessionWithApp> = sqlx::query_as(
            "SELECT s.id, s.application_id, s.window_title, s.start_time, s.end_time,
                    s.duration_seconds, a.name as app_name, a.exe_name, a.category,
                    a.subcategory, a.icon_path
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             ORDER BY s.duration_seconds DESC
             LIMIT ?"
        )
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(sessions)
    }

    pub async fn get_heatmap_data(
        &self,
        year: i32,
    ) -> Result<Vec<models::HeatmapDay>, sqlx::Error> {
        let data: Vec<models::HeatmapDay> = sqlx::query_as(
            "SELECT date(s.start_time) as date,
                    COALESCE(SUM(s.duration_seconds), 0) as total_seconds
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE strftime('%Y', s.start_time) = ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY date(s.start_time)
             ORDER BY date ASC"
        )
        .bind(year.to_string())
        .fetch_all(&self.pool)
        .await?;

        Ok(data)
    }

    pub async fn get_category_averages(&self) -> Result<Vec<models::CategoryAvg>, sqlx::Error> {
        let data: Vec<models::CategoryAvg> = sqlx::query_as(
            "SELECT a.category,
                    AVG(s.duration_seconds) as avg_seconds,
                    COUNT(s.id) as session_count
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY a.category
             ORDER BY avg_seconds DESC"
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(data)
    }

    pub async fn get_daily_totals_for_range(
        &self,
        start_date: &str,
        end_date: &str,
    ) -> Result<Vec<models::DailyTotal>, sqlx::Error> {
        let data: Vec<models::DailyTotal> = sqlx::query_as(
            "SELECT date(s.start_time) as date,
                    COALESCE(SUM(s.duration_seconds), 0) as total_seconds
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE date(s.start_time) >= ? AND date(s.start_time) <= ?
             AND a.is_hidden = 0
             AND s.duration_seconds IS NOT NULL
             AND s.duration_seconds >= 2
             GROUP BY date(s.start_time)
             ORDER BY date ASC"
        )
        .bind(start_date)
        .bind(end_date)
        .fetch_all(&self.pool)
        .await?;

        Ok(data)
    }

    // ─── Settings ───

    pub async fn get_setting(&self, key: &str) -> Result<String, sqlx::Error> {
        let row: (String,) = sqlx::query_as(
            "SELECT value FROM settings WHERE key = ?"
        )
        .bind(key)
        .fetch_one(&self.pool)
        .await?;

        Ok(row.0)
    }

    pub async fn set_setting(&self, key: &str, value: &str) -> Result<(), sqlx::Error> {
        sqlx::query(
            "INSERT INTO settings (key, value) VALUES (?, ?)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value"
        )
        .bind(key)
        .bind(value)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    // ─── Export ───

    pub async fn get_all_sessions_for_export(
        &self,
    ) -> Result<Vec<models::SessionWithApp>, sqlx::Error> {
        let sessions: Vec<models::SessionWithApp> = sqlx::query_as(
            "SELECT s.id, s.application_id, s.window_title, s.start_time, s.end_time,
                    s.duration_seconds, a.name as app_name, a.exe_name, a.category,
                    a.subcategory, a.icon_path
             FROM sessions s
             JOIN applications a ON s.application_id = a.id
             WHERE s.duration_seconds IS NOT NULL
             ORDER BY s.start_time ASC"
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(sessions)
    }
}
