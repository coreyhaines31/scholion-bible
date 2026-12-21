"use client";

import { useEffect, useState } from "react";
import { languageName, lexicalId, loadLexicon } from "@/lib/study";
import {
  referenceHref,
  referenceLabel,
  type LexiconGroup,
  type PackedToken,
} from "@/lib/model";
import { useWorkspace } from "./workspace-context";
import { CollectButton } from "./collections";

export function WordStudy({
  token,
  reference,
}: {
  token: PackedToken;
  reference?: { book: string; chapter: number; verse: number };
}) {
  const { setPane, setSearch } = useWorkspace();
  const [result, setResult] = useState<{
    group?: LexiconGroup;
    error?: string;
  }>({});
  const id = lexicalId(token);
  useEffect(() => {
    let active = true;
    if (id)
      loadLexicon(id).then(
        (group) => {
          if (active) setResult({ group });
        },
        (error) => {
          if (active) setResult({ error: error.message });
        },
      );
    return () => {
      active = false;
    };
  }, [id]);
  const group = result.group,
    exact = group?.entries.filter((entry) => token[9].includes(entry.id)) ?? [];
  const entries = exact.length ? exact : (group?.entries ?? []);
  return (
    <>
      <div
        className={`lexicon-word ${token[12] === "greek" ? "" : "hebrew"}`}
        lang={token[12] === "greek" ? "grc" : "he"}
      >
        {token[2]}
      </div>
      <div className="transliteration">
        <span>{token[3]}</span>
        <span>·</span>
        {id && <a href={`/strongs/${id.toLowerCase()}`}>{id}</a>}
        {id && reference && reference.verse > 0 && (
          <CollectButton
            className="text-link collect-inline"
            label="Add to collection"
            item={{
              kind: "word",
              lexicalId: id.toUpperCase(),
              // Cantillation marks have no glyphs in the interface font.
              word:
                token[2]
                  .replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3]/g, "")
                  .slice(0, 80) || id,
              ...reference,
            }}
          />
        )}
      </div>
      <p className="lexicon-meaning">{entries[0]?.gloss || token[6]}</p>
      <p className="lexicon-prose">Selected in this verse: “{token[6]}”</p>
      <dl className="word-facts">
        <div>
          <dt>Language</dt>
          <dd>{languageName(token)}</dd>
        </div>
        <div>
          <dt>Morphology</dt>
          <dd>
            {token[4]}
            {entries[0]?.partOfSpeech ? ` · ${entries[0].partOfSpeech}` : ""}
          </dd>
        </div>
      </dl>
      {token[11] && (
        <p className="source-credit">
          Source alignment note: {token[11].replaceAll("_", " ")}. The nearest
          lexical entries are shown without claiming an exact source join.
        </p>
      )}
      {token[10].length > 0 && (
        <p className="source-credit">
          English supplied by the translation: {token[10].join(", ")}.
        </p>
      )}
      {result.error ? (
        <p role="status">
          {result.error}
          <button
            className="text-link"
            onClick={() => {
              if (id)
                loadLexicon(id).then(
                  (group) => setResult({ group }),
                  (error) => setResult({ error: error.message }),
                );
            }}
          >
            Try again
          </button>
        </p>
      ) : !group ? (
        <p className="muted" role="status">
          Opening the word…
        </p>
      ) : (
        <>
          {entries.map((entry) => (
            <details className="lexicon-definition" key={entry.id}>
              <summary>
                Lexicon definition <span className="pill">{entry.id}</span>
              </summary>
              <div className="definition-text">{entry.definition}</div>
            </details>
          ))}
          <h3 className="panel-subhead">In the Berean alignment</h3>
          <p className="lexicon-prose">
            {group.occurrences.toLocaleString()} tokens in{" "}
            {group.verseCount.toLocaleString()} verses.
          </p>
          <a
            className="text-link"
            href={`/search?q=${id}`}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              )
                return;
              event.preventDefault();
              setSearch({
                query: id ?? "",
                translation: "bsb",
                scope: "all",
                offset: 0,
              });
              setPane("search");
            }}
          >
            Find every occurrence
          </a>
          <div className="word-reference-list">
            {group.references.slice(0, 8).map((ref) => (
              <a className="occurrence" key={ref} href={referenceHref(ref)}>
                <strong>{referenceLabel(ref)}</strong>
              </a>
            ))}
          </div>
          {group.references.length > 8 && (
            <a className="text-link" href={`/strongs/${id?.toLowerCase()}`}>
              Full entry & more passages
            </a>
          )}
        </>
      )}
      <p className="source-credit">
        Berean word alignments (public domain). Lexicon:{" "}
        <a href="https://www.stepbible.org/">STEP Bible</a>, CC BY 4.0. Counts
        describe this alignment corpus.
      </p>
    </>
  );
}
