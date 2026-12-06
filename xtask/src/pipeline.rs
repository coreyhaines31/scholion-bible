use std::{path::Path, process::Command};

pub fn import(kind: &str, source: &str) -> Result<(), String> {
    let (script, extra) = match kind {
        "translations" => ("translations.py", None),
        "language" => ("language.py", None),
        "lexicon" => ("lexicon.py", None),
        "crossrefs" => ("study.py", Some("crossrefs")),
        "commentary" => ("study.py", Some("commentary")),
        "places" => ("places.py", None),
        "art" => ("art.py", None),
        _ => return Err("Unknown import kind: translations, language, lexicon, crossrefs, commentary, places, art".into()),
    };
    let mut command = Command::new("python3");
    command
        .arg(format!("scripts/importers/{script}"))
        .arg(source);
    if let Some(extra) = extra {
        command.arg(extra);
    }
    let status = command.status().map_err(|e| e.to_string())?;
    if !status.success() {
        return Err(format!(
            "{kind} import failed; existing source errors must be resolved"
        ));
    }
    super::manifest::validate(Path::new("."))
}

pub fn native(output: &str) -> Result<(), String> {
    super::manifest::validate(Path::new("."))?;
    let status = Command::new("python3")
        .args([
            "scripts/build_native_pack.py",
            "--web-pack-root",
            "data/packs",
            "--output",
            output,
        ])
        .status()
        .map_err(|e| e.to_string())?;
    if !status.success() {
        return Err("Native pack build failed".into());
    }
    Ok(())
}
