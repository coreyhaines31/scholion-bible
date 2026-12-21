"use client";
import { useRef, useEffect } from "react";
import { X } from "lucide-react";
import { WordStudy } from "./word-study";
import { PassageStudy } from "./passage-study";
import { VisualStudy } from "./visual-study";
import { StudyOverview } from "./study-overview";
import { PassageNotes } from "./personal-study";
import {
  studyAvailable,
  verseAnchor,
  verseLabel,
  type LanguageChapter,
  type PackedToken,
  type Translation,
  type Verse,
} from "@/lib/model";
import morphology from "../../../../data/packs/language/morphology.json";
import { ChoiceSelect } from "./choice-select";
import { isDismissSwipe } from "@/lib/study-selection";

export type Selection = {
  verse: number;
  anchor?: string;
  label?: string;
  token: PackedToken | null;
};
export type StudyTab =
  "study" | "word" | "references" | "commentary" | "places" | "art" | "notes";
const tabs: { value: StudyTab; label: string }[] = [
  { value: "study", label: "Study" },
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
  verses,
  alternate,
  onCompare,
  place,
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
  verses?: Verse[];
  alternate?: Translation;
  onCompare?: () => void;
  place?: string;
}) {
  const supported = studyAvailable(translation, book);
  const available: Verse[] =
    verses ?? language.verses.map((row) => ({ verse: row.verse, text: "" }));
  const close = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  function endSwipe(touch: { clientX: number; clientY: number }) {
    const start = swipe.current;
    swipe.current = null;
    if (panel.current) panel.current.style.transform = "";
    if (
      start &&
      isDismissSwipe(touch.clientY - start.y, touch.clientX - start.x)
    )
      onClose();
  }
  useEffect(() => {
    if (focusOnOpen) close.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);
  // A different tool starts at its top, not where the last one was scrolled.
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [tab]);
  const tokens =
      language.verses.find((verse) => verse.verse === selected.verse)?.tokens ??
      [],
    token = selected.token;
  const current = available.find(
      (verse) =>
        verseAnchor(verse) === (selected.anchor ?? String(selected.verse)),
    ),
    sourceNotes = current?.footnotes ?? [];
  return (
    <aside
      id="study-panel"
      ref={panel}
      className="study-panel"
      aria-label="Passage study panel"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <div
        className="panel-header"
        onTouchStart={(event) => {
          // On phones the panel is a bottom sheet: drag its header down to close.
          if (!window.matchMedia("(max-width: 760px)").matches) return;
          const touch = event.touches[0];
          swipe.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchMove={(event) => {
          const start = swipe.current;
          if (!start || !panel.current) return;
          const dy = Math.max(0, event.touches[0].clientY - start.y);
          panel.current.style.transform = `translateY(${dy}px)`;
        }}
        onTouchEnd={(event) => endSwipe(event.changedTouches[0])}
        onTouchCancel={() => {
          swipe.current = null;
          if (panel.current) panel.current.style.transform = "";
        }}
      >
        <span className="sheet-handle" aria-hidden="true" />
        <div className="panel-heading">
          <p className="eyebrow">
            {reference}:{selected.label ?? selected.anchor ?? selected.verse}
          </p>
          <p className="panel-hint">
            <span className="hint-pointer">
              Click again or press Esc to clear
            </span>
            <span className="hint-touch">Tap again or swipe down to clear</span>
          </p>
          <button
            ref={close}
            className="icon-button"
            aria-label="Close study panel"
            title="Close (Esc)"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        <div className="study-tool-row">
          <ChoiceSelect
            className="study-tool-select"
            label="Study tool"
            value={tab}
            options={
              supported ? tabs : tabs.filter((item) => item.value === "notes")
            }
            onValueChange={(value) => onTab(value as StudyTab)}
          />
          <div className="panel-verse-select">
            Verse{" "}
            <ChoiceSelect
              label="Study verse"
              value={selected.anchor ?? String(selected.verse)}
              onValueChange={(value) => {
                const verse = available.find(
                  (row) => verseAnchor(row) === value,
                );
                if (verse)
                  onSelect({
                    verse: verse.verse,
                    anchor: verseAnchor(verse),
                    label: verseLabel(verse),
                    token:
                      language.verses.find((row) => row.verse === verse.verse)
                        ?.tokens[0] ?? null,
                  });
              }}
              options={available.map((verse) => ({
                value: verseAnchor(verse),
                label: verseLabel(verse),
                ...(verse.label && verse.label !== verseAnchor(verse)
                  ? { description: `Publisher’s printed label: ${verse.label}` }
                  : {}),
              }))}
            />
          </div>
        </div>
      </div>
      <div className="panel-content">
        {tab === "study" ? (
          <StudyOverview
            book={book}
            chapter={chapter}
            verse={selected.verse}
            label={selected.label ?? selected.anchor ?? String(selected.verse)}
            reference={reference}
            translation={translation}
            text={current}
            tokens={tokens}
            alternate={alternate}
            onTab={onTab}
            onWord={(item) => {
              onSelect({ ...selected, token: item });
              onTab("word");
            }}
            onCompare={onCompare}
          />
        ) : tab === "notes" ? (
          <>
            {sourceNotes.length > 0 && (
              <section
                className="translator-notes"
                aria-label="Translator notes"
              >
                <h3>Translator notes</h3>
                <ul>
                  {sourceNotes.map((note, index) => (
                    <li key={index}>{note}</li>
                  ))}
                </ul>
              </section>
            )}
            {selected.verse > 0 ? (
              <PassageNotes
                key={`${translation}:${book}.${chapter}.${selected.anchor ?? selected.verse}`}
                book={book}
                chapter={chapter}
                verse={selected.verse}
                translation={translation}
                anchor={selected.anchor}
              />
            ) : (
              <p className="muted">
                This is a source heading. Add your own notes beside a numbered
                verse.
              </p>
            )}
          </>
        ) : tab === "places" || tab === "art" ? (
          <VisualStudy
            book={book}
            chapter={chapter}
            tab={tab}
            focus={tab === "places" ? place : undefined}
            translation={translation}
            word={
              token && tab === "places" && place
                ? {
                    text: token[2],
                    onStudy: () => onTab("word"),
                  }
                : undefined
            }
          />
        ) : tab !== "word" ? (
          <PassageStudy
            book={book}
            chapter={chapter}
            verse={selected.verse}
            tab={tab}
            translation={translation}
          />
        ) : (
          <>
            {token ? (
              <>
                <WordStudy
                  key={token[0]}
                  token={token}
                  reference={{ book, chapter, verse: selected.verse }}
                />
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
