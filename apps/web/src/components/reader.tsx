"use client";

import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  type ReactNode,
  Fragment,
} from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  X,
  BookOpen,
  Ellipsis,
  Shuffle,
} from "lucide-react";
import {
  chapterHref,
  neighborChapter,
  translations,
  type Book,
  type Chapter,
  type Translation,
  type Verse,
  type LanguageChapter,
  editions,
  translationPassage,
  studyAvailable,
  annotationScope,
  verseAnchor,
  verseLabel,
  findBook,
} from "@/lib/model";

import { alignedSegments, lexicalId } from "@/lib/study";
import {
  clearsSelection,
  isCurrentStudy,
  type StudyTarget,
} from "@/lib/study-selection";
import { StudyPanel, type Selection, type StudyTab } from "./study-panel";

import { AppearanceControls } from "./appearance";
import { BookmarkButton } from "./personal-study";
import { useRecords } from "@/lib/use-records";
import type { HighlightRecord } from "@/lib/storage";
import { useWorkspace } from "./workspace-context";
import { PassagePicker } from "./passage-picker";
import { AppLink } from "./app-link";
import { usePopover } from "./use-popover";
import { Footer } from "./shell";
import { compactBookNames } from "@/lib/book-names";
import { TranslationPicker } from "./translation-picker";
import { EditionSourceCredit } from "./edition-source-credit";

