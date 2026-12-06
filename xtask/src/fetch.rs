use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{fs, path::Path, process::Command};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Remote {
    id: String,
    url: String,
    path: String,
    sha256: String,
}

fn check_hash(id: &str, bytes: &[u8], expected: &str) -> Result<(), String> {
    let actual = format!("{:x}", Sha256::digest(bytes));
    if actual != expected.to_ascii_lowercase() {
        return Err(format!(
            "{id}: expected SHA-256 {expected}, received {actual}; recheck the source edition and license before updating the pin"
        ));
    }
    Ok(())
}

pub fn run(root: &Path, selected: Option<&str>) -> Result<(), String> {
    let bytes = fs::read(root.join("data/sources.lock.json")).map_err(|e| e.to_string())?;
    let sources: Vec<Remote> = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
    if selected.is_some_and(|id| !sources.iter().any(|source| source.id == id)) {
        return Err("Unknown pinned source ID".into());
    }
    for source in sources
        .iter()
        .filter(|source| selected.is_none_or(|id| id == source.id))
    {
        if !source.url.starts_with("https://")
            || !super::manifest::safe_path(&source.path)
            || !source.path.starts_with("data/raw/")
        {
            return Err(format!(
                "{}: HTTPS URL and data/raw path required",
                source.id
            ));
        }
        let path = root.join(&source.path);
        if let Ok(bytes) = fs::read(&path) {
            if check_hash(&source.id, &bytes, &source.sha256).is_ok() {
                println!("Verified cached {}", source.id);
                continue;
            }
        }
        let result = Command::new("curl")
            .args([
                "--proto",
                "=https",
                "--tlsv1.2",
                "--fail",
                "--location",
                "--silent",
                "--show-error",
                "--max-time",
                "300",
                &source.url,
            ])
            .output()
            .map_err(|e| e.to_string())?;
        if !result.status.success() {
            return Err(format!(
                "{} fetch failed: {}",
                source.id,
                String::from_utf8_lossy(&result.stderr)
            ));
        }
        check_hash(&source.id, &result.stdout, &source.sha256)?;
        fs::create_dir_all(path.parent().ok_or("Invalid download path")?)
            .map_err(|e| e.to_string())?;
        fs::write(&path, &result.stdout).map_err(|e| e.to_string())?;
        println!("Fetched {} ({} bytes)", source.id, result.stdout.len());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_changed_bytes_with_actionable_error() {
        let expected = format!("{:x}", Sha256::digest(b"approved source"));
        assert!(check_hash("source", b"approved source", &expected).is_ok());
        let error = check_hash("source", b"changed edition", &expected).unwrap_err();
        assert!(error.contains("recheck the source edition and license"));
        assert!(error.contains(&expected));
    }
}
