mod fetch;
mod manifest;
use std::path::Path;

fn main() {
    let result = match std::env::args().nth(1).as_deref() {
        Some("validate") => manifest::validate(Path::new(".")),
        Some("fetch") => fetch::run(Path::new("."), std::env::args().nth(2).as_deref()),
        _ => Err("Usage: cargo xtask validate | fetch [source-id]".into()),
    };
    if let Err(error) = result {
        eprintln!("Data gate: {error}");
        std::process::exit(1);
    }
}