export type ReaderProps = {
  book: Book;
  chapter: number;
  translation: Translation;
  chapters: Partial<Record<Translation, Chapter>>;
  language: LanguageChapter;
  intro?: ReactNode;
  homeMode?: boolean;
  offlineMode?: boolean;
  context?: ReactNode;
  availableTranslations?: Translation[];
};
export function Reader({
  book,
  chapter,
  translation,
  chapters,
  language,
  intro,
  homeMode = false,
  offlineMode = false,
  context,
  availableTranslations,
}: ReaderProps) {
  const supported = studyAvailable(translation, book.slug);
  const scope = annotationScope(translation, book.slug);
  const primary = chapters[translation]!;
  const [comparisons, setComparisons] = useState(chapters);
  const [comparisonError, setComparisonError] = useState("");
  const { pane, setPassage, setPane } = useWorkspace();
  const router = useRouter();
  useEffect(() => {
    setPassage({ book: book.slug, chapter, translation });
  }, [book.slug, chapter, translation, setPassage]);
  const [parallel, setParallel] = useState<Translation | "">("");
  const scriptureScroll = useRef<HTMLDivElement>(null);
  const comparisonAnchor = useRef<string | null>(null);
  const [tab, setTab] = useState<StudyTab>("word");
  const { records: highlights } = useRecords<HighlightRecord>("highlight");
  const highlight = (verse: Verse) =>
    highlights.find(
      (record) =>
        record.book === book.slug &&
        record.chapter === chapter &&
        record.translation === scope &&
        (record.anchor ?? String(record.verse)) === verseAnchor(verse),
    )?.color;
  const [selected, setSelected] = useState<Selection | null>(null);
  const [focusStudy, setFocusStudy] = useState(false);
  const studyVisible = !!selected && pane === "study";
  useLayoutEffect(() => {
    if (studyVisible && selected)
      document
        .getElementById(`v${selected.anchor ?? selected.verse}`)
        ?.scrollIntoView({ block: "nearest" });
  }, [studyVisible, selected]);
  const wordTrigger = useRef<HTMLElement | null>(null);
  function closeStudy() {
    setPane(null);
    wordTrigger.current?.focus({ preventScroll: true });
  }
  const current = selected && { ...selected, visible: studyVisible, tab };
  /** Choosing what the panel already shows again clears the selection. */
  function toggledOff(target: StudyTarget, trigger: HTMLElement) {
    if (!isCurrentStudy(current, target)) return false;
    wordTrigger.current = trigger;
    closeStudy();
    return true;
  }
  useEffect(() => {
    if (!studyVisible) return;
    function escape(event: KeyboardEvent) {
      const target = event.target as Element | null;
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector(":popover-open, dialog[open]") ||
        target?.closest?.("#navigation-pane, .tour-coach, #study-panel")
      )
        return;
      setPane(null);
      wordTrigger.current?.focus({ preventScroll: true });
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [studyVisible, setPane]);
  const openTool = useCallback(
    (tool: StudyTab, verse: number, anchor = String(verse)) => {
      const row = language.verses.find((row) => row.verse === verse);
      const text = primary.verses.find((row) => verseAnchor(row) === anchor);
      if (text && verse >= 0) {
        setPane("study");
        setTab(supported ? tool : "notes");
        setSelected({
          verse,
          anchor,
          label: verseLabel(text),
          token: row?.tokens[0] ?? null,
        });
      }
    },
    [language, primary, supported, setPane],
  );
  useEffect(() => {
    function fromHash() {
      const match = window.location.hash.match(
        /^#notes-(\d+[a-z]*(?:-\d+[a-z]*)?)$/,
      );
      if (match) openTool("notes", Number.parseInt(match[1], 10), match[1]);
      const verse =
        match?.[1] ??
        window.location.hash.match(/^#v(\d+[a-z]*(?:-\d+[a-z]*)?)$/)?.[1];
      if (verse)
        document
          .getElementById(`v${verse}`)
          ?.scrollIntoView({ block: "center" });
    }
    const frame = requestAnimationFrame(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [openTool]);
  const {
    id: menuId,
    trigger: menuTrigger,
    content: options,
    position: positionMenu,
  } = usePopover();
  const [menuView, setMenuView] = useState<"reading" | "appearance">("reading");
  useLayoutEffect(() => {
    options.current?.scrollTo(0, 0);
  }, [menuView, options]);
  function showStudy(trigger: HTMLElement | null, focus = false) {
    wordTrigger.current = trigger;
    setFocusStudy(focus);
    if (selected) {
      setPane("study");
      return true;
    }
    if (!supported) {
      const first = primary.verses.find(
        (verse) => verse.verse > 0 && verse.text,
      );
      if (first) openTool("notes", first.verse, verseAnchor(first));
      return !!first;
    }
    const verse = language.verses.find((row) =>
      row.tokens.some((token) => lexicalId(token)),
    );
    const token = verse?.tokens.find((token) => lexicalId(token));
    if (!verse || !token) return false;
    setPane("study");
    setTab("word");
    setSelected({ verse: verse.verse, token });
    return true;
  }
  const previous = neighborChapter(book, chapter, -1, translation),
    next = neighborChapter(book, chapter, 1, translation);
  const available =
    availableTranslations ??
    (offlineMode
      ? (Object.keys(chapters) as Translation[])
      : (Object.keys(translations) as Translation[]));
  const comparable = supported
    ? available.filter(
        (code) =>
          code !== translation &&
          studyAvailable(code, book.slug) &&
          findBook(book.slug, code)?.verseCounts[chapter - 1],
      )
    : [];
  const alternate = comparable[0];
  function changeComparison(value: Translation | "") {
    const surface = scriptureScroll.current;
    if (surface) {
      const bounds = surface.getBoundingClientRect();
      const visible = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        return rect.bottom > bounds.top + 12 && rect.top < bounds.bottom;
      };
      const hash = window.location.hash.match(
        /^#(?:v|notes-)(\d+[a-z]*(?:-\d+[a-z]*)?)$/,
      );
      const hint = selected
        ? (selected.anchor ?? String(selected.verse))
        : hash?.[1];
      const focused = hint ? document.getElementById(`v${hint}`) : null;
      const anchor =
        focused && visible(focused)
          ? focused
          : Array.from(
              surface.querySelectorAll<HTMLElement>(
                ".verse-span, .parallel-verse",
              ),
            ).find(visible);
      comparisonAnchor.current = anchor?.id ?? null;
    }
    setComparisonError("");
    setParallel(value);
  }
  useLayoutEffect(() => {
    if (comparisonAnchor.current)
      document
        .getElementById(comparisonAnchor.current)
        ?.scrollIntoView({ block: "nearest" });
  }, [parallel, comparisons]);
  useEffect(() => {
    if (!parallel || comparisons[parallel]) return;
    const controller = new AbortController();
    fetch(`/data/translations/${parallel}/${book.slug}/${chapter}.json`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error(
            "This comparison is not saved. Connect once or save the edition in Offline & settings.",
          );
        return response.json() as Promise<Chapter>;
      })
      .then((data) => {
        setComparisons((current) => ({ ...current, [parallel]: data }));
        setComparisonError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) setComparisonError(error.message);
      });
    return () => controller.abort();
  }, [parallel, comparisons, book.slug, chapter]);
  function verseText(verse: Verse) {
    return (
      <>
        {(verse.text && translation === "bsb"
          ? alignedSegments(
              verse.text,
              language.verses.find((row) => row.verse === verse.verse)
                ?.tokens ?? [],
            ).map((segment, index) => {
              const id = segment.token && lexicalId(segment.token);
              const active =
                !!segment.token &&
                isCurrentStudy(current, { kind: "word", token: segment.token });
              return segment.token && id ? (
                <a
                  key={index}
                  className={`study-word ${active ? "selected" : ""}`}
                  href={`/strongs/${id.toLowerCase()}`}
                  aria-label={`Study ${segment.text}: ${segment.token[2]}`}
                  aria-current={active || undefined}
                  title={active ? "Select again to clear" : undefined}
                  onClick={(event) => {
                    if (
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    event.preventDefault();
                    // A drag or double-click that selected text is not a toggle.
                    if (!window.getSelection()?.isCollapsed) return;
                    if (
                      toggledOff(
                        { kind: "word", token: segment.token! },
                        event.currentTarget,
                      )
                    )
                      return;
                    wordTrigger.current = event.currentTarget;
                    setFocusStudy(event.detail === 0);
                    setPane("study");
                    setTab("word");
                    setSelected({ verse: verse.verse, token: segment.token! });
                  }}
                >
                  {segment.text}
                </a>
              ) : (
                <span key={index}>{segment.text}</span>
              );
            })
          : verse.text) || (
          <span className="source-gap">
            No text at this verse position in {translation.toUpperCase()}.
          </span>
        )}
        {verse.sourceReference && (
          <small className="source-mapping">
            Source: {verse.sourceReference}
          </small>
        )}
        {verse.footnotes?.map((note, index) => (
          <button
            type="button"
            key={index}
            className="footnote-marker"
            title={typeof note === "string" ? note : JSON.stringify(note)}
            aria-label={`Read translator note ${index + 1} on verse ${verseLabel(verse)}`}
            onClick={(event) => {
              wordTrigger.current = event.currentTarget;
              setFocusStudy(event.detail === 0);
              openTool("notes", verse.verse, verseAnchor(verse));
            }}
          >
            †
          </button>
        ))}
      </>
    );
  }
  return (
    <main id="main-content" className="reader-page">
      {intro}
      <div className="reader-bar">
        <div className="passage-controls">
          {previous ? (
            <AppLink
              className="icon-button desktop-only"
              aria-label="Previous chapter"
              href={chapterHref(previous.book, previous.chapter, translation)}
            >
              <ChevronLeft size={20} />
            </AppLink>
          ) : null}
          <PassagePicker
            book={book}
            chapter={chapter}
            translation={translation}
          />
          <TranslationPicker
            value={translation}
            onChange={(value) => {
              const passage = translationPassage(value, book.slug, chapter);
              const href = chapterHref(passage.book, passage.chapter, value);
              if (navigator.onLine) router.push(href);
              else window.location.assign(href);
            }}
            available={available}
          />
          {next && (
            <AppLink
              className="icon-button desktop-only"
              aria-label="Next chapter"
              href={chapterHref(next.book, next.chapter, translation)}
            >
              <ChevronRight size={20} />
            </AppLink>
          )}
        </div>
        <div className="reader-actions">
          <a
            className="icon-button study-tools-trigger"
            aria-label={
              supported ? "Open study tools" : "Open notes and highlights"
            }
            title={supported ? "Study tools" : "Notes & highlights"}
            aria-expanded={studyVisible}
            href="#chapter-study"
            onClick={(event) => {
              if (studyVisible) {
                event.preventDefault();
                closeStudy();
              } else if (showStudy(event.currentTarget, event.detail === 0))
                event.preventDefault();
            }}
          >
            <BookOpen size={20} />
          </a>
          <button
            ref={menuTrigger}
            className="icon-button"
            aria-label="Reading menu"
            title="Reading menu"
            popoverTarget={menuId}
          >
            <Ellipsis size={20} />
          </button>
        </div>
      </div>
      <div
        className={`reader-workspace ${studyVisible ? "with-panel" : ""}`}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && studyVisible && selected)
            document
              .getElementById(`v${selected.anchor ?? selected.verse}`)
              ?.scrollIntoView({ block: "nearest" });
        }}
      >
        <div
          className="scripture-scroll"
          ref={scriptureScroll}
          onClick={(event) => {
            if (
              studyVisible &&
              clearsSelection(
                event.target as Element,
                !window.getSelection()?.isCollapsed,
              )
            )
              closeStudy();
          }}
        >
          <article className={`scripture ${parallel ? "is-parallel" : ""}`}>
            <h1>
              {book.name} {chapter}
            </h1>
            <p className="sr-only">{translations[translation]}</p>
            {(!supported || editions[translation].draft) && (
              <p className="edition-reading-note">
                {editions[translation].draft ? "Draft edition. " : ""}
                {!supported
                  ? "Verse numbering follows this edition. Notes and highlights stay with it."
                  : ""}{" "}
                <a href={`/bible/${translation}#edition-notice`}>
                  Edition details
                </a>
              </p>
            )}
            {parallel ? (
              <>
                <div className="parallel-heading">
                  <span>{translation.toUpperCase()}</span>
                  <div>
                    Compare with{" "}
                    <TranslationPicker
                      label="Comparison translation"
                      value={parallel}
                      onChange={changeComparison}
                      available={comparable}
                    />
                  </div>
                </div>
                <div className="parallel-verses">
                  {primary.verses.map((verse) => (
                    <div
                      className="parallel-verse"
                      key={verse.verse}
                      id={`v${verse.verse}`}
                      data-highlight={highlight(verse)}
                      data-study-selected={
                        studyVisible && selected.verse === verse.verse
                      }
                    >
                      <p className="verse-paragraph">
                        <sup className="verse-number">{verse.verse}</sup>
                        {verseText(verse)}
                      </p>
                      <p className="verse-paragraph">
                        <sup className="verse-number">{verse.verse}</sup>
                        {comparisons[parallel]?.verses.find(
                          (row) => row.verse === verse.verse,
                        )?.text || (
                          <span className="source-gap">
                            {comparisonError ||
                              (!comparisons[parallel]
                                ? "Loading comparison…"
                                : "No text at this position.")}
                          </span>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className={book.slug === "psalms" ? "poetry" : ""}>
                {Array.from(
                  { length: Math.ceil(primary.verses.length / 5) },
                  (_, index) => (
                    <div className="verse-paragraph" key={index}>
                      {primary.verses
                        .slice(index * 5, index * 5 + 5)
                        .map((verse) => (
                          <Fragment key={verseAnchor(verse)}>
                            {verse.headings?.map((heading, index) => (
                              <h2 className="source-heading" key={index}>
                                {heading}
                              </h2>
                            ))}
                            <span
                              className="verse-span"
                              id={`v${verseAnchor(verse)}`}
                              data-highlight={highlight(verse)}
                              data-study-selected={
                                studyVisible &&
                                (selected.anchor ?? String(selected.verse)) ===
                                  verseAnchor(verse)
                              }
                            >
                              {verse.verse > 0 ? (
                                <a
                                  className="verse-number"
                                  title={
                                    verse.label &&
                                    verse.label !== verseAnchor(verse)
                                      ? `Publisher’s printed verse label: ${verse.label}`
                                      : undefined
                                  }
                                  href={
                                    homeMode
                                      ? chapterHref(
                                          book.slug,
                                          chapter,
                                          translation,
                                          verseAnchor(verse),
                                        )
                                      : `#v${verseAnchor(verse)}`
                                  }
                                  aria-label={`Verse ${verseLabel(verse)}, notes and highlights`}
                                  onClick={(event) => {
                                    if (
                                      event.metaKey ||
                                      event.ctrlKey ||
                                      event.shiftKey ||
                                      event.altKey
                                    )
                                      return;
                                    event.preventDefault();
                                    if (
                                      toggledOff(
                                        {
                                          kind: "verse",
                                          anchor: verseAnchor(verse),
                                        },
                                        event.currentTarget,
                                      )
                                    )
                                      return;
                                    if (!homeMode)
                                      window.history.replaceState(
                                        window.history.state,
                                        "",
                                        `#v${verseAnchor(verse)}`,
                                      );
                                    wordTrigger.current = event.currentTarget;
                                    setFocusStudy(event.detail === 0);
                                    openTool(
                                      "notes",
                                      verse.verse,
                                      verseAnchor(verse),
                                    );
                                  }}
                                >
                                  {verseLabel(verse)}
                                </a>
                              ) : (
                                <span className="verse-number">
                                  {verseLabel(verse)}
                                </span>
                              )}
                              {verseText(verse)}{" "}
                            </span>
                          </Fragment>
                        ))}
                    </div>
                  ),
                )}
              </div>
            )}
            <nav className="chapter-navigation" aria-label="Chapter navigation">
              {previous ? (
                <AppLink
                  className="button"
                  aria-label={`${findBook(previous.book)?.name} ${previous.chapter}`}
                  href={chapterHref(
                    previous.book,
                    previous.chapter,
                    translation,
                  )}
                >
                  <ChevronLeft size={17} />
                  <span>
                    <span className="passage-book-name">
                      {findBook(previous.book)?.name} {previous.chapter}
                    </span>
                    <span className="passage-book-compact" aria-hidden="true">
                      {compactBookNames[previous.book] ??
                        findBook(previous.book)?.name}{" "}
                      {previous.chapter}
                    </span>
                  </span>
                </AppLink>
              ) : (
                <span />
              )}
              <AppLink
                className="text-link"
                href={`/bible/${translation}/${book.slug}`}
              >
                All chapters
              </AppLink>
              {next ? (
                <AppLink
                  className="button"
                  aria-label={`${findBook(next.book)?.name} ${next.chapter}`}
                  href={chapterHref(next.book, next.chapter, translation)}
                >
                  <span>
                    <span className="passage-book-name">
                      {findBook(next.book)?.name} {next.chapter}
                    </span>
                    <span className="passage-book-compact" aria-hidden="true">
                      {compactBookNames[next.book] ?? findBook(next.book)?.name}{" "}
                      {next.chapter}
                    </span>
                  </span>
                  <ChevronRight size={17} />
                </AppLink>
              ) : (
                <span />
              )}
            </nav>
            <p className="source-credit">
              {translations[translation]}.{" "}
              {editions[translation].license === "Public Domain"
                ? "Public domain"
                : editions[translation].license}
              .
              {translation === "kjv"
                ? " Public domain in the United States; UK rights differ."
                : ""}{" "}
            </p>
            <EditionSourceCredit translation={translation} />
            {context && (
              <details className="chapter-study-disclosure">
                <summary>Study this chapter</summary>
                {context}
              </details>
            )}
            <Footer />
          </article>
        </div>
        <div
          className="study-pane"
          data-open={studyVisible}
          inert={!studyVisible}
        >
          {selected && (
            <StudyPanel
              book={book.slug}
              chapter={chapter}
              translation={translation}
              tab={tab}
              onTab={setTab}
              reference={`${book.name} ${chapter}`}
              language={language}
              selected={selected}
              onSelect={setSelected}
              onClose={closeStudy}
              focusOnOpen={studyVisible && focusStudy}
              verses={primary.verses}
            />
          )}
        </div>
      </div>
      <div
        id={menuId}
        ref={options}
        popover="auto"
        className="reader-popover reading-options"
        role="dialog"
        aria-label="Reading menu"
        onToggle={(event) => {
          positionMenu();
          if (event.newState === "closed") setMenuView("reading");
        }}
      >
        {menuView === "appearance" ? (
          <AppearanceControls
            onDone={() => options.current?.hidePopover()}
            onBack={() => setMenuView("reading")}
          />
        ) : (
          <>
            <div className="popover-heading">
              <h2 id="reading-menu-title">Reading</h2>
              <button
                className="icon-button"
                aria-label="Close reading menu"
                onClick={() => options.current?.hidePopover()}
              >
                <X size={18} />
              </button>
            </div>
            <a
              className="reader-menu-action"
              href="#chapter-study"
              onClick={(event) => {
                options.current?.hidePopover();
                if (showStudy(menuTrigger.current, event.detail === 0))
                  event.preventDefault();
              }}
            >
              <BookOpen size={18} />
              Study this passage
            </a>
            <BookmarkButton
              book={book.slug}
              chapter={chapter}
              translation={translation}
              label="Bookmark this chapter"
            />
            <button
              className="reader-menu-action"
              disabled={!alternate}
              onClick={() => {
                changeComparison(parallel ? "" : (alternate ?? ""));
                options.current?.hidePopover();
              }}
            >
              <Columns2 size={18} />
              {parallel ? "Close comparison" : "Compare translations"}
            </button>
            <AppLink
              className="reader-menu-action"
              href={`/?after=${book.slug}.${chapter}`}
            >
              <Shuffle size={18} />
              Open another familiar chapter
            </AppLink>
            <AppLink className="reader-menu-action" href="/today">
              Today’s verse & fact
            </AppLink>
            <button
              className="reader-menu-action"
              onClick={() => {
                options.current?.hidePopover();
                setPane("search");
              }}
            >
              Search the Bible
            </button>
            <button
              className="reader-menu-action"
              onClick={() => setMenuView("appearance")}
            >
              <span className="appearance-symbol" aria-hidden="true">
                Aa
              </span>
              Reading appearance
            </button>
            <AppLink className="reader-menu-action" href="/settings">
              Offline & settings
            </AppLink>
          </>
        )}
      </div>
    </main>
  );
}
