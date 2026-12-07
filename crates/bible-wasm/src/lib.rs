use wasm_bindgen::prelude::*;

fn error(value: String) -> JsError {
    JsError::new(&value)
}

#[wasm_bindgen]
pub fn pack_version() -> u32 {
    bible_core::PACK_VERSION
}

#[wasm_bindgen]
pub fn parse_reference(input: &str) -> Result<String, JsError> {
    serde_json::to_string(&bible_core::reference::parse(input).map_err(error)?)
        .map_err(|e| error(e.to_string()))
}

#[wasm_bindgen]
pub fn chapter_index(book: u8, chapter: u16) -> Result<u16, JsError> {
    bible_core::canon::chapter_index(book, chapter)
        .map(|value| value as u16)
        .ok_or_else(|| JsError::new("Invalid canonical chapter"))
}

#[wasm_bindgen]
pub fn validate_chapter(input: &str) -> Result<bool, JsError> {
    bible_core::chapter::Chapter::from_json(input)
        .map(|_| true)
        .map_err(error)
}

#[wasm_bindgen]
pub fn align_chapters(primary: &str, comparison: &str) -> Result<String, JsError> {
    let primary = bible_core::chapter::Chapter::from_json(primary).map_err(error)?;
    let comparison = bible_core::chapter::Chapter::from_json(comparison).map_err(error)?;
    serde_json::to_string(&bible_core::chapter::align(&primary, &comparison).map_err(error)?)
        .map_err(|e| error(e.to_string()))
}

#[wasm_bindgen]
pub struct SearchEngine {
    inner: bible_core::search::SearchEngine,
}

#[wasm_bindgen]
impl SearchEngine {
    #[wasm_bindgen(constructor)]
    pub fn new(corpus: &str) -> Result<SearchEngine, JsError> {
        Ok(Self {
            inner: bible_core::search::SearchEngine::from_json(corpus).map_err(error)?,
        })
    }

    pub fn search(&self, query: &str, options: &str) -> Result<String, JsError> {
        let options = serde_json::from_str(options).map_err(|e| error(e.to_string()))?;
        serde_json::to_string(&self.inner.search(query, options).map_err(error)?)
            .map_err(|e| error(e.to_string()))
    }
}

#[wasm_bindgen]
pub fn plan_days(input: &str) -> Result<String, JsError> {
    let spec: bible_core::plans::PlanSpec =
        serde_json::from_str(input).map_err(|e| error(e.to_string()))?;
    serde_json::to_string(&spec.days().map_err(error)?).map_err(|e| error(e.to_string()))
}

#[wasm_bindgen]
pub fn plan_share(input: &str) -> Result<String, JsError> {
    let spec: bible_core::plans::PlanSpec =
        serde_json::from_str(input).map_err(|e| error(e.to_string()))?;
    spec.encode().map_err(error)
}

#[wasm_bindgen]
pub fn plan_import(input: &str) -> Result<String, JsError> {
    serde_json::to_string(&bible_core::plans::decode(input).map_err(error)?)
        .map_err(|e| error(e.to_string()))
}

#[wasm_bindgen]
pub fn plan_catch_up(input: &str, completed: &str, today: &str) -> Result<String, JsError> {
    let spec: bible_core::plans::PlanSpec =
        serde_json::from_str(input).map_err(|e| error(e.to_string()))?;
    let completed: Vec<u16> = serde_json::from_str(completed).map_err(|e| error(e.to_string()))?;
    serde_json::to_string(&bible_core::plans::catch_up(&spec, &completed, today).map_err(error)?)
        .map_err(|e| error(e.to_string()))
}
