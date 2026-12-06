mod fetch;
mod manifest;
mod pipeline;
use std::path::Path;

fn main() {
    let result = match std::env::args().nth(1).as_deref() {
        Some("validate") => manifest::validate(Path::new(".")),
        Some("fetch") => fetch::run(Path::new("."), std::env::args().nth(2).as_deref()),
        Some("import") => match (std::env::args().nth(2), std::env::args().nth(3)) {
            (Some(kind), Some(source)) => pipeline::import(&kind, &source),
            _ => Err("Usage: cargo xtask import <kind> <source-pack-directory>".into()),
        },
        Some("native-pack") => pipeline::native(std::env::args().nth(2).as_deref().unwrap_or(".data-cache/native/scholion-v1.sqlite")),
        Some("pack") => manifest::validate(Path::new(".")).and_then(|()| {
            let status = std::process::Command::new("node")
                .args([
                    "--experimental-strip-types",
                    "apps/web/scripts/prepare-data.ts",
                ])
                .status()
                .map_err(|e| e.to_string());
            match status {
                Ok(status) if status.success() => manifest::validate(Path::new(".")),
                Ok(_) => Err("Web pack preparation failed".into()),
                Err(error) => Err(error),
            }
        }),
        _ => Err("Usage: cargo xtask validate | fetch [source-id] | import <kind> <directory> | pack | native-pack [output]".into()),
    };
    if let Err(error) = result {
        eprintln!("Data gate: {error}");
        std::process::exit(1);
    }
}
