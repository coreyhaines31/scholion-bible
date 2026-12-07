use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{
    collections::HashSet,
    fs,
    path::{Component, Path},
};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    pub version: u32,
    pub shipped_roots: Vec<String>,
    pub sources: Vec<Source>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Source {
    pub id: String,
    pub title: String,
    pub license: String,
    pub url: String,
    pub attribution: String,
    pub fetched_at: String,
    pub files: Vec<Asset>,
    pub processing: Option<String>,
    pub source_wording_sha256: Option<String>,
    pub wording_sha256: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct Asset {
    pub path: String,
    pub sha256: String,
}

pub fn safe_path(value: &str) -> bool {
    !value.is_empty()
        && Path::new(value)
            .components()
            .all(|c| matches!(c, Component::Normal(_)))
}

pub fn check_source(source: &Source) -> Result<(), String> {
    let allowed = [
        "Public Domain",
        "CC0-1.0",
        "CC-BY-4.0",
        "CC-BY-SA-3.0",
        "CC-BY-SA-4.0",
        "ODbL-1.0",
        "OFL-1.1",
    ];
    let unchanged_nd = source.license == "CC-BY-ND-4.0"
        && source.processing.as_deref() == Some("format-only")
        && source.source_wording_sha256 == source.wording_sha256
        && source
            .wording_sha256
            .as_ref()
            .is_some_and(|hash| hash.len() == 64 && hash.bytes().all(|c| c.is_ascii_hexdigit()));
    if !allowed.contains(&source.license.as_str()) && !unchanged_nd {
        return Err(format!(
            "{} has an unapproved license: {}",
            source.id, source.license
        ));
    }
    if [
        &source.id,
        &source.title,
        &source.url,
        &source.attribution,
        &source.fetched_at,
    ]
    .iter()
    .any(|v| v.trim().is_empty())
    {
        return Err(format!("{} is missing source metadata", source.id));
    }
    if !source.url.starts_with("https://") || source.files.is_empty() {
        return Err(format!("{} requires an HTTPS source and files", source.id));
    }
    for file in &source.files {
        if !safe_path(&file.path)
            || file.sha256.len() != 64
            || !file.sha256.bytes().all(|c| c.is_ascii_hexdigit())
        {
            return Err(format!("{} has an invalid path or SHA-256", source.id));
        }
    }
    Ok(())
}

fn walk(path: &Path, files: &mut Vec<std::path::PathBuf>) -> Result<(), String> {
    if !path.exists() {
        return Ok(());
    }
    for entry in fs::read_dir(path).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let kind = entry.file_type().map_err(|e| e.to_string())?;
        if kind.is_symlink() {
            return Err(format!(
                "Shipped data cannot be a symlink: {}",
                entry.path().display()
            ));
        }
        if kind.is_dir() {
            walk(&entry.path(), files)?;
        } else {
            files.push(entry.path());
        }
    }
    Ok(())
}

pub fn validate(root: &Path) -> Result<(), String> {
    let bytes = fs::read(root.join("data/sources.json")).map_err(|e| e.to_string())?;
    let manifest: Manifest = serde_json::from_slice(&bytes).map_err(|e| e.to_string())?;
    if manifest.version != 1 {
        return Err("Unsupported source manifest version".into());
    }
    let mut declared = HashSet::new();
    let mut ids = HashSet::new();
    for source in &manifest.sources {
        check_source(source)?;
        if !ids.insert(&source.id) {
            return Err(format!("Duplicate source ID: {}", source.id));
        }
        for asset in &source.files {
            declared.insert(asset.path.clone());
            let bytes =
                fs::read(root.join(&asset.path)).map_err(|e| format!("{}: {e}", asset.path))?;
            let hash = format!("{:x}", Sha256::digest(&bytes));
            if hash != asset.sha256.to_lowercase() {
                return Err(format!("Checksum mismatch: {}", asset.path));
            }
        }
    }
    for directory in &manifest.shipped_roots {
        if !safe_path(directory) {
            return Err(format!("Invalid shipped root: {directory}"));
        }
        let mut files = Vec::new();
        walk(&root.join(directory), &mut files)?;
        for file in files {
            let relative = file
                .strip_prefix(root)
                .map_err(|e| e.to_string())?
                .to_string_lossy()
                .to_string();
            if !declared.contains(&relative) {
                return Err(format!("Missing source entry for {relative}"));
            }
        }
    }
    println!(
        "License gate passed: {} sources, {} files",
        ids.len(),
        declared.len()
    );
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn example() -> Source {
        Source {
            id: "example".into(),
            title: "Example".into(),
            license: "CC-BY-4.0".into(),
            url: "https://example.org/source".into(),
            attribution: "Example author".into(),
            fetched_at: "2026-12-06".into(),
            files: vec![Asset {
                path: "data/packs/example.json".into(),
                sha256: "a".repeat(64),
            }],
            processing: None,
            source_wording_sha256: None,
            wording_sha256: None,
        }
    }
    #[test]
    fn rejects_noncommercial_and_unknown_licenses() {
        for license in ["CC-BY-NC-4.0", "API.Bible", "", "Copyrighted"] {
            let mut source = example();
            source.license = license.into();
            assert!(check_source(&source).is_err());
        }
    }
    #[test]
    fn requires_attribution_and_hashes() {
        let mut source = example();
        source.attribution.clear();
        assert!(check_source(&source).is_err());
        let mut source = example();
        source.files[0].sha256.clear();
        assert!(check_source(&source).is_err());
    }
    #[test]
    fn nd_requires_unchanged_wording_and_format_only_processing() {
        let mut source = example();
        source.license = "CC-BY-ND-4.0".into();
        assert!(check_source(&source).is_err());
        source.processing = Some("format-only".into());
        source.source_wording_sha256 = Some("a".repeat(64));
        source.wording_sha256 = Some("a".repeat(64));
        assert!(check_source(&source).is_ok());
        source.wording_sha256 = Some("b".repeat(64));
        assert!(check_source(&source).is_err());
    }
    #[test]
    fn rejects_paths_outside_the_collection() {
        assert!(!safe_path("../copyrighted.txt"));
        assert!(!safe_path("/etc/passwd"));
        assert!(safe_path("data/packs/bsb.json"));
    }
    #[test]
    fn rejects_uncredited_files_at_the_build_gate() {
        let root = std::env::temp_dir().join(format!("scholion-gate-{}", std::process::id()));
        fs::create_dir_all(root.join("data/packs")).unwrap();
        fs::write(
            root.join("data/sources.json"),
            r#"{"version":1,"shippedRoots":["data/packs"],"sources":[]}"#,
        )
        .unwrap();
        fs::write(root.join("data/packs/uncredited.json"), "{}").unwrap();
        assert!(
            validate(&root)
                .unwrap_err()
                .contains("Missing source entry")
        );
        fs::remove_file(root.join("data/packs/uncredited.json")).unwrap();
        fs::remove_file(root.join("data/sources.json")).unwrap();
        fs::remove_dir(root.join("data/packs")).unwrap();
        fs::remove_dir(root.join("data")).unwrap();
        fs::remove_dir(root).unwrap();
    }
}
