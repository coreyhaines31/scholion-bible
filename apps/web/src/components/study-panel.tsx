"use client";
import { useRef, useEffect } from "react";
import { X } from "lucide-react";
import { WordStudy } from "./word-study";
import type { LanguageChapter, PackedToken } from "@/lib/model";
import morphology from "../../../../data/packs/language/morphology.json";

export type Selection = { verse: number; token: PackedToken };
export function StudyPanel({ reference, language, selected, onSelect, onClose }: { reference: string; language: LanguageChapter; selected: Selection; onSelect: (value: Selection) => void; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => { close.current?.focus({ preventScroll: true }); }, []);
  const tokens = language.verses.find(verse => verse.verse === selected.verse)?.tokens ?? [];
  return <aside className="study-panel" aria-label="Passage study panel" onKeyDown={event => { if (event.key === "Escape") onClose(); }}><div className="panel-header"><div className="panel-heading"><p className="eyebrow">{reference}:{selected.verse}</p><button ref={close} className="icon-button" aria-label="Close study panel" onClick={onClose}><X size={20}/></button></div><p className="panel-tool-title">Word study</p></div><div className="panel-content"><WordStudy key={selected.token[0]} token={selected.token}/><p className="source-credit">{(morphology as Record<string, string>)[`${selected.token[12]}:${selected.token[4]}`]}</p><details className="interlinear" open><summary>Verse interlinear · BSB</summary><p className="source-credit">Original-language order. Select a token to study it. The English phrases follow the publisher’s alignment.</p><div className="interlinear-tokens">{[...tokens].sort((a, b) => a[1] - b[1]).map(token => <button key={token[0]} className="interlinear-token" aria-pressed={token[0] === selected.token[0]} onClick={() => onSelect({ verse: selected.verse, token })}><strong lang={token[12] === "greek" ? "grc" : "he"} dir={token[12] === "greek" ? "ltr" : "rtl"}>{token[2] || "—"}</strong><span>{token[3]}</span><span>{token[6]}</span><small>{token[4]}</small></button>)}</div></details></div></aside>;
}
