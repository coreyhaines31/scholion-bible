"use client";
import { useRef, useEffect } from "react";
import { X } from "lucide-react";
import { WordStudy } from "./word-study";
import { PassageStudy } from "./passage-study";
import { VisualStudy } from "./visual-study";
import { PassageNotes } from "./personal-study";
import type { LanguageChapter, PackedToken, Translation } from "@/lib/model";
import morphology from "../../../../data/packs/language/morphology.json";

export type Selection = { verse: number; token: PackedToken | null };
export type StudyTab =
  "word" | "references" | "commentary" | "places" | "art" | "notes";
const tabs: { value: StudyTab; label: string }[] = [
  { value: "word", label: "Word" },
  { value: "references", label: "References" },
  { value: "commentary", label: "Commentary" },
  { value: "places", label: "Places" },
  { value: "art", label: "Art" },
  { value: "notes", label: "Notes" },
];
export function StudyPanel({
  book,
  chapter,
  translation,
  reference,
  language,
  selected,
  tab,
  onTab,
  onSelect,
  onClose,
  focusOnOpen = false,
}: {
  book: string;
  chapter: number;
  translation: Translation;
  reference: string;
  language: LanguageChapter;
  selected: Selection;
  tab: StudyTab;
  onTab: (tab: StudyTab) => void;
  onSelect: (value: Selection) => void;
  onClose: () => void;
  focusOnOpen?: boolean;
}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (focusOnOpen) close.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);
  const tokens =
      language.verses.find((verse) => verse.verse === selected.verse)?.tokens ??
      [],
    token = selected.token;
  return (
    <aside
      id="study-panel"
      className="study-panel"
      aria-label="Passage study panel"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div className="panel-header">
        <div className="panel-heading">
          <p className="eyebrow">
            {reference}:{selected.verse}
          </p>
          <button
            ref={close}
            className="icon-button"
            aria-label="Close study panel"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="study-tool-row">
          <label className="study-tool-select">
            <span className="sr-only">Study tool</span>
            <select
              value={tab}
              onChange={(event) => onTab(event.target.value as StudyTab)}
              aria-label="Study tool"
            >
              {tabs.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="panel-verse-select">
            Verse{" "}
            <select
              aria-label="Study verse"
              value={selected.verse}
              onChange={(event) => {
                const verse = language.verses.find(
                  (row) => row.verse === Number(event.target.value),
                );
                if (verse)
                  onSelect({
                    verse: verse.verse,
                    token: verse.tokens[0] ?? null,
                  });
              }}
            >
              {language.verses.map((verse) => (
                <option value={verse.verse} key={verse.verse}>
                  {verse.verse}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="panel-content">
        {tab === "notes" ? (
          <PassageNotes
            key={`${book}.${chapter}.${selected.verse}`}
            book={book}
            chapter={chapter}
            verse={selected.verse}
            translation={translation}
          />
        ) : tab === "places" || tab === "art" ? (
          <VisualStudy book={book} chapter={chapter} tab={tab} />
        ) : tab !== "word" ? (
          <PassageStudy
            book={book}
            chapter={chapter}
            verse={selected.verse}
            tab={tab}
          />
        ) : (
          <>
            {token ? (
              <>
                <WordStudy key={token[0]} token={token} />
                <p className="source-credit">
                  {
                    (morphology as Record<string, string>)[
                      `${token[12]}:${token[4]}`
                    ]
                  }
                </p>
              </>
            ) : (
              <p className="muted">
                The source has no aligned tokens at this verse position.
              </p>
            )}
            <details className="interlinear" open>
              <summary>Verse interlinear · BSB</summary>
              <p className="source-credit">
                Original-language order. Select a token to study it. The English
                phrases follow the publisher’s alignment.
              </p>
              <div className="interlinear-tokens">
                {[...tokens]
                  .sort((a, b) => a[1] - b[1])
                  .map((item) => (
                    <button
                      key={item[0]}
                      className="interlinear-token"
                      aria-pressed={item[0] === token?.[0]}
                      onClick={() =>
                        onSelect({ verse: selected.verse, token: item })
                      }
                    >
                      <strong
                        lang={item[12] === "greek" ? "grc" : "he"}
                        dir={item[12] === "greek" ? "ltr" : "rtl"}
                      >
                        {item[2] || "—"}
                      </strong>
                      <span>{item[3]}</span>
                      <span>{item[6]}</span>
                      <small>{item[4]}</small>
                    </button>
                  ))}
              </div>
            </details>
          </>
        )}
      </div>
    </aside>
  );
}
