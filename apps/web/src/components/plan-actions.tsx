"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [startDate, setStartDate] = useState(spec.startDate ?? ""),
    [daysPerWeek, setDaysPerWeek] = useState(spec.daysPerWeek),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [shared, setShared] = useState<{ spec: string; url: string } | null>(null);
  const url = shared?.spec === JSON.stringify(chosenSpec()) ? shared.url : "";
  const link = useRef<HTMLInputElement>(null),
    shareTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (url) link.current?.focus();
  }, [url]);
  function resetSharing() {
    setShared(null);
    setMessage("");
  }
  function closeSharing() {
    resetSharing();
    shareTrigger.current?.focus({ preventScroll: true });
  }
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
      const href = `/plans?active=${encodeURIComponent(id)}`;
      if (navigator.onLine) router.push(href);
      else window.location.assign(href);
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
      const plan = chosenSpec();
      const encoded = await sharePlan(plan);
      setShared({
        spec: JSON.stringify(plan),
        url: `${window.location.origin}/plans/import?plan=${encoded}`,
      });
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
      <h3>Schedule</h3>
      <label className="field-label" htmlFor={`plan-days-${slug ?? "custom"}`}>
        Days per week
      </label>
      <select
        id={`plan-days-${slug ?? "custom"}`}
        value={daysPerWeek}
        onChange={(event) => {
          setDaysPerWeek(Number(event.target.value));
          resetSharing();
        }}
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
        onChange={(event) => {
          setStartDate(event.target.value);
          resetSharing();
        }}
        max="9999-12-31"
      />
      <div className="date-shortcuts">
        <button
          className="text-link"
          onClick={() => {
            setStartDate(localDate());
            resetSharing();
          }}
        >
          Start today
        </button>
        <button
          className="text-link"
          onClick={() => {
            setStartDate("");
            resetSharing();
          }}
        >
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
      <button className="button" ref={shareTrigger} onClick={share}>
        Share plan
      </button>
      <p className="source-credit">
        Progress stays in this browser. A shared link contains the plan’s
        readings and pace.
      </p>
      {url && (
        <section
          className="plan-share"
          aria-labelledby="share-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeSharing();
            }
          }}
        >
          <div className="plan-share-heading">
            <h4 id="share-title">Share this plan</h4>
            <button
              className="icon-button"
              aria-label="Close sharing"
              onClick={closeSharing}
            >
              <X size={20} />
            </button>
          </div>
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
          <p className="source-credit">
            The link shares the readings and schedule. Your notes and progress
            stay private.
          </p>
        </section>
      )}
      {message && (
        <p className="form-message" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
