pub mod rules;

use crate::database::Database;

pub struct ClassificationEngine;

impl ClassificationEngine {
    /// Classify an exe_name into a category. Checks user overrides first, then builtins.
    pub async fn classify(db: &Database, exe_name: &str) -> (String, Option<String>) {
        let lower = exe_name.to_lowercase();

        // Check database for user overrides first
        if let Ok(apps) = db.get_all_applications().await {
            for app in &apps {
                if app.exe_name.to_lowercase() == lower && app.user_override {
                    return (app.category.clone(), app.subcategory.clone());
                }
            }
        }

        // Check built-in rules
        for (identifier, category, subcategory) in rules::BUILTIN_RULES {
            if identifier.to_lowercase() == lower {
                return (category.to_string(), subcategory.map(|s| s.to_string()));
            }
        }

        // Default to unknown
        ("unknown".to_string(), None)
    }

    /// Generate a display name from an exe name
    pub fn display_name_from_exe(exe_name: &str) -> String {
        let name = exe_name
            .trim_end_matches(".exe")
            .trim_end_matches(".EXE");

        // Split on common separators and capitalize
        let parts: Vec<&str> = name.split(|c: char| c == '_' || c == '-').collect();
        if parts.len() > 1 {
            parts
                .iter()
                .map(|p| {
                    let mut chars = p.chars();
                    match chars.next() {
                        None => String::new(),
                        Some(c) => c.to_uppercase().to_string() + chars.as_str(),
                    }
                })
                .collect::<Vec<_>>()
                .join(" ")
        } else {
            // Capitalize first letter
            let mut chars = name.chars();
            match chars.next() {
                None => String::new(),
                Some(c) => c.to_uppercase().to_string() + chars.as_str(),
            }
        }
    }
}
