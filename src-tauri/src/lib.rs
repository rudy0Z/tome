use std::fs;
use std::path::{Component, Path, PathBuf};
use std::time::SystemTime;
use tauri::Manager;

// ─── Vault Config ────────────────────────────────────────────────────────────

/// Pick a sensible per-platform default vault location. Falls back to the
/// home directory if Documents is unavailable.
fn default_vault_path(app: &tauri::AppHandle) -> PathBuf {
    if let Ok(documents) = app.path().document_dir() {
        return documents.join("TomeVault");
    }

    if let Ok(home) = app.path().home_dir() {
        return home.join("TomeVault");
    }

    PathBuf::from("TomeVault")
}

fn vault_path(app: &tauri::AppHandle) -> PathBuf {
    let config_path = app
        .path()
        .app_data_dir()
        .ok()
        .map(|dir| dir.join("vault_path.txt"));

    if let Some(config_path) = config_path {
        if config_path.exists() {
            if let Ok(p) = fs::read_to_string(&config_path) {
                let trimmed = p.trim().to_string();
                if !trimmed.is_empty() {
                    return PathBuf::from(trimmed);
                }
            }
        }
    }

    default_vault_path(app)
}

// ─── Commands ─────────────────────────────────────────────────────────────────

#[tauri::command]
fn get_vault_path(app: tauri::AppHandle) -> String {
    vault_path(&app).to_string_lossy().to_string()
}

/// Returns true if the user has explicitly saved a vault path (vault_path.txt exists).
/// Used by the frontend to decide whether to show the first-run setup screen.
#[tauri::command]
fn has_vault_config(app: tauri::AppHandle) -> bool {
    app.path()
        .app_data_dir()
        .ok()
        .map(|dir| dir.join("vault_path.txt").exists())
        .unwrap_or(false)
}

#[tauri::command]
fn set_vault_path(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let config_path = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join("vault_path.txt");

    fs::create_dir_all(config_path.parent().unwrap()).map_err(|e| e.to_string())?;
    fs::write(&config_path, &path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn read_pdf(app: tauri::AppHandle, relative_path: String) -> Result<Vec<u8>, String> {
    let vault = vault_path(&app);
    let full = resolve_vault_relative_path(&vault, &relative_path)?;
    fs::read(&full).map_err(|e| format!("Cannot read PDF at {:?}: {}", full, e))
}

#[tauri::command]
fn get_pdf_file_path(app: tauri::AppHandle, relative_path: String) -> Result<String, String> {
    let vault = vault_path(&app);
    let full = resolve_vault_relative_path(&vault, &relative_path)?;
    if !full.exists() {
        return Err(format!("PDF does not exist at {:?}", full));
    }
    Ok(full.to_string_lossy().to_string())
}

#[tauri::command]
fn list_books(app: tauri::AppHandle) -> Result<Vec<serde_json::Value>, String> {
    let vault = vault_path(&app);
    let books_dir = vault.join("Books");
    if !books_dir.exists() {
        fs::create_dir_all(&books_dir).map_err(|e| e.to_string())?;
        return Ok(vec![]);
    }
    let mut books = Vec::new();
    collect_pdfs(&books_dir, &vault, &mut books)?;
    Ok(books)
}

fn collect_pdfs(
    dir: &Path,
    vault_root: &Path,
    out: &mut Vec<serde_json::Value>,
) -> Result<(), String> {
    let entries = fs::read_dir(dir).map_err(|e| e.to_string())?;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            collect_pdfs(&path, vault_root, out)?;
        } else if path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("pdf"))
            .unwrap_or(false)
        {
            let relative = path
                .strip_prefix(vault_root)
                .unwrap_or(&path)
                .to_string_lossy()
                .replace('\\', "/");

            let category = path
                .parent()
                .and_then(|p| p.file_name())
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default();

            let title = path
                .file_stem()
                .map(|n| n.to_string_lossy().to_string())
                .unwrap_or_default();

            let metadata = fs::metadata(&path).ok();
            let size = metadata.as_ref().map(|m| m.len()).unwrap_or(0);
            let modified = metadata
                .and_then(|m| m.modified().ok())
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);

            out.push(serde_json::json!({
                "relativePath": relative,
                "title": title,
                "category": category,
                "size": size,
                "modified": modified,
            }));
        }
    }
    Ok(())
}

