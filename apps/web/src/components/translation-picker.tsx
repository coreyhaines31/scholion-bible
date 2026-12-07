"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import {
  editions,
  translationIds,
  translations,
  type Translation,
} from "@/lib/model";
import { usePopover } from "./use-popover";

export function TranslationPicker({
  value,
  onChange,
  available = Object.keys(translations) as Translation[],
  label = "Bible translation",
}: {
  value: Translation;
  onChange: (value: Translation) => void;
  available?: Translation[];
  label?: string;
}) {
  const { id, trigger, content, position } = usePopover("center");
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const matches = available.filter((code) =>
    `${editions[code].title} ${editions[code].abbreviation}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function choose(code: Translation) {
    content.current?.hidePopover();
    trigger.current?.focus({ preventScroll: true });
    if (value !== code) onChange(code);
  }
  return (
    <div className="choice-select compact translation-choice">
      <button
        ref={trigger}
        type="button"
        className="choice-trigger"
        aria-label={`${label}: ${editions[value].title}`}
        aria-haspopup="dialog"
        popoverTarget={id}
      >
        <span>{editions[value].abbreviation}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <div
        ref={content}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={label}
        className="reader-popover edition-picker"
        onToggle={(event) => {
          position();
          if (event.newState === "open") {
            setQuery("");
            requestAnimationFrame(() =>
              input.current?.focus({ preventScroll: true }),
            );
          }
        }}
      >
        <div className="search-form edition-search">
          <Search size={17} aria-hidden="true" />
          <input
            ref={input}
            type="search"
            aria-label="Find a translation"
            placeholder="Find a translation…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                content.current
                  ?.querySelector<HTMLButtonElement>(".edition-option")
                  ?.focus();
              }
              if (event.key === "Enter" && matches[0]) choose(matches[0]);
            }}
          />
        </div>
        <div className="edition-options" aria-label="Available editions">
          {matches.map((code) => (
            <button
              key={code}
              className="edition-option"
              aria-pressed={code === value}
              onClick={() => choose(code)}
            >
              <span>
                <strong>{editions[code].title}</strong>
                <small>
                  {editions[code].abbreviation} · {editions[code].books.length}{" "}
                  {editions[code].books.length === 1 ? "book" : "books"}
                  {editions[code].draft ? " · Draft" : ""}
                </small>
              </span>
              {code === value && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
          {!matches.length && (
            <p className="muted">No translations match “{query}”.</p>
          )}
        </div>
        <a className="edition-catalog-link" href="/bible">
          Browse all {translationIds.length} editions & source notes
        </a>
      </div>
    </div>
  );
}
