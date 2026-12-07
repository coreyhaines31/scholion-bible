"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppLink } from "./app-link";
import { useWorkspace } from "./workspace-context";
import { Search as SearchIcon, ArrowRight, ChevronDown, X } from "lucide-react";
import {
  allBooks as books,
  editionBooks,
  editions,
  chapterHref,
  type Translation,
} from "@/lib/model";
import {
  parseReferenceFallback,
  type Reference,
  type SearchPage,
} from "@/lib/search-fallback";
import { TranslationPicker } from "./translation-picker";
import { ChoiceSelect } from "./choice-select";
import { useUrlParameter } from "@/lib/use-url-parameter";
import { writeWorkspaceSession } from "@/lib/workspace-session";
type Result = {
  seq: number;
  key?: string;
  reference?: Reference | null;
  page?: SearchPage;
  error?: string;
  engine?: string;
  milliseconds?: number;
};

export function Search({
  initialQuery = "",
  embedded = false,
}: {
  initialQuery?: string;
  embedded?: boolean;
}) {
  const id = useId();
  const router = useRouter();
  const { pane, search, setSearch, setPane } = useWorkspace();
  const urlQuery = useUrlParameter("q", initialQuery).slice(0, 200);
  const [draft, setQuery] = useState<string | undefined>(undefined),
    [localTranslation, setTranslation] = useState<Translation>("bsb"),
    [localScope, setScope] = useState("all"),
    [localOffset, setOffset] = useState(0),
    [result, setResult] = useState<Result | null>(null),
    [busy, setBusy] = useState(false);
  const query = embedded ? search.query : (draft ?? urlQuery);
  const translation = embedded ? search.translation : localTranslation;
  const scope = embedded ? search.scope : localScope;
  const offset = embedded ? search.offset : localOffset;
  const [selectedHref, setSelectedHref] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const worker = useRef<Worker | null>(null),
    sequence = useRef(0),
    input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (embedded && pane === "search")
      input.current?.focus({ preventScroll: true });
  }, [embedded, pane]);
  useEffect(() => {
    const instance = new Worker(
      new URL("../workers/search-worker.ts", import.meta.url),
    );
    worker.current = instance;
    instance.onmessage = (event) => {
      if (event.data.seq === sequence.current) {
        setResult(event.data);
        setBusy(false);
      }
    };
    instance.onerror = () => {
      setResult({
        seq: sequence.current,
        error: "Search couldn’t start. Reload this page to try again.",
      });
      setBusy(false);
    };
    return () => {
      worker.current = null;
      instance.terminate();
    };
  }, []);
  const requestKey = JSON.stringify([query, translation, scope, offset]);
  useEffect(() => {
    const seq = ++sequence.current;
    if (!query.trim()) return;
    const timeout = window.setTimeout(() => {
      setBusy(true);
      const options = {
        offset,
        limit: 40,
        ...(scope === "OT" || scope === "NT" || scope === "DC"
          ? { testament: scope }
          : scope !== "all"
            ? { book: Number(scope) }
            : {}),
      };
      worker.current?.postMessage({
        seq,
        key: requestKey,
        translation,
        query,
        options,
      });
      if (!embedded) {
        const url = new URL(window.location.href);
        url.searchParams.set("q", query);
        window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      }
    }, 180);
    return () => window.clearTimeout(timeout);
  }, [query, translation, scope, offset, requestKey, embedded]);
  const current =
    result?.key === requestKey || (result?.error && !result.key)
      ? result
      : null;
  const page = current?.page,
    active = query.trim().length > 0;
  let reference = current?.reference;
  if (!reference && active) {
    try {
      reference = parseReferenceFallback(query, editionBooks(translation));
    } catch {
      /* Word searches do not resolve to passages. */
    }
  }
  function changeQuery(value: string) {
    if (embedded) setSearch({ ...search, query: value, offset: 0 });
    else {
      setQuery(value);
      setOffset(0);
    }
    if (!value) {
      setResult(null);
      setBusy(false);
      if (!embedded) window.history.replaceState(null, "", "/search");
    }
  }
  function keepResults(href: string) {
    setSelectedHref(href);
    if (!navigator.onLine)
      writeWorkspaceSession({
        pane: "search",
        search: { query, translation, scope, offset },
      });
    if (!embedded) {
      setSearch({ query, translation, scope, offset });
      setPane("search");
    }
  }
  function changeOffset(value: number) {
    if (embedded) setSearch({ ...search, offset: value });
    else setOffset(value);
  }
  return (
    <div className={embedded ? "pane-search" : "search-interface"}>
      <form
        className="search-form"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (reference) {
            const href = chapterHref(
              books[reference.book - 1].slug,
              reference.chapter,
              translation,
              reference.anchor ?? reference.verse ?? undefined,
            );
            keepResults(href);
            if (navigator.onLine) router.push(href);
            else window.location.assign(href);
          }
        }}
      >
        <label className="sr-only" htmlFor={`${id}-search`}>
          Search the Bible
        </label>
        <SearchIcon size={24} className="search-field-icon" />
        <input
          id={`${id}-search`}
          ref={input}
          type="search"
          autoComplete="off"
          maxLength={200}
          value={query}
          placeholder={
            embedded
              ? "Passage, word, or Strong’s…"
              : "A passage, a word, a connection…"
          }
          onChange={(event) => changeQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && query) {
              event.preventDefault();
              event.stopPropagation();
              changeQuery("");
            } else if (event.key === "ArrowDown" && page?.hits.length) {
              event.preventDefault();
              input.current
                ?.closest(".pane-search, .search-interface")
                ?.querySelector<HTMLAnchorElement>(".search-result")
                ?.focus();
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="icon-button"
            aria-label="Clear search"
            onClick={() => {
              changeQuery("");
              input.current?.focus();
            }}
          >
            <X size={20} />
          </button>
        )}
      </form>
      {embedded && (
        <button
          className="search-filter-toggle"
          aria-expanded={filtersOpen}
          aria-controls={`${id}-filters`}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          {translation.toUpperCase()} ·{" "}
          {scope === "all"
            ? "Whole Bible"
            : scope === "OT"
              ? "Old Testament"
              : scope === "NT"
                ? "New Testament"
                : scope === "DC"
                  ? "Additional books"
                  : books.find((book) => String(book.order) === scope)?.name}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      )}
      <div
        id={`${id}-filters`}
        className="search-filters"
        hidden={embedded && !filtersOpen}
      >
        <div>
          <span className="field-label">Translation</span>
          <TranslationPicker
            value={translation}
            onChange={(value) => {
              if (embedded)
                setSearch({
                  ...search,
                  translation: value,
                  scope: "all",
                  offset: 0,
                });
              else {
                setTranslation(value);
                setScope("all");
                setOffset(0);
              }
            }}
          />
        </div>
        <div>
          <span className="field-label">Within</span>
          <ChoiceSelect
            label="Search within"
            value={scope}
            onValueChange={(value) => {
              if (embedded) setSearch({ ...search, scope: value, offset: 0 });
              else {
                setScope(value);
                setOffset(0);
              }
            }}
            options={[
              { value: "all", label: "Whole edition" },
              ...["OT", "NT", "DC"]
                .filter((testament) =>
                  editionBooks(translation).some(
                    (book) => book.testament === testament,
                  ),
                )
                .map((testament) => ({
                  value: testament,
                  label:
                    testament === "OT"
                      ? "Old Testament"
                      : testament === "NT"
                        ? "New Testament"
                        : "Additional books",
                })),
              ...editionBooks(translation).map((book) => ({
                value: String(book.order),
                label: book.name,
              })),
            ]}
          />
        </div>
      </div>
      {editions[translation].referenceSystem !== "kjv" && (
        <p className="source-credit">
          English text search follows this edition’s numbering.
          Original-language search is available in editions with a verified
          canonical alignment.
        </p>
      )}
      {!active && (
        <div className="search-intro">
          <p className="eyebrow">A few ways in</p>
          <div className="search-suggestions">
            {[
              "John 3:16",
              "light",
              '"in the beginning"',
              "G3056",
              "H7225",
              "lemma:λόγος",
            ].map((value) => (
              <button
                className="button"
                key={value}
                onClick={() => changeQuery(value)}
              >
                {value}
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
          <details className="search-help">
            <summary>Search tips</summary>
            <p>
              Use quotation marks for a phrase, a minus sign to exclude a word,
              and * for a word beginning. Try <code>love -world book:john</code>
              . Enter a Strong’s ID or <code>lemma:λόγος</code> to follow the
              source language. Lexical results use the Berean alignment even
              when the displayed English translation changes.
            </p>
          </details>
        </div>
      )}
      <div className="search-status" role="status" aria-live="polite">
        {reference
          ? "Press Enter to open this passage."
          : busy && active
            ? "Searching the text…"
            : current?.error && active
              ? current.error
              : page && active
                ? `${page.total.toLocaleString()} ${page.total === 1 ? "verse" : "verses"} · ${translation.toUpperCase()}`
                : ""}
      </div>
      {active && reference && (
        <AppLink
          prefetch={false}
          className="reference-jump"
          href={chapterHref(
            books[reference.book - 1].slug,
            reference.chapter,
            translation,
            reference.anchor ?? reference.verse ?? undefined,
          )}
          onClick={(event) => {
            if (
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            )
              keepResults(event.currentTarget.getAttribute("href")!);
          }}
        >
          <div>
            <span className="eyebrow">Open the passage</span>
            <h2>
              {books[reference.book - 1].name} {reference.chapter}
              {reference.verse ? `:${reference.anchor ?? reference.verse}` : ""}
            </h2>
          </div>
          <ArrowRight size={24} />
        </AppLink>
      )}
      {active && page && (
        <div
          className="search-results"
          data-search-engine={current?.engine}
          aria-busy={busy}
        >
          {page.hits.map((hit) => (
            <AppLink
              prefetch={false}
              key={`${hit.book}.${hit.chapter}.${hit.anchor ?? hit.verse}`}
              className="search-result"
              href={chapterHref(
                books[hit.book - 1].slug,
                hit.chapter,
                translation,
                hit.anchor ?? hit.verse,
              )}
              aria-current={
                selectedHref ===
                chapterHref(
                  books[hit.book - 1].slug,
                  hit.chapter,
                  translation,
                  hit.anchor ?? hit.verse,
                )
                  ? "location"
                  : undefined
              }
              onClick={(event) => {
                if (
                  !event.metaKey &&
                  !event.ctrlKey &&
                  !event.shiftKey &&
                  !event.altKey
                )
                  keepResults(event.currentTarget.getAttribute("href")!);
              }}
            >
              <div className="result-reference">
                {books[hit.book - 1].name} {hit.chapter}:
                {hit.anchor ?? hit.label ?? hit.verse}
                <span>{translation.toUpperCase()}</span>
              </div>
              <p>
                {hit.text ||
                  "No text at this verse position in this translation."}
              </p>
              {hit.sourceReference && (
                <small className="muted">
                  Source reference: {hit.sourceReference}
                </small>
              )}
            </AppLink>
          ))}
          {page.total === 0 && !reference && !busy && (
            <div className="empty-state">
              <h3>Keep following the thread.</h3>
              <p className="muted">
                No verses match this search. Try a shorter phrase or a wider
                book selection.
              </p>
            </div>
          )}
          {page.total > 40 && (
            <nav className="pagination" aria-label="Search results">
              <button
                className="button"
                disabled={offset === 0 || busy}
                onClick={() => changeOffset(Math.max(0, offset - 40))}
              >
                Previous
              </button>
              <span>
                {offset + 1}–{Math.min(offset + 40, page.total)} of{" "}
                {page.total.toLocaleString()}
              </span>
              <button
                className="button"
                disabled={offset + 40 >= page.total || busy}
                onClick={() => changeOffset(offset + 40)}
              >
                Next
              </button>
            </nav>
          )}
        </div>
      )}
    </div>
  );
}
