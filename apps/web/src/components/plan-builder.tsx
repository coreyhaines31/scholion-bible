"use client";
import { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { books, type Art, type Basemap } from "@/lib/model";
import {
  chapterIndex,
  generatePlan,
  type PlanSpec,
  type ReadingDay,
} from "@/lib/plan-engine";
import { PlanReadings } from "./plan-readings";
import { PlanActions } from "./plan-actions";
type Range = {
  firstBook: number;
  firstChapter: number;
  lastBook: number;
  lastChapter: number;
};
type AttachmentChoice = { id: string; label: string };
export function PlanBuilder({
  art,
  maps,
  commentary,
}: {
  art: Art[];
  maps: Basemap[];
  commentary: AttachmentChoice[];
}) {
  const [name, setName] = useState("My reading plan"),
    [mode, setMode] = useState("ranges"),
    [topic, setTopic] = useState("prayer"),
    [ranges, setRanges] = useState<Range[]>([
      { firstBook: 43, firstChapter: 1, lastBook: 43, lastChapter: 21 },
    ]),
    [pace, setPace] = useState(1),
    [attachments, setAttachments] = useState<PlanSpec["attachments"]>([]),
    [attachDay, setAttachDay] = useState(1),
    [attachChoice, setAttachChoice] = useState(`art:${art[0].id}`),
    [preview, setPreview] = useState<{
      spec: PlanSpec;
      days: ReadingDay[];
    } | null>(null),
    [error, setError] = useState("");
  const previewHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!preview) return;
    previewHeading.current?.scrollIntoView({ block: "start" });
    previewHeading.current?.focus({ preventScroll: true });
  }, [preview]);
  const choices = [
    ...art.map((work) => ({
      value: `art:${work.id}`,
      label: `Art · ${work.title}`,
    })),
    ...maps.map((map) => ({
      value: `map:${map.id}`,
      label: `Map · ${map.title}`,
    })),
    ...commentary.map((item) => ({
      value: `commentary:${item.id}`,
      label: `Matthew Henry · ${item.label}`,
    })),
  ];
  function updateRange(index: number, patch: Partial<Range>) {
    setRanges(
      ranges.map((range, i) => (i === index ? { ...range, ...patch } : range)),
    );
  }
  async function build(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const selected =
        mode === "whole"
          ? [{ start: 0, end: 1188 }]
          : mode === "topic"
            ? topic === "prayer"
              ? [1, 23, 27, 46, 51, 91, 103, 139].map((chapter) => ({
                  start: chapterIndex(19, chapter),
                  end: chapterIndex(19, chapter),
                }))
              : [
                  { start: 0, end: 2 },
                  { start: chapterIndex(19, 8), end: chapterIndex(19, 8) },
                  { start: chapterIndex(43, 1), end: chapterIndex(43, 1) },
                ]
            : ranges
                .map((range) => ({
                  start: chapterIndex(range.firstBook, range.firstChapter),
                  end: chapterIndex(range.lastBook, range.lastChapter),
                }))
                .sort((a, b) => a.start - b.start);
      const spec: PlanSpec = {
        version: 1,
        name,
        ranges: selected,
        chaptersPerDay: pace,
        daysPerWeek: 7,
        ...(attachments?.length ? { attachments } : {}),
      };
      setPreview({ spec, days: await generatePlan(spec) });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Check the plan’s ranges and pace.",
      );
    }
  }
  return (
    <>
      <form onSubmit={build} className="plan-builder">
        <div className="builder-main">
          <label className="field-label" htmlFor="plan-name">
            Give it a name
          </label>
          <input
            id="plan-name"
            required
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <fieldset className="builder-fieldset">
            <legend>Choose the readings</legend>
            <div className="builder-mode">
              {[
                ["ranges", "By book or chapter"],
                ["whole", "The whole Bible"],
                ["topic", "From a topic list"],
              ].map(([value, label]) => (
                <label key={value}>
                  <input
                    type="radio"
                    name="selection"
                    checked={mode === value}
                    onChange={() => setMode(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          {mode === "ranges" && (
            <>
              {ranges.map((range, index) => (
                <fieldset className="range-fields" key={index}>
                  <legend>Range {index + 1}</legend>
                  <div>
                    <label>
                      From book
                      <select
                        value={range.firstBook}
                        onChange={(event) =>
                          updateRange(index, {
                            firstBook: Number(event.target.value),
                            firstChapter: 1,
                          })
                        }
                      >
                        {books.map((book) => (
                          <option key={book.slug} value={book.order}>
                            {book.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Chapter
                      <input
                        type="number"
                        min={1}
                        max={books[range.firstBook - 1].chapters}
                        value={range.firstChapter}
                        onChange={(event) =>
                          updateRange(index, {
                            firstChapter: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                  <div>
                    <label>
                      Through book
                      <select
                        value={range.lastBook}
                        onChange={(event) =>
                          updateRange(index, {
                            lastBook: Number(event.target.value),
                            lastChapter:
                              books[Number(event.target.value) - 1].chapters,
                          })
                        }
                      >
                        {books.map((book) => (
                          <option key={book.slug} value={book.order}>
                            {book.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Chapter
                      <input
                        type="number"
                        min={1}
                        max={books[range.lastBook - 1].chapters}
                        value={range.lastChapter}
                        onChange={(event) =>
                          updateRange(index, {
                            lastChapter: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                  </div>
                  {ranges.length > 1 && (
                    <button
                      className="text-link"
                      type="button"
                      onClick={() =>
                        setRanges(ranges.filter((_, i) => i !== index))
                      }
                    >
                      Remove range
                    </button>
                  )}
                </fieldset>
              ))}
              <button
                type="button"
                className="button"
                disabled={ranges.length >= 66}
                onClick={() =>
                  setRanges([
                    ...ranges,
                    {
                      firstBook: 19,
                      firstChapter: 23,
                      lastBook: 19,
                      lastChapter: 23,
                    },
                  ])
                }
              >
                <Plus size={17} />
                Add a range
              </button>
            </>
          )}
          {mode === "topic" && (
            <label className="field-label">
              Topic
              <select
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
              >
                <option value="prayer">Trust & prayer · eight Psalms</option>
                <option value="beginnings">
                  Creation & beginnings · Genesis 1–3, Psalm 8, John 1
                </option>
              </select>
            </label>
          )}
          <p className="source-credit">
            Whole chapters in canonical order. Overlapping selections count
            once.
          </p>
          <label className="field-label" htmlFor="chapters-per-reading">
            Chapters per reading
          </label>
          <select
            id="chapters-per-reading"
            value={pace}
            onChange={(event) => setPace(Number(event.target.value))}
          >
            {Array.from({ length: 10 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1} {i === 0 ? "chapter" : "chapters"}
              </option>
            ))}
          </select>
          <details className="builder-attachments">
            <summary>Add commentary, a map, or art</summary>
            <div className="attachment-fields">
              <label>
                Reading number
                <input
                  type="number"
                  min="1"
                  max="1189"
                  value={attachDay}
                  onChange={(event) => setAttachDay(Number(event.target.value))}
                />
              </label>
              <label>
                Attachment
                <select
                  value={attachChoice}
                  onChange={(event) => setAttachChoice(event.target.value)}
                >
                  {choices.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="button"
                disabled={(attachments?.length ?? 0) >= 128}
                onClick={() => {
                  const [kind, id] = attachChoice.split(":");
                  setAttachments([
                    ...(attachments ?? []),
                    {
                      day: attachDay - 1,
                      kind: kind as "art" | "map" | "commentary",
                      id,
                    },
                  ]);
                }}
              >
                Attach
              </button>
            </div>
            {attachments?.map((attachment, index) => (
              <p className="attached-item" key={index}>
                <span>
                  Reading {attachment.day + 1} ·{" "}
                  {
                    choices.find(
                      (choice) =>
                        choice.value === `${attachment.kind}:${attachment.id}`,
                    )?.label
                  }
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Remove attachment"
                  onClick={() =>
                    setAttachments(attachments.filter((_, i) => i !== index))
                  }
                >
                  <X size={17} />
                </button>
              </p>
            ))}
          </details>
          <button className="button primary" type="submit">
            Preview the plan
          </button>
          {error && (
            <p className="form-message" role="alert">
              {error}
            </p>
          )}
        </div>
        <aside className="builder-aside">
          <p className="eyebrow">A plan you can return to.</p>
          <h2>Leave a little room.</h2>
          <p className="muted">
            Choose the readings first. Set your weekly pace and start date after
            previewing the plan.
          </p>
          <p className="muted">
            You can share the readings, keep progress in this browser, and catch
            up without starting over.
          </p>
        </aside>
      </form>
      {preview && (
        <section className="plan-preview" id="plan-preview">
          <p className="eyebrow">Your plan preview</p>
          <h2 ref={previewHeading} tabIndex={-1}>
            {preview.spec.name}
          </h2>
          <p className="muted">
            {preview.days.length} readings ·{" "}
            {preview.days.reduce(
              (total, day) => total + day.chapters.length,
              0,
            )}{" "}
            chapters
          </p>
          <div className="plan-detail-grid">
            <PlanReadings days={preview.days} />
            <PlanActions spec={preview.spec} />
          </div>
        </section>
      )}
    </>
  );
}
