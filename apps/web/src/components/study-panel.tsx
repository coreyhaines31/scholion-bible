"use client";
import { useRef, useEffect, useLayoutEffect, useState } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronsUp,
  ChevronsDown,
  Languages,
  X,
} from "lucide-react";
import { usePopover } from "./use-popover";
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
import { languageName } from "@/lib/study";

export type Selection = {
  verse: number;
  anchor?: string;
  label?: string;
  token: PackedToken | null;
};
export type StudyTab =
  "study" | "word" | "references" | "commentary" | "places" | "art" | "notes";
const moreTools: { value: StudyTab; label: string }[] = [
  { value: "references", label: "References" },
  { value: "commentary", label: "Commentary" },
  { value: "places", label: "Places" },
  { value: "art", label: "Art" },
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
  onInterlinear,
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
  onInterlinear?: () => void;
  place?: string;
}) {
  const supported = studyAvailable(translation, book);
  const available: Verse[] =
    verses ?? language.verses.map((row) => ({ verse: row.verse, text: "" }));
  const close = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const { id, trigger, content, position } = usePopover();
  const tool = moreTools.find((item) => item.value === tab);
  const anchor = selected.anchor ?? String(selected.verse);
  const [origin, setOrigin] = useState<{
    anchor: string;
    top: number;
    trigger: Element | null;
  } | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const returning = useRef(false);
  function explore(next: StudyTab) {
    setOrigin({
      anchor,
      top: panel.current?.scrollTop ?? 0,
      trigger: document.activeElement,
    });
    onTab(next);
  }
  function navigate(next: StudyTab) {
    if (next === tab) return;
    if (next === "study" && origin?.anchor === anchor) returning.current = true;
    else setOrigin(null);
    onTab(next);
  }
  const swipe = useRef<{ x: number; y: number } | null>(null);
  function endSwipe(touch: { clientX: number; clientY: number }) {
    const start = swipe.current;
    swipe.current = null;
    if (panel.current) panel.current.style.transform = "";
    if (!start) return;
    const dy = touch.clientY - start.y,
      dx = touch.clientX - start.x;
    if (isDismissSwipe(-dy, dx)) setExpanded(true);
    if (isDismissSwipe(dy, dx)) {
      if (expanded) setExpanded(false);
      else onClose();
    }
  }
  useEffect(() => {
    if (focusOnOpen) close.current?.focus({ preventScroll: true });
  }, [focusOnOpen]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const sheet = panel.current;
    if (tab !== "notes" || !expanded || !viewport || !sheet) return;
    // Some phone keyboards shrink only the visual viewport, not the layout.
    const fitKeyboard = () => {
      const inset = Math.max(
        0,
        window.innerHeight - viewport.height - viewport.offsetTop,
      );
      sheet.style.setProperty("--keyboard-inset", `${inset}px`);
      if (inset && document.activeElement?.id === "passage-note")
        document.activeElement.scrollIntoView({ block: "nearest" });
    };
    fitKeyboard();
    viewport.addEventListener("resize", fitKeyboard);
    return () => {
      viewport.removeEventListener("resize", fitKeyboard);
      sheet.style.removeProperty("--keyboard-inset");
    };
  }, [expanded, tab]);
  useLayoutEffect(() => {
    const restore =
      returning.current && origin?.anchor === anchor && tab === "study";
    returning.current = false;
    panel.current?.scrollTo({ top: restore ? origin.top : 0 });
    if (restore && origin.trigger instanceof HTMLElement)
      origin.trigger.focus({ preventScroll: true });
    else if (origin?.anchor === anchor && tab !== "study")
      back.current?.focus({ preventScroll: true });
  }, [tab, anchor, origin]);
  const tokens =
      language.verses.find((verse) => verse.verse === selected.verse)?.tokens ??
      [],
    token = selected.token;
  const labels = {
    study: "Overview",
    word: token ? languageName(token) : "Language",
    notes: "Notes",
  };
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
      data-expanded={expanded || undefined}
      onFocus={(event) => {
        if (
          event.target.id === "passage-note" &&
          window.matchMedia("(max-width: 760px)").matches
        )
          setExpanded(true);
      }}
      aria-label="Passage study panel"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !document.querySelector(":popover-open"))
          onClose();
      }}
    >
      <div
        className="panel-header"
        onTouchStart={(event) => {
          if (!window.matchMedia("(max-width: 760px)").matches) return;
          const touch = event.touches[0];
          swipe.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchMove={(event) => {
          const start = swipe.current;
          if (!start || !panel.current) return;
          const dy = Math.max(
            expanded ? 0 : -48,
            event.touches[0].clientY - start.y,
          );
          panel.current.style.transform = `translateY(${dy}px)`;
        }}
        onTouchEnd={(event) => endSwipe(event.changedTouches[0])}
        onTouchCancel={() => {
          swipe.current = null;
          if (panel.current) panel.current.style.transform = "";
        }}
      >
        <button
          className="sheet-handle"
          aria-label={
            expanded
              ? "Swipe down or tap to reduce"
              : "Swipe up or tap to expand"
          }
          onClick={() => setExpanded(!expanded)}
        />
        <div className="panel-heading">
          <div className="panel-verse-select">
            <span className="eyebrow">{reference}:</span>
            <ChoiceSelect
              className="compact"
              label="Study verse"
              value={anchor}
              onValueChange={(value) => {
                setOrigin(null);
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
          {!supported && <span className="muted">Notes</span>}
          <button
            type="button"
            className="icon-button sheet-size"
            aria-label={expanded ? "Reduce study panel" : "Expand study panel"}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <ChevronsDown size={18} /> : <ChevronsUp size={18} />}
          </button>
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
        {supported && (
          <nav aria-label="Study tools" className="study-tool-row">
            {(["study", "word", "notes"] as const).map((value) => (
              <button
                key={value}
                aria-pressed={tab === value}
                onClick={() => navigate(value)}
              >
                {labels[value]}
              </button>
            ))}
            <button
              ref={trigger}
              popoverTarget={id}
              aria-label={
                tool ? `${tool.label}, more study tools` : "More study tools"
              }
              data-active={!!tool || undefined}
            >
              More <ChevronDown size={14} />
            </button>
            <div
              ref={content}
              id={id}
              popover="auto"
              className="reader-popover study-more"
              onToggle={position}
            >
              {moreTools.map(({ value, label }) => (
                <button
                  className="reader-menu-action"
                  key={value}
                  aria-pressed={tab === value}
                  onClick={() => {
                    content.current?.hidePopover();
                    trigger.current?.focus({ preventScroll: true });
                    navigate(value);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>
      <div className="panel-content">
        {origin?.anchor === anchor && tab !== "study" && (
          <button
            ref={back}
            className="text-link study-back"
            onClick={() => navigate("study")}
          >
            <ArrowLeft size={14} /> Back to Overview
          </button>
        )}
        {(tab === "study" || origin?.anchor === anchor) && (
          <div hidden={tab !== "study"}>
            <StudyOverview
              key={anchor}
              book={book}
              chapter={chapter}
              verse={selected.verse}
              label={
                selected.label ?? selected.anchor ?? String(selected.verse)
              }
              reference={reference}
              translation={translation}
              text={current}
              tokens={tokens}
              alternate={alternate}
              onTab={explore}
              onWord={(item) => {
                onSelect({ ...selected, token: item });
                explore("word");
              }}
              onCompare={onCompare}
            />
          </div>
        )}
        {tab === "study" ? null : tab === "notes" ? (
          <>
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
                    onStudy: () => navigate("word"),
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
                <p className="quiet-note">
                  Select a word to explore its meaning and how it’s used in
                  Scripture.
                </p>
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
              {onInterlinear && (
                <button
                  className="text-link study-back"
                  onClick={onInterlinear}
                >
                  <Languages size={16} /> Read chapter in interlinear view
                </button>
              )}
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
