"use client";
import { useRef, useState } from "react";
import { X, Copy, ArrowRight } from "lucide-react";
import {
  generatePlan,
  sharePlan,
  localDate,
  type PlanSpec,
} from "@/lib/plan-engine";
import {
  getRecord,
  insertRecordIfMissing,
  type SavedPlan,
} from "@/lib/storage";

export function PlanActions({
  spec,
  slug,
  label = "Start this plan",
}: {
  spec: PlanSpec;
  slug?: string;
  label?: string;
}) {
  const [startDate, setStartDate] = useState(spec.startDate ?? ""),
    [daysPerWeek, setDaysPerWeek] = useState(spec.daysPerWeek),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [url, setUrl] = useState("");
  const dialog = useRef<HTMLDialogElement>(null),
    link = useRef<HTMLInputElement>(null);
  function chosenSpec(): PlanSpec {
    const value = { ...spec, daysPerWeek };
    delete value.startDate;
    if (startDate) value.startDate = startDate;
    return value;
  }
  async function start() {
    setBusy(true);
    setMessage("");
    try {
      const id = `plan:${slug ?? crypto.randomUUID()}`,
        previous = await getRecord(id);
      if (!previous) {
        const plan = chosenSpec(),
          record: SavedPlan = {
            id,
            type: "plan",
            spec: plan,
            days: await generatePlan(plan),
            completed: [],
            modifiedAt: new Date().toISOString(),
            ...(slug ? { slug } : {}),
          };
        await insertRecordIfMissing(record);
      }
      window.location.href = `/plans?active=${encodeURIComponent(id)}`;
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "The plan couldn’t be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function share() {
    setMessage("");
    try {
      const encoded = await sharePlan(chosenSpec());
      setUrl(`${window.location.origin}/plans/import?plan=${encoded}`);
      dialog.current?.showModal();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "The link couldn’t be created.",
      );
    }
  }
  return (
    <div className="plan-start-card">
      <p className="eyebrow">Make a little room.</p>
      <h3>At your pace.</h3>
      <label className="field-label" htmlFor={`plan-days-${slug ?? "custom"}`}>
        Days per week
      </label>
      <select
        id={`plan-days-${slug ?? "custom"}`}
        value={daysPerWeek}
        onChange={(event) => setDaysPerWeek(Number(event.target.value))}
      >
        {[7, 6, 5, 4, 3, 2, 1].map((value) => (
          <option value={value} key={value}>
            {value} {value === 1 ? "day" : "days"} ·{" "}
            {value === 7
              ? "every day"
              : value === 6
                ? "Mon–Sat"
                : value === 5
                  ? "Mon–Fri"
                  : value === 4
                    ? "Mon, Tue, Thu, Fri"
                    : value === 3
                      ? "Mon, Wed, Fri"
                      : value === 2
                        ? "Mon & Thu"
                        : "Monday"}
          </option>
        ))}
      </select>
      <label className="field-label" htmlFor={`plan-date-${slug ?? "custom"}`}>
        Start date <small className="muted">optional</small>
      </label>
      <input
        id={`plan-date-${slug ?? "custom"}`}
        type="date"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        max="9999-12-31"
      />
      <div className="date-shortcuts">
        <button className="text-link" onClick={() => setStartDate(localDate())}>
          Start today
        </button>
        <button className="text-link" onClick={() => setStartDate("")}>
          Rolling start
        </button>
      </div>
      <p className="source-credit">
        {startDate
          ? "Readings fall on the selected weekdays. Catch up whenever you need to."
          : "No dates to keep up with. Open the next reading when you’re ready."}
      </p>
      <button className="button primary" disabled={busy} onClick={start}>
        {busy ? "Saving…" : label}
        <ArrowRight size={17} />
      </button>
      <button className="button" onClick={share}>
        Share the plan
      </button>
      <p className="source-credit">
        Progress stays in this browser. A shared link contains the plan’s
        readings and pace.
      </p>
      {message && (
        <p className="form-message" role="status">
          {message}
        </p>
      )}
      <dialog
        className="share-dialog"
        ref={dialog}
        aria-labelledby="share-title"
      >
        <div className="dialog-top">
          <h2 id="share-title">A little reading, shared.</h2>
          <button
            className="icon-button"
            aria-label="Close sharing"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <p className="muted">
          The link previews the plan before adding it. Your notes and progress
          stay with you.
        </p>
        <label htmlFor="plan-share-link" className="field-label">
          Plan link
        </label>
        <input
          ref={link}
          id="plan-share-link"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          className="button primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setMessage("Link copied.");
            } catch {
              link.current?.focus();
              link.current?.select();
              setMessage("Select and copy the link above.");
            }
          }}
        >
          <Copy size={17} />
          Copy link
        </button>
        <p role="status">{message}</p>
      </dialog>
    </div>
  );
}
