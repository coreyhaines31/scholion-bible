"use client";
import { AppLink } from "@/components/app-link";
import { useState } from "react";
import { Check, CalendarDays } from "lucide-react";
import { useRecords } from "@/lib/use-records";
import { updateSavedPlan, type SavedPlan } from "@/lib/storage";
import { catchUpDays, localDate } from "@/lib/plan-engine";
import { getCore } from "@/lib/core";
import { books, chapterHref } from "@/lib/model";
import { AttachmentLink } from "./plan-readings";
import { useUrlParameter } from "@/lib/use-url-parameter";
export function SavedPlans({ active }: { active?: string }) {
  const activeId = useUrlParameter("active", active);
  const { records, error } = useRecords<SavedPlan>("plan"),
    [message, setMessage] = useState("");
  const selected = records.find((plan) => plan.id === activeId);
  async function toggle(plan: SavedPlan, index: number) {
    try {
      await updateSavedPlan(plan.id, (current) => ({
        ...current,
        completed: current.completed.includes(index)
          ? current.completed.filter((value) => value !== index)
          : [...current.completed, index].sort((a, b) => a - b),
        modifiedAt: new Date().toISOString(),
      }));
    } catch {
      setMessage("That progress couldn’t be saved. Please try again.");
    }
  }
  return (
    <section className="saved-plans" id="your-plans">
      {records.length > 0 && (
        <>
          <div className="section-head">
            <h2>Your reading.</h2>
            <AppLink className="text-link" href="/library">
              Your library
            </AppLink>
          </div>
          <div className="saved-plan-list">
            {records.map((plan) => (
              <AppLink
                className={`saved-plan-card ${selected?.id === plan.id ? "selected" : ""}`}
                href={`/plans?active=${encodeURIComponent(plan.id)}#your-plans`}
                key={plan.id}
              >
                <CalendarDays size={22} />
                <div>
                  <h3>{plan.spec.name}</h3>
                  <p>
                    {plan.completed.length} of {plan.days.length} readings
                  </p>
                  <progress
                    aria-label={`${plan.spec.name} progress`}
                    value={plan.completed.length}
                    max={plan.days.length}
                  />
                </div>
              </AppLink>
            ))}
          </div>
        </>
      )}
      {error && <p role="status">{error}</p>}
      {selected && (
        <div className="active-plan">
          <div className="section-head">
            <div>
              <p className="eyebrow">Your next little step</p>
              <h2>{selected.spec.name}</h2>
            </div>
            <button
              className="button"
              onClick={async () => {
                try {
                  const core = await getCore();
                  await updateSavedPlan(selected.id, (current) => ({
                    ...current,
                    days: core
                      ? JSON.parse(
                          core.plan_catch_up(
                            JSON.stringify(current.spec),
                            JSON.stringify(current.completed),
                            localDate(),
                          ),
                        )
                      : catchUpDays(
                          current.spec,
                          current.completed,
                          localDate(),
                        ),
                    modifiedAt: new Date().toISOString(),
                  }));
                  setMessage(
                    "Unread readings now begin from today. Completed readings are kept.",
                  );
                } catch (error) {
                  setMessage(
                    error instanceof Error
                      ? error.message
                      : "The schedule couldn’t be updated.",
                  );
                }
              }}
            >
              Catch up from today
            </button>
          </div>
          <p role="status" className="muted">
            {message}
          </p>
          <ol className="tracked-readings">
            {selected.days.map((day) => (
              <li
                className={
                  selected.completed.includes(day.index) ? "completed" : ""
                }
                key={day.index}
              >
                <button
                  className="reading-check"
                  aria-label={`Mark reading ${day.index + 1} ${selected.completed.includes(day.index) ? "unread" : "complete"}`}
                  aria-pressed={selected.completed.includes(day.index)}
                  onClick={() => toggle(selected, day.index)}
                >
                  {selected.completed.includes(day.index) && (
                    <Check size={17} />
                  )}
                </button>
                <div>
                  <p className="day-label">
                    Reading {day.index + 1}
                    {day.date ? ` · ${day.date}` : ""}
                  </p>
                  <div className="reading-chapters">
                    {day.chapters.map((position) => (
                      <AppLink
                        key={`${position.book}.${position.chapter}`}
                        href={chapterHref(
                          books[position.book - 1].slug,
                          position.chapter,
                        )}
                      >
                        {books[position.book - 1].name} {position.chapter}
                      </AppLink>
                    ))}
                  </div>
                  <div className="plan-attachments">
                    {day.attachments.map((attachment, i) => (
                      <AttachmentLink key={i} attachment={attachment} />
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <p className="source-credit">
            Stored in this browser.{" "}
            <AppLink href="/library">Export a backup</AppLink> to keep a copy.
          </p>
        </div>
      )}
    </section>
  );
}
