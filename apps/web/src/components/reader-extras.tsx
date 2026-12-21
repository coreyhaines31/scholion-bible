"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Highlighter,
  NotebookPen,
  X,
} from "lucide-react";
import {
  chapterHref,
  findBook,
  referenceTranslation,
  type Translation,
} from "@/lib/model";
import {
  dismissPosition,
  parsePosition,
  positionKey,
} from "@/lib/reading-position";
import {
  appendTrail,
  parseTrail,
  stopLabel,
  trailKey,
  writeTrail,
  type TrailStop,
} from "@/lib/reference-trail";
import { store, useStored } from "@/lib/use-stored";
import { readRecords, saveNote, type NoteRecord } from "@/lib/storage";
import { AppLink } from "./app-link";
import { CollectButton } from "./collections";
import {
  BookmarkButton,
  highlightColors,
  setVerseHighlight,
  type HighlightColor,
} from "./personal-study";

/** A quiet "Continue reading" link on the opening page. */
export function ContinueReading() {
  const position = parsePosition(useStored(positionKey, "scholion-position"));
  if (!position || position.dismissed) return null;
  const book = findBook(position.book, position.translation);
  if (!book) return null;
  return (
    <div
      className="continue-reading"
      role="region"
      aria-label="Continue reading"
    >
      <AppLink
        href={chapterHref(
          position.book,
          position.chapter,
          position.translation,
          position.anchor,
        )}
      >
        <span className="muted">Continue reading</span>{" "}
        <strong>
          {book.name} {position.chapter}
          {position.anchor ? `:${position.anchor}` : ""}
        </strong>{" "}
        <span className="muted">· {position.translation.toUpperCase()}</span>
      </AppLink>
      <button
        className="icon-button"
        aria-label="Dismiss continue reading"
        title="Dismiss"
        onClick={() => dismissPosition()}
      >
        <X size={16} />
      </button>
    </div>
  );
}

const hintKey = "scholion.hints.v1";
export function learnedAction(action: "word" | "verse") {
  try {
    const previous = localStorage.getItem(hintKey);
    if (previous === "dismissed" || previous === action) return;
    store(hintKey, previous ? "dismissed" : action, "scholion-hints");
  } catch {
    // The tip remains available when storage is blocked.
  }
}
/** One quiet line telling readers what the words do; dismissible. */
export function ReaderLegend({
  testament,
  words,
  interlinear,
}: {
  testament: string;
  words: boolean;
  interlinear: boolean;
}) {
  const learned = useStored(hintKey, "scholion-hints");
  if (
    learned === "dismissed" ||
    (learned === "verse" && !words && !interlinear)
  )
    return null;
  const language = testament === "OT" ? "Hebrew" : "Greek";
  const tips = [
    learned !== "word" &&
      (interlinear ? "a word to study it" : words && `a word for ${language}`),
    learned !== "verse" && "a verse number for tools",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <p className="reader-legend">
      <span className="hint-pointer">Select {tips}</span>
      <span className="hint-touch">Tap {tips}</span>
      <button
        className="icon-button"
        aria-label="Hide this tip"
        title="Hide this tip"
        onClick={() => store(hintKey, "dismissed", "scholion-hints")}
      >
        <X size={14} />
      </button>
    </p>
  );
}

