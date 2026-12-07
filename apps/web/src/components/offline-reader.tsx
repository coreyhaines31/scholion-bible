"use client";
import { useEffect, useState } from "react";
import { Reader } from "./reader";
import { PlanActions } from "./plan-actions";
import { PlanReadings } from "./plan-readings";
import {
  editionBooks,
  chapterNumbers,
  translationIds,
  translationPassage,
  studyAvailable,
  chapterHref,
  findBook,
  isTranslation,
  type Chapter,
  type LanguageChapter,
  type LexiconGroup,
  type Translation,
} from "@/lib/model";
import { downloadKey } from "@/lib/offline";
import { chooseOpening, dailySelection } from "@/lib/daily";
import { DailyDiscovery } from "./daily-discovery";
import { decodePlan, planDays, type PlanSpec } from "@/lib/plan-engine";
import { loadLexicon } from "@/lib/study";
type State =
  | {
      kind: "chapter";
      book: string;
      chapter: number;
      translation: Translation;
      chapters: Partial<Record<Translation, Chapter>>;
      language: LanguageChapter;
      available: Translation[];
    }
  | { kind: "word"; group: LexiconGroup }
  | { kind: "plan"; spec: PlanSpec }
  | { kind: "browse"; translation: Translation; book?: string }
  | { kind: "error"; message: string };
export function OfflineReader() {
  const [state, setState] = useState<State | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      const url = new URL(window.location.href),
        parts = url.pathname.split("/").filter(Boolean);
      if (parts[0] === "plans" && parts[1] === "import") {
        const spec = decodePlan(url.searchParams.get("plan") ?? "");
        return { kind: "plan", spec } as State;
      }
      if (parts[0] === "strongs" && /^[gh][1-9]\d*$/.test(parts[1] ?? ""))
        return { kind: "word", group: await loadLexicon(parts[1]) } as State;
      let saved: Translation[] = [];
      try {
        saved = (
          JSON.parse(localStorage.getItem(downloadKey) ?? "null")
            ?.translations ?? []
        ).filter((code: string) => isTranslation(code));
      } catch {
        /* An interrupted download does not replace the last saved pack. */
      }
      const opening = chooseOpening(url.searchParams.get("after") ?? undefined),
        translation = isTranslation(parts[1] ?? "")
          ? (parts[1] as Translation)
          : saved.includes("bsb")
            ? "bsb"
            : (saved[0] ?? "bsb"),
        destination = translationPassage(
          translation,
          opening.book,
          opening.chapter,
        ),
        slug = parts[2] ?? (parts.length ? undefined : destination.book),
        chapter = Number(parts[3] ?? (parts.length ? 0 : destination.chapter));
      if (!slug || !chapter)
        return { kind: "browse", translation, book: slug } as State;
      const book = findBook(slug, translation);
      if (
        !book ||
        chapter < 1 ||
        !book.verseCounts[chapter - 1] ||
        !Number.isInteger(chapter)
      )
        throw new Error("That chapter is outside this Bible.");
      async function json<T>(path: string): Promise<T> {
        const response = await fetch(path);
        if (!response.ok)
          throw new Error(
            "This chapter is not saved yet. Connect once and choose a translation in Offline & settings.",
          );
        return response.json() as Promise<T>;
      }
      const primary = await json<Chapter>(
          `/data/translations/${translation}/${slug}/${chapter}.json`,
        ),
        chapters: Partial<Record<Translation, Chapter>> = {
          [translation]: primary,
        };
      let language: LanguageChapter;
      try {
        if (!studyAvailable(translation, slug))
          throw new Error("Source numbering");
        language = await json<LanguageChapter>(
          `/data/language/${slug}/${chapter}.json`,
        );
      } catch {
        language = {
          book: slug,
          chapter,
          verses: primary.verses.map((verse) => ({
            verse: verse.verse,
            tokens: [],
          })),
        };
      }
      return {
        kind: "chapter",
        book: slug,
        chapter,
        translation,
        chapters,
        language,
        available: saved.length
          ? saved
          : translationIds.filter((code) => Object.hasOwn(chapters, code)),
      } as State;
    }
    load().then(
      (value) => {
        if (active) setState(value);
      },
      (error) => {
        if (active) setState({ kind: "error", message: error.message });
      },
    );
    return () => {
      active = false;
    };
  }, []);
  if (!state)
    return (
      <main id="main-content" className="page-shell narrow-page">
        <p className="eyebrow">The text, kept with you</p>
        <h1>Opening your Bible…</h1>
      </main>
    );
  if (state.kind === "chapter")
    return (
      <Reader
        offlineMode
        availableTranslations={state.available}
        book={findBook(state.book, state.translation)!}
        chapter={state.chapter}
        translation={state.translation}
        chapters={state.chapters}
        language={state.language}
        intro={
          <div className="offline-reading-notice">
            Reading from your saved Bible{" "}
            <a className="text-link" href="/settings">
              Offline & settings
            </a>
          </div>
        }
        context={<DailyDiscovery selection={dailySelection()} />}
      />
    );
  if (state.kind === "plan")
    return (
      <main id="main-content" className="page-shell workspace-page">
        <p className="eyebrow">A shared reading plan</p>
        <h1>{state.spec.name}</h1>
        <div className="plan-detail-grid">
          <PlanReadings days={planDays(state.spec)} />
          <PlanActions spec={state.spec} label="Add to my plans" />
        </div>
      </main>
    );
  if (state.kind === "word")
    return (
      <main id="main-content" className="page-shell narrow-page">
        <p className="eyebrow">The lexicon · {state.group.id}</p>
        <h1>{state.group.entries[0].lemma}</h1>
        <p className="lexicon-meaning">{state.group.entries[0].gloss}</p>
        {state.group.entries.map((entry) => (
          <details className="lexicon-definition" key={entry.id} open>
            <summary>
              {entry.id} · {entry.transliteration}
            </summary>
            <div className="definition-text">{entry.definition}</div>
          </details>
        ))}
        <p className="muted">
          {state.group.occurrences} tokens in {state.group.verseCount} verses of
          the Berean alignment.
        </p>
        <a className="button" href={`/search?q=${state.group.id}`}>
          Find every occurrence
        </a>
        <p className="source-credit">
          STEP Bible · CC BY 4.0. <a href="/credits">Sources</a>.
        </p>
      </main>
    );
  if (state.kind === "error")
    return (
      <main id="main-content" className="page-shell narrow-page">
        <h1>A little more to bring along.</h1>
        <p className="muted">{state.message}</p>
        <div className="hero-actions">
          <a className="button primary" href="/bible">
            Browse the Bible
          </a>
          <a className="button" href="/settings">
            Offline & settings
          </a>
        </div>
      </main>
    );
  const book = state.book && findBook(state.book, state.translation);
  return (
    <main id="main-content" className="page-shell">
      <p className="eyebrow">
        Your saved Bible · {state.translation.toUpperCase()}
      </p>
      <h1>{book ? book.name : "Open the Bible."}</h1>
      <p className="muted">
        Choose a chapter from a translation saved on this device.
      </p>
      {book ? (
        <div className="chapter-grid">
          {chapterNumbers(book).map((number) => (
            <a
              className="chapter-choice"
              href={chapterHref(book.slug, number, state.translation)}
              key={number}
            >
              {number}
            </a>
          ))}
        </div>
      ) : (
        <div className="book-grid">
          {editionBooks(state.translation).map((book) => (
            <a
              key={book.slug}
              href={`/bible/${state.translation}/${book.slug}`}
            >
              {book.name}
            </a>
          ))}
        </div>
      )}
    </main>
  );
}
