"use client";
import { useEffect, useId, useRef, useState } from "react";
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
export function Onboarding({
  autoStart = false,
  showTrigger = true,
  onOpen,
}: {
  autoStart?: boolean;
  showTrigger?: boolean;
  onOpen?: () => void;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null),
    [step, setStep] = useState(0);
  const key =
    process.env.NEXT_PUBLIC_QA_STORAGE === "1"
      ? "scholion.qa.tour.v1"
      : "scholion.tour.v1";
  useEffect(() => {
    if (!autoStart) return;
    const timer = window.setTimeout(() => {
      try {
        if (!localStorage.getItem(key)) dialog.current?.showModal();
      } catch {
        dialog.current?.showModal();
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [autoStart, key]);
  function finish() {
    try {
      localStorage.setItem(key, "seen");
    } catch {
      /* The tour remains dismissible when browser storage is unavailable. */
    }
    dialog.current?.close();
  }
  const current = steps[step],
    Icon = current.icon;
  return (
    <>
      {showTrigger && (
        <button
          className="text-link tour-trigger"
          onClick={() => {
            onOpen?.();
            setStep(0);
            dialog.current?.showModal();
          }}
        >
          Quick tour
        </button>
      )}
      <dialog
        ref={dialog}
        className="onboarding-dialog"
        aria-labelledby={titleId}
        onCancel={finish}
      >
        <div className="tour-top">
          <span className="eyebrow">
            A closer reading · {step + 1} of {steps.length}
          </span>
          <button
            className="icon-button"
            aria-label="Skip the tour"
            onClick={finish}
          >
            <X size={20} />
          </button>
        </div>
        <div className="tour-icon">
          <Icon size={27} />
        </div>
        <h2 id={titleId}>{current.title}</h2>
        <p className="tour-copy">{current.body}</p>
        <div className="tour-example" aria-hidden="true">
          {step === 0 ? (
            <>
              <span>John 3</span>
              <span className="pill">BSB</span>
              <span className="pill">Compare</span>
            </>
          ) : step === 1 ? (
            <>
              <span lang="grc" className="tour-greek">
                λόγος
              </span>
              <span>G3056</span>
              <span className="muted">word</span>
            </>
          ) : step === 2 ? (
            <>
              <PencilLine size={17} />
              <span>A thought. A question. A connection.</span>
            </>
          ) : step === 3 ? (
            <>
              <CalendarDays size={20} />
              <span>Seven days in John</span>
            </>
          ) : (
            <>
              <BookOpen size={20} />
              <span>The Bible, wherever you are.</span>
            </>
          )}
        </div>
        <div className="tour-bottom">
          <div
            className="tour-progress"
            aria-label={`Step ${step + 1} of ${steps.length}`}
          >
            {steps.map((_, index) => (
              <span key={index} className={index === step ? "active" : ""} />
            ))}
          </div>
          <div className="tour-actions">
            {step > 0 && (
              <button
                className="button quiet"
                onClick={() => setStep(step - 1)}
              >
                Back
              </button>
            )}
            <button
              className="button primary"
              onClick={() =>
                step === steps.length - 1 ? finish() : setStep(step + 1)
              }
            >
              {step === steps.length - 1 ? "Begin reading" : "Next"}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
        <button className="text-link tour-skip" onClick={finish}>
          Skip for now
        </button>
      </dialog>
    </>
  );
}
