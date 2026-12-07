"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Moon, Sun } from "lucide-react";
import { AppLink } from "../app-link";
import { useUrlParameter } from "@/lib/use-url-parameter";
import { roundThreeConcepts, type RoundThreeId } from "./round-three-marks";
import { RoundThreeCards } from "./round-three-cards";
import {
  RoundThreeApplication,
  RoundThreeComparison,
} from "./round-three-application";

export function RoundThreeReview() {
  const requested = useUrlParameter("concept", "colophon");
  const [chosenPreview, setActive] = useState<RoundThreeId>();
  const active =
    chosenPreview ??
    roundThreeConcepts.find((item) => item.id === requested)?.id ??
    "colophon";
  const [dark, setDark] = useState(false);
  const concept = roundThreeConcepts.find((item) => item.id === active)!;
  function select(id: RoundThreeId) {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("concept", id);
    window.history.replaceState(window.history.state, "", url);
  }
  function preview(id: RoundThreeId) {
    select(id);
    document.getElementById("r3-application")?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <>
      <header className="r3-topbar">
        <AppLink href="/bible/bsb/john/3">
          <ArrowLeft size={15} />
          Back to the reader
        </AppLink>
        <span>Scholion / Identity studies / 03</span>
        <a href="#r3-application">
          In the app
          <ArrowRight size={14} />
        </a>
      </header>
      <div className="r3-content">
        <section className="r3-intro">
          <p className="r3-eyebrow">A new round, from the idea up.</p>
          <h1>
            Four ways to sign
            <br />
            Scholion.
          </h1>
          <div className="r3-intro-aside">
            <p>
              A literary initial. A study folio. A pair of reading brackets. A
              printer’s device.
            </p>
            <p>
              Four different starting points, tested where they will live:
              beside the passage, in your browser, and on a home screen.
            </p>
            <span>D · The colophon · Selected by Corey</span>
            <a
              className="text-link"
              href="/brand/scholion-bible-logo-kit.zip"
              download
            >
              Download the colophon logo kit
            </a>
          </div>
        </section>
        <RoundThreeCards active={active} onPreview={preview} />
        <section className="r3-application-section" id="r3-application">
          <div className="r3-section-title">
            <div>
              <p className="r3-eyebrow">The identity in use</p>
              <h2>A mark beside the reading.</h2>
            </div>
            <button
              className="r3-tone-button"
              onClick={() => setDark(!dark)}
              aria-pressed={dark}
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
              {dark ? "Light preview" : "Dark preview"}
            </button>
          </div>
          <div
            className="r3-direction-tabs"
            aria-label="Preview a logo direction"
          >
            {roundThreeConcepts.map((item) => (
              <button
                key={item.id}
                aria-pressed={active === item.id}
                onClick={() => select(item.id)}
              >
                <b>{item.letter}</b>
                {item.title.replace("The ", "")}
              </button>
            ))}
          </div>
          <RoundThreeApplication id={active} dark={dark} />
          <div className="r3-preview-caption">
            <p>
              <b>
                {concept.letter} · {concept.title}
              </b>
              <span>{concept.tradeoff}</span>
            </p>
            <AppLink
              key={active}
              href={
                active === "colophon"
                  ? "/bible/bsb/john/3"
                  : `/bible/bsb/john/3?identity=${active}`
              }
              className="r3-live-link"
            >
              Open in the working reader
              <ArrowRight size={16} />
            </AppLink>
          </div>
          <p className="r3-fine-print">
            The colophon is applied throughout the working app. Alternative
            directions can still be previewed in local development. Production
            awaits review.
          </p>
        </section>
        <section className="r3-compare-section">
          <div className="r3-section-title">
            <div>
              <p className="r3-eyebrow">Alongside the category</p>
              <h2>Familiar enough. Its own voice.</h2>
            </div>
          </div>
          <div className="r3-comparison-layout">
            <div className="r3-comparison-copy">
              <p>
                Simply My Bible, YouVersion, and Blue Letter Bible all make the
                book visible in their app icons.
              </p>
              <p>
                The folio stays in that familiar category. The S, brackets, and
                colophon give Scholion other ways to be recognised.
              </p>
              <p>
                Use the direction controls above to compare the same mark here.
              </p>
              <small>
                Reference icons from each product’s official site, retrieved 6
                December 2026. Included for identity comparison.
              </small>
            </div>
            <RoundThreeComparison id={active} />
          </div>
        </section>
        <footer className="r3-footer">
          <span>
            Simple. Appropriate. Distinct.
            <small>Explored with Zach’s logo-design framework.</small>
          </span>
          <a href="/brand-review/margin-studies">
            Previous reference-mark studies
            <ArrowRight size={14} />
          </a>
        </footer>
      </div>
    </>
  );
}