#[tauri::command]
fn write_annotation(
    app: tauri::AppHandle,
    book_id: String,
    book_title: String,
    content: String,
) -> Result<(), String> {
    let target_dir = vault_path(&app).join("Annotations").join("Highlights");
    fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;
    let filename = format!("{}.md", sanitize_filename(&book_title));
    let file_path = target_dir.join(&filename);
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    log::info!("Wrote annotation for {} -> {:?}", book_id, file_path);
    Ok(())
}

#[tauri::command]
fn write_note(
    app: tauri::AppHandle,
    note_type: String,
    book_title: String,
    page: u32,
    content: String,
) -> Result<(), String> {
    let sub = match note_type.as_str() {
        "page" => "Page Notes",
        "concept" => "Concept Notes",
        "cat-mistake" => "Book Notes",
        "ceed-design" => "Book Notes",
        _ => "Page Notes",
    };
    let target_dir = vault_path(&app).join("Notes").join(sub);
    fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;

    let filename = format!("{} — P{}.md", sanitize_filename(&book_title), page);
    let file_path = target_dir.join(&filename);
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    Ok(())
}

#[tauri::command]
fn write_bookmarks(
    app: tauri::AppHandle,
    book_title: String,
    content: String,
) -> Result<(), String> {
    let target_dir = vault_path(&app).join("Annotations").join("Bookmarks");
    fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;
    let filename = format!("{}.md", sanitize_filename(&book_title));
    let file_path = target_dir.join(&filename);
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    Ok(())
}

#[tauri::command]
fn write_metadata(app: tauri::AppHandle, content: String) -> Result<(), String> {
    let file_path = vault_path(&app).join("tome_meta.json");
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    Ok(())
}

#[tauri::command]
fn read_metadata(app: tauri::AppHandle) -> Result<String, String> {
    let file_path = vault_path(&app).join("tome_meta.json");
    if !file_path.exists() {
        return Ok("{}".to_string());
    }
    fs::read_to_string(&file_path).map_err(|e| e.to_string())
}

#[tauri::command]
fn write_annotations(app: tauri::AppHandle, content: String) -> Result<(), String> {
    let file_path = vault_path(&app).join("tome_annotations.json");
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    Ok(())
}

#[tauri::command]
fn read_annotations(app: tauri::AppHandle) -> Result<String, String> {
    let file_path = vault_path(&app).join("tome_annotations.json");
    if !file_path.exists() {
        return Ok("{}".to_string());
    }
    fs::read_to_string(&file_path).map_err(|e| e.to_string())
}