export function ChapterActivity({
  book,
  chapter,
  translation,
  supported,
  notes,
  onOpen,
}: {
  book: string;
  chapter: number;
  translation: Translation;
  supported: boolean;
  notes: { anchor: string; verse: number; count: number }[];
  onOpen: (verse: number, anchor: string) => void;
}) {
  const [open, setOpen] = useState<"notes" | "trail" | null>(null);
  const trail = parseTrail(useStored(trailKey, "scholion-trail", "session"));
  const hasTrail =
    supported &&
    trail.length > 1 &&
    trail.some((stop) => stop.book === book && stop.chapter === chapter);
  if (!notes.length && !hasTrail) return null;
  const total = notes.reduce((sum, note) => sum + note.count, 0);
  return (
    <div className="chapter-activity">
      <div className="activity-row">
        {total > 0 && (
          <button
            aria-expanded={open === "notes"}
            onClick={() => setOpen(open === "notes" ? null : "notes")}
          >
            {total === 1 ? "1 note" : `${total} notes`}{" "}
            <ChevronDown size={14} />
          </button>
        )}
        {hasTrail && (
          <button
            aria-expanded={open === "trail"}
            onClick={() => setOpen(open === "trail" ? null : "trail")}
          >
            {trail.length} passages in your trail <ChevronDown size={14} />
          </button>
        )}
      </div>
      {open === "notes" && total > 0 && (
        <nav className="chapter-chips" aria-label="Your notes in this chapter">
          {notes.map((note) => (
            <button
              key={note.anchor}
              className="chip"
              onClick={() => onOpen(note.verse, note.anchor)}
              aria-label={`Open ${note.count === 1 ? "your note" : `${note.count} notes`} on verse ${note.anchor}`}
            >
              v. {note.anchor}
              {note.count > 1 && <small>×{note.count}</small>}
            </button>
          ))}
        </nav>
      )}
      {open === "trail" && hasTrail && (
        <TrailBar
          trail={trail}
          book={book}
          chapter={chapter}
          translation={translation}
          onClear={() => setOpen(null)}
        />
      )}
    </div>
  );
}

/**
 * Thin bars in the left margin beside verses with notes. Verses flow inline
 * inside paragraphs, so each bar is measured from the verse's line boxes and
 * re-measured whenever the article's size or the reading appearance changes.
 */
