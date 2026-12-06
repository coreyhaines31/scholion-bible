use bible_core::search::{SearchEngine, SearchOptions};
use std::{fs, time::Instant};

fn main() -> Result<(), String> {
    let input = fs::read_to_string("data/packs/search/bsb.json").map_err(|e| e.to_string())?;
    let start = Instant::now();
    let engine = SearchEngine::from_json(&input)?;
    let load_ms = start.elapsed().as_secs_f64() * 1000.0;
    let mut results = Vec::new();
    for query in [
        "light",
        "\"in the beginning\"",
        "love -world book:john",
        "G3056",
        "H7225",
        "lemma:λόγος",
    ] {
        let mut durations = Vec::new();
        let mut total = 0;
        for _ in 0..100 {
            let start = Instant::now();
            let page = engine.search(query, SearchOptions::default())?;
            durations.push(start.elapsed().as_secs_f64() * 1000.0);
            total = page.total;
        }
        durations.sort_by(f64::total_cmp);
        results.push(serde_json::json!({"query": query, "total": total, "p50Ms": durations[50], "p95Ms": durations[95]}));
        if query == "G3056" && total != 318 {
            return Err("Strong's search lost canonical occurrences".into());
        }
    }
    let report = serde_json::json!({"environment": "native release binary on Corey's Mac; not a browser/WASM measurement", "corpus": "BSB · 31,102 canonical positions", "iterationsPerQuery": 100, "loadMs": load_ms, "results": results});
    fs::create_dir_all("data/reports").map_err(|e| e.to_string())?;
    fs::write(
        "data/reports/search-native-benchmark.json",
        serde_json::to_string_pretty(&report).map_err(|e| e.to_string())?,
    )
    .map_err(|e| e.to_string())?;
    println!(
        "{}",
        serde_json::to_string_pretty(&report).map_err(|e| e.to_string())?
    );
    Ok(())
}
