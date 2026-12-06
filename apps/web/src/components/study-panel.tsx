"use client";
import { useRef, useEffect, useState } from "react";
import { X } from "lucide-react";
import { VisualStudy } from "./visual-study";
import { PassageStudy } from "./passage-study";
import { WordStudy } from "./word-study";
import type { LanguageChapter, PackedToken } from "@/lib/model";
import morphology from "../../../../data/packs/language/morphology.json";

export type Selection = { verse: number; token: PackedToken };
export function StudyPanel({ book, chapter, reference, language, selected, onSelect, onClose }: { book: string; chapter: number; reference: string; language: LanguageChapter; selected: Selection; onSelect: (value: Selection) => void; onClose: () => void }) {
  const [tab, setTab] = useState<"word" | "references" | "commentary" | "places" | "art">("word");
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus({ preventScroll: true }); }, []);
  const tokens = language.verses.find(verse => verse.verse === selected.verse)?.tokens ?? [];
  return <aside className="study-panel" aria-label="Passage study panel" onKeyDown={event => { if (event.key === "Escape") onClose(); }}><div className="panel-header"><div className="panel-heading"><p className="eyebrow">{reference}:{selected.verse}</p><button ref={close} className="icon-button" aria-label="Close study panel" onClick={onClose}><X size={20}/></button></div><div className="study-tabs" aria-label="Study tools">{(["word", "references", "commentary", "places", "art"] as const).map(value => <button key={value} aria-pressed={tab === value} onClick={() => setTab(value)}>{value === "word" ? "Word" : value === "references" ? "References" : value === "commentary" ? "Commentary" : value === "places" ? "Places" : "Art"}</button>)}</div><label className="panel-verse-select">Verse <select aria-label="Study verse" value={selected.verse} onChange={event => { const verse = language.verses.find(row => row.verse === Number(event.target.value)); if (verse?.tokens[0]) onSelect({ verse: verse.verse, token: verse.tokens[0] }); }}>{language.verses.filter(verse => verse.tokens.length > 0).map(verse => <option value={verse.verse} key={verse.verse}>{verse.verse}</option>)}</select></label></div><div className="panel-content">{tab === "places" || tab === "art" ? <VisualStudy book={book} chapter={chapter} tab={tab}/> : tab !== "word" ? <PassageStudy book={book} chapter={chapter} verse={selected.verse} tab={tab}/> : <><WordStudy key={selected.token[0]} token={selected.token}/><p className="source-credit">{(morphology as Record<string, string>)[`${selected.token[12]}:${selected.token[4]}`]}</p><details className="interlinear" open><summary>Verse interlinear · BSB</summary><p className="source-credit">Original-language order. Select a token to study it. The English phrases follow the publisher’s alignment.</p><div className="interlinear-tokens">{[...tokens].sort((a, b) => a[1] - b[1]).map(token => <button key={token[0]} className="interlinear-token" aria-pressed={token[0] === selected.token[0]} onClick={() => onSelect({ verse: selected.verse, token })}><strong lang={token[12] === "greek" ? "grc" : "he"} dir={token[12] === "greek" ? "ltr" : "rtl"}>{token[2] || "—"}</strong><span>{token[3]}</span><span>{token[6]}</span><small>{token[4]}</small></button>)}</div></details></>}</div></aside>;
}
