"use client";
import { useEffect, useRef, useState } from "react";
import { AppLink } from "./app-link";
import {
  BookOpen,
  Languages,
  PencilLine,
  CalendarDays,
  Download,
  X,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { useWorkspace } from "./workspace-context";
const steps = [
  {
    title: "Start with the text.",
    body: "Choose a passage above. The sidebar button beside the logo opens books, search, and your library.",
    icon: BookOpen,
    actions: [{ href: "/bible", label: "Browse books" }],
  },
  {
    title: "Follow a word.",
    body: "Select a word in the Berean text to explore its Greek or Hebrew beside your reading.",
    icon: Languages,
    actions: [{ href: "/bible/bsb/john/1", label: "Try word study in John 1" }],
  },
  {
    title: "Keep what you notice.",
    body: "Select a verse number to highlight, bookmark, or make a note. Back up your study from your library.",
    icon: PencilLine,
    actions: [{ href: "/library", label: "Open your library" }],
  },
  {
    title: "Return at your pace.",
    body: "Start a plan or build your own. Share the readings while your progress stays private.",
    icon: CalendarDays,
    actions: [
      { href: "/plans", label: "Browse plans" },
      { href: "/plans/new", label: "Build a plan" },
    ],
  },
  {
    title: "Take the text with you.",
    body: "Save translations and study tools for reading without a connection. No account needed.",
    icon: Download,
    actions: [{ href: "/settings", label: "Save for offline reading" }],
  },
];
export function Onboarding({ request = 0 }: { request?: number }) {
  const { pane, setPane } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [step, setStep] = useState(0);
  const next = useRef<HTMLButtonElement>(null);
  const key =
    process.env.NEXT_PUBLIC_QA_STORAGE === "1"
      ? "scholion.qa.tour.v1"
      : "scholion.tour.v1";
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setExpanded(window.matchMedia("(min-width: 1360px)").matches);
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
      setExpanded(true);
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
    Icon = current.icon,
    revealed = expanded && pane === null;
  return (
    <aside
      className="tour-coach"
      data-expanded={revealed}
      data-step={step}
      aria-label="Getting started"
      onKeyDown={(event) => {
        if (event.key === "Escape") finish();
      }}
    >
      <div className="tour-coach-header">
        <button
          className="tour-toggle"
          aria-expanded={revealed}
          aria-controls="tour-content"
          onClick={() => {
            setExpanded(!revealed);
            if (pane) setPane(null);
          }}
        >
          <Icon size={16} className="tour-coach-icon" aria-hidden="true" />
          <span>Quick tour</span>
          <span className="tour-count">
            {step + 1} / {steps.length}
          </span>
          <ChevronDown size={14} className="tour-chevron" aria-hidden="true" />
        </button>
        <button
          className="icon-button"
          aria-label="Skip the tour"
          onClick={finish}
        >
          <X size={18} />
        </button>
      </div>
      <div id="tour-content" hidden={!revealed}>
        <div className="tour-coach-copy" key={step}>
          <h2>{current.title}</h2>
          <p>{current.body}</p>
          <nav className="tour-destinations" aria-label="Try this feature">
            {current.actions.map((action) => (
              <AppLink
                className="text-link"
                href={action.href}
                key={action.href}
                onClick={finish}
              >
                {action.label}
                <ArrowRight size={13} aria-hidden="true" />
              </AppLink>
            ))}
          </nav>
        </div>
        <div className="tour-coach-actions">
          {step > 0 && (
            <button
              className="text-link"
              onClick={() => {
                setStep(step - 1);
                next.current?.focus({ preventScroll: true });
              }}
            >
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
        </div>
      </div>
    </aside>
  );
}
