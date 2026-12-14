/// Reads a text file for the editor. Errors (missing file, not UTF-8) go back to the UI as text.
#[tauri::command]
fn read_file(path: String) -> Result<String, String> {
    std::fs::read_to_string(path).map_err(|e| e.to_string())
}

/// Writes the editor's text to disk, replacing the file.
#[tauri::command]
fn write_file(path: String, contents: String) -> Result<(), String> {
    std::fs::write(path, contents).map_err(|e| e.to_string())
}

/// Creates an empty file, and any folders missing on the way (like VS Code's "a/b/c.ts").
/// Fails rather than overwrite a file that already exists.
#[tauri::command]
fn create_file(path: String) -> Result<(), String> {
    if let Some(parent) = std::path::Path::new(&path).parent() {
        std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    std::fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(path)
        .map(|_| ())
        .map_err(|e| match e.kind() {
            std::io::ErrorKind::AlreadyExists => "There's already a file with that name.".into(),
            _ => e.to_string(),
        })
}

/// Moves a file or folder to the Trash, so a mistaken delete can be put back.
#[tauri::command]
fn move_to_trash(path: String) -> Result<(), String> {
    trash::delete(&path).map_err(|e| e.to_string())
}

/// Names the Explorer never shows (the same defaults as VS Code's files.exclude).
const HIDDEN: &[&str] = &[".git", ".svn", ".hg", ".DS_Store", "Thumbs.db"];

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct DirEntry {
    name: String,
    path: String,
    is_dir: bool,
}

/// One level of a folder for the Explorer: folders first, then files, A to Z ignoring case.
#[tauri::command]
fn list_dir(path: String) -> Result<Vec<DirEntry>, String> {
    let mut entries: Vec<DirEntry> = std::fs::read_dir(&path)
        .map_err(|e| e.to_string())?
        .filter_map(Result::ok)
        .map(|e| DirEntry {
            name: e.file_name().to_string_lossy().into_owned(),
            // is_dir() follows symlinks, so a link to a folder opens like a folder.
            is_dir: e.path().is_dir(),
            path: e.path().to_string_lossy().into_owned(),
        })
        .filter(|e| !HIDDEN.contains(&e.name.as_str()))
        .collect();
    entries.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(entries)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![read_file, write_file, list_dir, create_file, move_to_trash])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
