mod manifest;
use std::path::Path;

fn main() {
    let result = match std::env::args().nth(1).as_deref() {
        Some("validate") => manifest::validate(Path::new(".")),
        _ => Err("Usage: cargo xtask validate".into()),
    };
    if let Err(error) = result {
        eprintln!("Data gate: {error}");
        std::process::exit(1);
    }
}