/// Returns (mtime in seconds, size in bytes) for the annotations sidecar.
/// The UI uses this to detect external edits between writes.
#[tauri::command]
fn stat_annotations(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let file_path = vault_path(&app).join("tome_annotations.json");
    if !file_path.exists() {
        return Ok(serde_json::json!({ "exists": false, "mtime": 0, "size": 0 }));
    }
    let metadata = fs::metadata(&file_path).map_err(|e| e.to_string())?;
    let mtime = metadata
        .modified()
        .ok()
        .and_then(|t| t.duration_since(SystemTime::UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);
    Ok(serde_json::json!({
        "exists": true,
        "mtime": mtime,
        "size": metadata.len(),
    }))
}

#[tauri::command]
fn write_ocr_extract(
    app: tauri::AppHandle,
    book_title: String,
    page: u32,
    content: String,
) -> Result<(), String> {
    let target_dir = vault_path(&app)
        .join("Notes")
        .join("OCR Extracts")
        .join(sanitize_filename(&book_title));
    fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;
    let file_path = target_dir.join(format!("Page {}.md", page));
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    Ok(())
}

/// Write one NotebookLM-ready Markdown file under `<vault>/NotebookLM/<book>/<book>.md`.
#[tauri::command]
fn write_notebooklm_export(
    app: tauri::AppHandle,
    folder: String,
    filename: String,
    content: String,
) -> Result<String, String> {
    let target_dir = vault_path(&app)
        .join("NotebookLM")
        .join(sanitize_filename(&folder));
    fs::create_dir_all(&target_dir).map_err(|e| e.to_string())?;
    let file_path = target_dir.join(sanitize_filename(&filename));
    fs::write(&file_path, &content).map_err(|e| format!("Write failed: {}", e))?;
    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
async fn pick_vault_folder(app: tauri::AppHandle) -> Result<String, String> {
    use tauri_plugin_dialog::DialogExt;
    let folder = app
        .dialog()
        .file()
        .set_title("Select your vault folder")
        .blocking_pick_folder();

    match folder {
        Some(path) => Ok(path.to_string()),
        None => Err("No folder selected".to_string()),
    }
}

#[tauri::command]
async fn import_pdf(app: tauri::AppHandle, target_category: String) -> Result<String, String> {
    use tauri_plugin_dialog::DialogExt;

    let file = app
        .dialog()
        .file()
        .add_filter("PDF Documents", &["pdf"])
        .set_title("Import PDF to Vault")
        .blocking_pick_file();

    if let Some(path) = file {
        let path_str = path.to_string();
        let source_path = Path::new(&path_str);
        validate_pdf_source(source_path)?;

        let file_name = source_path
            .file_name()
            .ok_or("Invalid file name")?
            .to_string_lossy()
            .to_string();

        let category_dir = vault_path(&app).join("Books").join(&target_category);
        fs::create_dir_all(&category_dir).map_err(|e| e.to_string())?;

        let dest_path = unique_pdf_destination(&category_dir, &file_name);

        fs::copy(source_path, &dest_path).map_err(|e| format!("Failed to copy PDF: {}", e))?;
        verify_pdf_copy(source_path, &dest_path)?;

        let relative_path = dest_path
            .strip_prefix(vault_path(&app))
            .unwrap_or(&dest_path)
            .to_string_lossy()
            .replace('\\', "/");

        Ok(relative_path)
    } else {
        Err("No file selected".to_string())
    }
}

#[tauri::command]
fn rename_pdf(app: tauri::AppHandle, old_relative_path: String, new_title: String) -> Result<String, String> {
    let vault = vault_path(&app);
    let source_path = vault.join(&old_relative_path);

    if !source_path.exists() {
        return Err("Original file does not exist".to_string());
    }

    let parent = source_path.parent().ok_or("Invalid path")?;
    let new_filename = format!("{}.pdf", sanitize_filename(&new_title));
    let dest_path = parent.join(&new_filename);

    fs::rename(&source_path, &dest_path).map_err(|e| format!("Rename failed: {}", e))?;

    let relative_path = dest_path
        .strip_prefix(vault)
        .unwrap_or(&dest_path)
        .to_string_lossy()
        .replace('\\', "/");

    Ok(relative_path)
}

/// Reveal a vault folder (or generated NotebookLM bundle) in the OS file explorer.
#[tauri::command]
fn reveal_in_os(app: tauri::AppHandle, relative: String) -> Result<(), String> {
    let target = if relative.is_empty() {
        vault_path(&app)
    } else {
        vault_path(&app).join(relative.replace('/', std::path::MAIN_SEPARATOR_STR))
    };
    if !target.exists() {
        return Err("Path does not exist".into());
    }
    open_in_explorer(&target).map_err(|e| e.to_string())
}

#[cfg(target_os = "windows")]
fn open_in_explorer(path: &Path) -> Result<(), std::io::Error> {
    std::process::Command::new("explorer")
        .arg(path.as_os_str())
        .spawn()
        .map(|_| ())
}

#[cfg(target_os = "macos")]
fn open_in_explorer(path: &Path) -> Result<(), std::io::Error> {
    std::process::Command::new("open")
        .arg(path.as_os_str())
        .spawn()
        .map(|_| ())
}

#[cfg(all(unix, not(target_os = "macos")))]
fn open_in_explorer(path: &Path) -> Result<(), std::io::Error> {
    std::process::Command::new("xdg-open")
        .arg(path.as_os_str())
        .spawn()
        .map(|_| ())
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

fn sanitize_filename(name: &str) -> String {
    name.chars()
        .map(|c| if c.is_alphanumeric() || c == '-' || c == '_' || c == ' ' || c == '.' || c == '—' { c } else { '_' })
        .collect::<String>()
        .trim()
        .to_string()
}

fn validate_pdf_source(path: &Path) -> Result<(), String> {
    let is_pdf = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.eq_ignore_ascii_case("pdf"))
        .unwrap_or(false);

    if is_pdf {
        Ok(())
    } else {
        Err("Selected file is not a PDF".to_string())
    }
}

fn unique_pdf_destination(dir: &Path, file_name: &str) -> PathBuf {
    unique_pdf_destination_with(dir, file_name, |path| path.exists())
}

fn unique_pdf_destination_with<F>(dir: &Path, file_name: &str, exists: F) -> PathBuf
where
    F: Fn(&Path) -> bool,
{
    let base = Path::new(file_name);
    let stem = base
        .file_stem()
        .map(|s| s.to_string_lossy().to_string())
        .filter(|s| !s.trim().is_empty())
        .unwrap_or_else(|| "document".to_string());
    let extension = base
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("pdf");

    let first = dir.join(format!("{}.{}", stem, extension));
    if !exists(&first) {
        return first;
    }

    for index in 2.. {
        let candidate = dir.join(format!("{}-{}.{}", stem, index, extension));
        if !exists(&candidate) {
            return candidate;
        }
    }

    unreachable!("infinite duplicate filename loop should always return");
}

fn verify_pdf_copy(source: &Path, destination: &Path) -> Result<(), String> {
    if !destination.exists() {
        return Err("Copied PDF was not created".to_string());
    }

    let source_size = fs::metadata(source).map_err(|e| e.to_string())?.len();
    let destination_size = fs::metadata(destination).map_err(|e| e.to_string())?.len();
    if source_size != destination_size {
        return Err(format!(
            "Copied PDF size mismatch: source {} bytes, destination {} bytes",
            source_size, destination_size
        ));
    }

    Ok(())
}

fn resolve_vault_relative_path(vault_root: &Path, relative_path: &str) -> Result<PathBuf, String> {
    let requested = Path::new(relative_path);
    let mut clean = PathBuf::new();

    for component in requested.components() {
        match component {
            Component::Normal(part) => clean.push(part),
            Component::CurDir => {}
            Component::ParentDir | Component::RootDir | Component::Prefix(_) => {
                return Err("Invalid vault-relative path".to_string());
            }
        }
    }

    if clean.as_os_str().is_empty() {
        return Err("Missing PDF path".to_string());
    }

    Ok(vault_root.join(clean))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_pdf_paths_inside_vault() {
        let vault = Path::new(r"D:\Vault");
        let resolved = resolve_vault_relative_path(vault, "Books/CAT/example.pdf").unwrap();
        assert_eq!(resolved, vault.join("Books").join("CAT").join("example.pdf"));
    }

    #[test]
    fn rejects_paths_that_escape_vault() {
        let vault = Path::new(r"D:\Vault");
        assert!(resolve_vault_relative_path(vault, "../secret.pdf").is_err());
        assert!(resolve_vault_relative_path(vault, "Books/../../secret.pdf").is_err());
        assert!(resolve_vault_relative_path(vault, r"C:\Windows\secret.pdf").is_err());
    }

    #[test]
    fn rejects_non_pdf_import_sources() {
        assert!(validate_pdf_source(Path::new("notes.txt")).is_err());
        assert!(validate_pdf_source(Path::new("book.PDF")).is_ok());
    }

    #[test]
    fn chooses_deterministic_duplicate_pdf_name() {
        let existing = vec![
            PathBuf::from(r"D:\Vault\Books\CAT\book.pdf"),
            PathBuf::from(r"D:\Vault\Books\CAT\book-2.pdf"),
        ];
        let target = unique_pdf_destination_with(
            Path::new(r"D:\Vault\Books\CAT"),
            "book.pdf",
            |path| existing.contains(&path.to_path_buf()),
        );
        assert_eq!(target, PathBuf::from(r"D:\Vault\Books\CAT\book-3.pdf"));
    }
}

// ─── App entry ────────────────────────────────────────────────────────────────

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::new().build())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            get_vault_path,
            set_vault_path,
            has_vault_config,
            read_pdf,
            get_pdf_file_path,
            list_books,
            write_annotation,
            write_note,
            write_bookmarks,
            write_metadata,
            read_metadata,
            write_annotations,
            read_annotations,
            stat_annotations,
            write_ocr_extract,
            write_notebooklm_export,
            pick_vault_folder,
            import_pdf,
            rename_pdf,
            reveal_in_os,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tome Reader");
}