export function NoteMarks({
  article,
  notes,
  onOpen,
}: {
  article: RefObject<HTMLElement | null>;
  notes: { anchor: string; verse: number; count: number }[];
  onOpen: (verse: number, anchor: string) => void;
}) {
  const [marks, setMarks] = useState<
    {
      anchor: string;
      verse: number;
      count: number;
      top: number;
      height: number;
      left: number;
    }[]
  >([]);
  const key = notes.map((note) => `${note.anchor}:${note.count}`).join(",");
  useLayoutEffect(() => {
    const root = article.current;
    if (!root) return;
    function measure() {
      const bounds = root!.getBoundingClientRect();
      setMarks(
        notes.flatMap((note) => {
          const element = root!.querySelector<HTMLElement>(
            `[id="v${note.anchor}"]`,
          );
          const rects = element ? Array.from(element.getClientRects()) : [];
          if (!rects.length) return [];
          const container =
            element!.closest<HTMLElement>(
              ".verse-paragraph, .interlinear-verse, .parallel-verse",
            ) ?? element!;
          const top = Math.min(...rects.map((rect) => rect.top)),
            bottom = Math.max(...rects.map((rect) => rect.bottom));
          return [
            {
              ...note,
              top: top - bounds.top,
              height: bottom - top,
              left: container.getBoundingClientRect().left - bounds.left - 14,
            },
          ];
        }),
      );
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    window.addEventListener("scholion-appearance", measure);
    document.fonts?.ready.then(measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("scholion-appearance", measure);
    };
    // `key` summarizes `notes`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article, key]);
  return (
    <div className="note-marks">
      {marks.map((mark) => (
        <button
          key={mark.anchor}
          type="button"
          tabIndex={-1}
          className="note-mark"
          style={{ top: mark.top, height: mark.height, left: mark.left }}
          aria-label={`Verse ${mark.anchor} has ${mark.count === 1 ? "a note" : `${mark.count} notes`}`}
          title={`${mark.count === 1 ? "Your note" : `${mark.count} notes`} on verse ${mark.anchor} · open`}
          onClick={() => onOpen(mark.verse, mark.anchor)}
        />
      ))}
    </div>
  );
}

/** The session trail of followed cross-references, shown on its passages. */
function TrailBar({
  trail,
  onClear,
  book,
  chapter,
  translation,
}: {
  trail: TrailStop[];
  onClear: () => void;
  book: string;
  chapter: number;
  translation: Translation;
}) {
  const [message, setMessage] = useState("");
  const href = (stop: TrailStop) =>
    chapterHref(
      stop.book,
      stop.chapter,
      referenceTranslation(translation, stop.book, stop.chapter),
      stop.verse,
    );
  async function saveToNote() {
    const start = trail[0];
    try {
      const existing = (await readRecords<NoteRecord>("note"))
        .filter(
          (note) =>
            note.book === start.book &&
            note.chapter === start.chapter &&
            note.verse === start.verse &&
            !note.translation &&
            (note.anchor ?? String(note.verse)) === String(start.verse),
        )
        .sort((a, b) => b.modifiedAt.localeCompare(a.modifiedAt))[0];
      await saveNote(
        {
          id: existing?.id ?? `note:${crypto.randomUUID()}`,
          type: "note",
          book: start.book,
          chapter: start.chapter,
          verse: start.verse,
          text: appendTrail(existing?.text ?? "", trail),
          modifiedAt: new Date().toISOString(),
        },
        existing?.modifiedAt,
      );
      setMessage(`Saved to your note on ${stopLabel(start)}.`);
    } catch {
      setMessage("The trail couldn’t be saved to a note.");
    }
  }
  return (
    <nav className="chapter-chips trail-bar" aria-label="Reference trail">
      <span className="trail-caption">
        This tab only · Save to keep the trail in your library.
      </span>
      <ol>
        {trail.map((stop, index) => {
          const here = stop.book === book && stop.chapter === chapter;
          return (
            <li key={`${index}:${stop.book}.${stop.chapter}.${stop.verse}`}>
              <a
                className="chip"
                href={href(stop)}
                aria-current={here ? "location" : undefined}
              >
                <span className="chip-number" aria-hidden="true">
                  {index + 1}
                </span>
                {stopLabel(stop)}
              </a>
            </li>
          );
        })}
      </ol>
      <span className="trail-actions">
        <button
          className="text-link"
          title={`Append to the note on ${stopLabel(trail[0])}`}
          onClick={saveToNote}
        >
          Save to note
        </button>
        <CollectButton
          className="text-link collect-inline"
          label="Add to collection"
          item={{ kind: "trail", stops: trail }}
        />
        <button
          className="text-link"
          onClick={() => {
            writeTrail([]);
            onClear();
          }}
        >
          Clear
        </button>
      </span>
      <span className="sr-only" role="status">
        {message}
      </span>
      {message && (
        <span className="trail-message" aria-hidden="true">
          {message}
        </span>
      )}
    </nav>
  );
}

/** Verse actions sit outside the scrolling passage. */
export function VerseToolbar({
  anchor,
  verse,
  label,
  book,
  chapter,
  translation,
  scope,
  text,
  color,
  supported,
  focusOnOpen,
  panelOpen,
  onNote,
  onStudy,
  onClose,
}: {
  anchor: string;
  verse: number;
  label: string;
  book: string;
  chapter: number;
  translation: Translation;
  scope?: Translation;
  text: string;
  color?: HighlightColor;
  supported: boolean;
  focusOnOpen: boolean;
  panelOpen: boolean;
  onNote: () => void;
  onStudy: () => void;
  onClose: () => void;
}) {
  const bar = useRef<HTMLDivElement>(null),
    [colors, setColors] = useState(false),
    [status, setStatus] = useState("");
  const name = `${findBook(book, translation)?.name ?? book} ${chapter}:${label}`;
  useLayoutEffect(() => {
    document.getElementById(`v${anchor}`)?.scrollIntoView({ block: "nearest" });
  }, [anchor]);
  useEffect(() => {
    if (focusOnOpen)
      bar.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [focusOnOpen, anchor]);
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector(":popover-open, dialog[open]") ||
        (event.target as Element | null)?.closest?.(
          "#study-panel, #navigation-pane",
        )
      )
        return;
      // Runs before the reader's own Esc handling, which closes the panel.
      event.preventDefault();
      if (colors) setColors(false);
      else onClose();
    }
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [colors, onClose]);
  async function highlight(value: HighlightColor | null) {
    try {
      await setVerseHighlight({ book, chapter, verse, scope, anchor }, value);
      setStatus(value ? `Highlighted ${value}.` : "Highlight cleared.");
      setColors(false);
    } catch {
      setStatus("The highlight couldn’t be saved.");
    }
  }
  return (
    <div
      ref={bar}
      className="verse-toolbar"
      data-panel={panelOpen || undefined}
      role="toolbar"
      aria-label={`Verse ${label} actions`}
      onKeyDown={(event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key))
          return;
        const buttons = Array.from(
          bar.current?.querySelectorAll<HTMLButtonElement>(
            ":scope > .verse-toolbar-row > button, :scope > .verse-toolbar-row > .highlight-row > button",
          ) ?? [],
        );
        const index = buttons.indexOf(
          document.activeElement as HTMLButtonElement,
        );
        if (index === -1) return;
        event.preventDefault();
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? buttons.length - 1
              : (index +
                  (event.key === "ArrowRight" ? 1 : -1) +
                  buttons.length) %
                buttons.length;
        buttons[next]?.focus();
      }}
    >
      <div className="verse-toolbar-row">
        <span className="toolbar-reference">{name}</span>
        {colors ? (
          <span
            className="highlight-row"
            role="group"
            aria-label="Highlight color"
          >
            {highlightColors.map((value) => (
              <button
                key={value}
                className="highlight-choice"
                data-color={value}
                aria-label={`${value} highlight`}
                aria-pressed={color === value}
                onClick={() => highlight(value)}
              >
                {color === value && <Check size={15} />}
              </button>
            ))}
            {color && (
              <button className="toolbar-text" onClick={() => highlight(null)}>
                Clear
              </button>
            )}
            <button
              className="toolbar-text"
              aria-label="Back to verse actions"
              onClick={() => setColors(false)}
            >
              Back
            </button>
          </span>
        ) : (
          <>
            <button
              aria-label={color ? `Highlight (${color})` : "Highlight"}
              title="Highlight"
              data-active={!!color || undefined}
              onClick={() => setColors(true)}
            >
              <Highlighter size={17} aria-hidden="true" />
              <span>Highlight</span>
            </button>
            <button onClick={onNote} title="Add a note">
              <NotebookPen size={17} aria-hidden="true" />
              <span>Note</span>
            </button>
            <button
              title="Copy the verse"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(
                    `${text}\n— ${name} (${translation.toUpperCase()})`,
                  );
                  setStatus(`Copied ${name}.`);
                } catch {
                  setStatus("Copying isn’t available in this browser.");
                }
              }}
            >
              <Copy size={17} aria-hidden="true" />
              <span>Copy</span>
            </button>
            {supported && (
              <button onClick={onStudy} title="Open the Study overview">
                <BookOpen size={17} aria-hidden="true" />
                <span>Study</span>
              </button>
            )}
            <CollectButton
              className="toolbar-collect"
              label="Save"
              bookmark={
                <BookmarkButton
                  book={book}
                  chapter={chapter}
                  translation={translation}
                  verse={verse}
                  anchor={anchor}
                  label="Bookmark"
                />
              }
              item={{
                kind: "verse",
                book,
                chapter,
                verse,
                ...(scope ? { translation: scope } : {}),
                ...(anchor !== String(verse) ? { anchor } : {}),
              }}
            />
            <button
              className="toolbar-close"
              aria-label="Close verse actions"
              title="Close (Esc)"
              onClick={onClose}
            >
              <X size={16} />
            </button>
          </>
        )}
      </div>
      <span className="toolbar-status" role="status">
        {status}
      </span>
    </div>
  );
}
