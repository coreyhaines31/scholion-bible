"use client";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Languages,
  PencilLine,
  CalendarDays,
  Download,
  X,
  ArrowRight,
} from "lucide-react";
const steps = [
  {
    title: "Start with the text.",
    body: "The homepage opens a familiar chapter. Choose another book or translation from the reading bar, or use the reading menu to compare editions. The sidebar holds your plans, library, and today’s verse and fact.",
    icon: BookOpen,
  },
  {
    title: "Follow a word.",
    body: "Choose a word in the Berean text to explore its linked Greek or Hebrew, its definition, and other passages. References, Matthew Henry, maps, and art stay beside the text.",
    icon: Languages,
  },
  {
    title: "Keep what you notice.",
    body: "Select a verse number to write a note or highlight the verse. Bookmark a passage to return to it. Your study stays in this browser, with backups in your library.",
    icon: PencilLine,
  },
  {
    title: "Return at your pace.",
    body: "Begin a reading plan or build one of your own. A shared link previews the readings; your notes and progress stay with you. Catch up whenever you need to.",
    icon: CalendarDays,
  },
  {
    title: "Take the text with you.",
    body: "In Offline & settings, save the translations and study tools you want to keep. There’s no account to create and no subscription to start. Just room to read.",
    icon: Download,
  },
];
export function Onboarding({ request = 0 }: { request?: number }) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const key =
    process.env.NEXT_PUBLIC_QA_STORAGE === "1"
      ? "scholion.qa.tour.v1"
      : "scholion.tour.v1";
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (!localStorage.getItem(key)) setOpen(true);
      } catch {
        setOpen(true);
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [key]);
  useEffect(() => {
    if (!request) return;
    const frame = requestAnimationFrame(() => {
      setStep(0);
      setOpen(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [request]);
  useEffect(() => {
    if (open && request) next.current?.focus({ preventScroll: true });
  }, [open, request]);
  function finish() {
    try {
      localStorage.setItem(key, "seen");
    } catch {
      /* The guide remains dismissible without browser storage. */
    }
    setOpen(false);
  }
  if (!open) return null;
  const current = steps[step],
    Icon = current.icon;
  return (
    <aside
      className="tour-coach"
      aria-label="Getting started"
      onKeyDown={(event) => {
        if (event.key === "Escape") finish();
      }}
    >
      <Icon size={22} className="tour-coach-icon" aria-hidden="true" />
      <div className="tour-coach-copy">
        <h2>
          {current.title}{" "}
          <span>
            {step + 1} / {steps.length}
          </span>
        </h2>
        <p>{current.body}</p>
      </div>
      <div className="tour-coach-actions">
        {step > 0 && (
          <button className="text-link" onClick={() => setStep(step - 1)}>
            Back
          </button>
        )}
        <button
          ref={next}
          className="button"
          onClick={() =>
            step === steps.length - 1 ? finish() : setStep(step + 1)
          }
        >
          {step === steps.length - 1 ? "Start reading" : "Next"}
          <ArrowRight size={16} />
        </button>
        <button
          className="icon-button"
          aria-label="Skip the tour"
          onClick={finish}
        >
          <X size={18} />
        </button>
      </div>
    </aside>
  );
}
