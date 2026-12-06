"use client";
import { useRef, useState } from "react";
import { X, Expand } from "lucide-react";
import { chapterHref, type Art } from "@/lib/model";

export function ArtGallery({
  works,
  compact = false,
}: {
  works: Art[];
  compact?: boolean;
}) {
  const [selected, setSelected] = useState<Art | null>(null),
    dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <div className={`art-grid ${compact ? "compact" : ""}`}>
        {works.map((work) => (
          <figure className="artwork" key={work.id} id={`art-${work.id}`}>
            <button
              className="artwork-image"
              aria-label={`Enlarge ${work.title}`}
              onClick={() => {
                setSelected(work);
                dialog.current?.showModal();
              }}
            >
              <img
                src={`/${work.image}`}
                width={work.width}
                height={work.height}
                alt={work.title}
                loading="lazy"
              />
              <span className="artwork-expand">
                <Expand size={17} />
              </span>
            </button>
            <figcaption>
              <h3>{work.title}</h3>
              <p>
                {work.artist} · {work.date}
              </p>
              <div className="art-passages">
                {work.passages.map((passage, i) => (
                  <a
                    className="text-link"
                    key={i}
                    href={chapterHref(
                      passage.bookSlug,
                      passage.chapter,
                      "bsb",
                      passage.startVerse,
                    )}
                  >
                    {passage.book} {passage.chapter}:{passage.startVerse}
                    {passage.endVerse !== passage.startVerse
                      ? `–${passage.endVerse}`
                      : ""}
                    {passage.relation === "thematic" ? " · thematic" : ""}
                  </a>
                ))}
              </div>
              <p className="source-credit">
                <a href={work.sourceUrl}>Source</a> ·{" "}
                <a href={work.licenseUrl}>{work.license}</a>
              </p>
            </figcaption>
          </figure>
        ))}
      </div>
      {!works.length && (
        <div className="empty-state">
          <h3>A little room for more art.</h3>
          <p className="muted">
            No artwork is curated for this chapter yet. Explore the library or
            follow the places in the passage.
          </p>
          <a className="text-link" href="/explore#art">
            Browse the art library
          </a>
        </div>
      )}
      <dialog className="art-dialog" ref={dialog} aria-labelledby="art-title">
        <div className="dialog-top">
          <p className="eyebrow">Art alongside Scripture</p>
          <button
            className="icon-button"
            aria-label="Close artwork"
            onClick={() => dialog.current?.close()}
          >
            <X size={22} />
          </button>
        </div>
        {selected && (
          <>
            <img
              className="enlarged-art"
              src={`/${selected.image}`}
              alt={selected.title}
              width={selected.width}
              height={selected.height}
            />
            <h2 id="art-title">{selected.title}</h2>
            <p>
              {selected.artist} · {selected.date}
            </p>
            <p className="source-credit">
              {selected.credit}
              <br />
              {selected.interpretation}
              <br />
              <a href={selected.sourceUrl}>Source record</a> ·{" "}
              <a href={selected.licenseUrl}>{selected.license}</a>
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
