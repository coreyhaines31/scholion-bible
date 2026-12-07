"use client";
import { useState } from "react";
import {
  PanelLeft,
  Search,
  Columns2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
const originalConcepts = [
  {
    id: "margin",
    number: "01",
    title: "The margin",
    category: "Abstract",
    idea: "Scripture, with a small note beside it.",
    rationale:
      "Three lines of text meet a distinct margin rule. It connects directly to the meaning of scholion and the way the study panel sits beside the passage.",
    simple: "Solid, broad shapes hold up at small sizes.",
    appropriate: "The text remains the main thing; the note stays beside it.",
    distinct:
      "An annotation mark rather than a familiar cross or generic book.",
    path: "M8 12h29v6H8zm0 14h21v6H8zm0 14h29v6H8zM47 8h9v48h-9V37h-9v-6h9z",
  },
  {
    id: "folio",
    number: "02",
    title: "The open folio",
    category: "Pictorial",
    idea: "An open page, with room to study.",
    rationale:
      "Two pages form a quiet, symmetrical book. A short line in the outer margin adds the study detail without making the mark illustrative.",
    simple: "A book silhouette with a single small detail.",
    appropriate: "Immediately recognisable as a reading app.",
    distinct:
      "The marginal line adds character, although book marks are common in this category.",
    path: "M5 10c10-3 19-1 27 4 8-5 17-7 27-4v40c-10-3-18-1-27 4-9-5-17-7-27-4V10zm6 5v28c7-1 13 0 18 3V19c-6-4-12-5-18-4zm24 4v27c5-3 11-4 18-3V15c-6-1-12 0-18 4zm8 3h6v13h-6V22z",
  },
  {
    id: "letter",
    number: "03",
    title: "The scholar’s S",
    category: "Typographic",
    idea: "A compact signature for Scholion.",
    rationale:
      "A custom S uses the broad curves and cut terminals of a printed initial. It is the closest continuation of the original serif direction, with a simpler standalone mark.",
    simple: "One continuous letterform; no fine decoration.",
    appropriate: "Feels at home beside the app’s classic reading type.",
    distinct:
      "A custom silhouette, though an S carries less of the name’s meaning on its own.",
    path: "M48 11C39 4 19 4 12 16 2 34 34 35 40 43c7 10-16 17-29 3L8 56c13 9 39 7 45-8 8-20-25-22-30-30-5-8 12-12 23 1l2-8z",
  },
] as const;
export const concepts = [
  {
    id: "rule",
    number: "A",
    title: "The margin rule",
    category: "Text + note",
    idea: "A small note in a generous margin.",
    rationale:
      "The divider is now a fine rule. A separate two-line note makes the relationship explicit, while the main text keeps the greater visual weight.",
    simple: "Three text lines, a rule, and a small note.",
    appropriate: "The clearest expression of a scholion beside the text.",
    distinct: "Asymmetric proportions give the annotation its own place.",
    path: "M7 16h26v5H7zm0 12h21v5H7zm0 12h26v5H7zM37 8h3v47h-3zM46 12h12v4H46zm0 9h8v4h-8z",
  },
  {
    id: "bracket",
    number: "B",
    title: "The editorial bracket",
    category: "Text + annotation",
    idea: "The quiet mark of a closer reading.",
    rationale:
      "An open bracket holds the passage in view. Matched stroke weights replace the heavy post, and a wider gap lets the mark breathe.",
    simple: "One bracket and three broad lines.",
    appropriate: "Draws on the marks readers use to annotate a passage.",
    distinct: "The bracket makes this feel more editorial than pictorial.",
    path: "M8 15h27v5H8zm0 12h21v5H8zm0 12h27v5H8zM42 8h14v48H42v-5h9V13h-9V8z",
  },
  {
    id: "reference",
    number: "C",
    title: "The reference mark",
    category: "Text + reference",
    idea: "A little more to discover beside the words.",
    rationale:
      "An editorial asterisk points to a note without enclosing the text. This is a softer, more compact direction with a direct connection to annotated books.",
    simple: "An open text block with a single reference symbol.",
    appropriate: "A familiar invitation to follow a note.",
    distinct: "The raised asterisk creates a recognisable corner silhouette.",
    path: "M7 21h29v5H7zm0 12h23v5H7zm0 12h29v5H7zM48.50 5.00L51.50 5.00L51.50 21.00L48.50 21.00zM56.18 7.70L57.68 10.30L43.82 18.30L42.32 15.70zM57.68 15.70L56.18 18.30L42.32 10.30L43.82 7.70z",
  },
  {
    id: "note-tab",
    number: "D",
    title: "The note tab",
    category: "Text + return",
    idea: "Something worth keeping in the margin.",
    rationale:
      "A narrow note tab sits beside the text. Its open centre and notched end feel more like a reading object, with an especially compact app-icon silhouette.",
    simple: "The same text rhythm with one outlined tab.",
    appropriate: "Connects reading, annotation, and returning to a passage.",
    distinct: "A physical reading cue; less literal about commentary than A.",
    path: "M7 16h27v5H7zm0 12h21v5H7zm0 12h27v5H7zM43 10h13v37l-6.5-5-6.5 5V10zm4.5 4.5v23.4l2-1.6 2 1.6V14.5h-4z",
  },
] as const;
export function ConceptMark({ id, size = 48 }: { id: string; size?: number }) {
  const concept = [...concepts, ...originalConcepts].find(
    (item) => item.id === id,
  )!;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule={id === "reference" ? "nonzero" : "evenodd"}
        d={concept.path}
      />
    </svg>
  );
}
function Lockup({ id }: { id: string }) {
  return (
    <div className="concept-lockup">
      <ConceptMark id={id} size={40} />
      <span>
        Scholion <small>Bible</small>
      </span>
    </div>
  );
}
export function LogoConcepts({ original = false }: { original?: boolean }) {
  const directions = original ? originalConcepts : concepts;
  const [active, setActive] = useState<string>(
      original ? directions[0].id : "reference",
    ),
    [reverse, setReverse] = useState(false);
  return (
    <>
      <div className="identity-intro">
        <p className="eyebrow">Margin studies · round two</p>
        <h1>A note beside the text.</h1>
        <p>
          Earlier explorations of the margin and reference mark, kept as design
          history. D — The colophon from round three is now the selected
          identity.
        </p>
      </div>
      <div
        className={`identity-concept-grid ${original ? "identity-original-grid" : "identity-refinements"}`}
      >
        {directions.map((concept) => (
          <article
            className={`identity-concept ${active === concept.id ? "chosen" : ""}`}
            key={concept.id}
          >
            <div className="concept-label">
              <span>
                {concept.number} · {concept.category}
              </span>
              {concept.id === "reference" && <span>Earlier selection</span>}
            </div>
            <div className="concept-stage">
              <Lockup id={concept.id} />
            </div>
            <h2>{concept.title}</h2>
            <p className="concept-idea">{concept.idea}</p>
            <p>{concept.rationale}</p>
            <div className="concept-scales">
              <span>
                <ConceptMark id={concept.id} size={16} />
                16
              </span>
              <span>
                <ConceptMark id={concept.id} size={24} />
                24
              </span>
              <span>
                <ConceptMark id={concept.id} size={40} />
                40
              </span>
              <span className="concept-app-icon">
                <ConceptMark id={concept.id} size={36} />
              </span>
              <span className="concept-reversed">
                <ConceptMark id={concept.id} size={36} />
              </span>
            </div>
            <dl>
              <dt>Simple</dt>
              <dd>{concept.simple}</dd>
              <dt>Appropriate</dt>
              <dd>{concept.appropriate}</dd>
              <dt>Distinct</dt>
              <dd>{concept.distinct}</dd>
            </dl>
            <div className="concept-actions">
              <button
                className="button"
                aria-pressed={active === concept.id}
                onClick={() => setActive(concept.id)}
              >
                Preview in the app
              </button>
              <a
                className="text-link"
                href={`/brand-concepts/${concept.id}.svg`}
                download
              >
                SVG
              </a>
            </div>
          </article>
        ))}
      </div>
      <section className="identity-application">
        <div className="section-head">
          <h2>In the reader.</h2>
          <button
            className="button"
            aria-pressed={reverse}
            onClick={() => setReverse(!reverse)}
          >
            {reverse ? "Light preview" : "Dark preview"}
          </button>
        </div>
        <div className={`identity-app ${reverse ? "reversed" : ""}`}>
          <aside>
            <Lockup id={active} />
            <nav>
              <span>Open a chapter</span>
              <span>Books & translations</span>
              <span>Reading plans</span>
              <span>Your library</span>
              <span>Today’s verse & fact</span>
            </nav>
            <p>
              A closer reading.
              <br />
              Free forever.
            </p>
          </aside>
          <div className="identity-reading">
            <div className="identity-toolbar">
              <PanelLeft size={17} />
              <span>
                John 1 <small>⌄</small>
              </span>
              <span>
                BSB <small>⌄</small>
              </span>
              <ChevronLeft size={16} />
              <ChevronRight size={16} />
              <div />
              <Columns2 size={17} />
              <span>Aa</span>
              <Search size={17} />
            </div>
            <article>
              <p className="identity-chapter">John 1</p>
              <p>
                <sup>1</sup> In the beginning was the Word, and the Word was
                with God, and the Word was God. <sup>2</sup> He was with God in
                the beginning.
              </p>
              <p>
                <sup>3</sup> Through Him all things were made, and without Him
                nothing was made that has been made. <sup>4</sup> In Him was
                life, and that life was the light of men.
              </p>
              <small>Berean Standard Bible · Public domain</small>
            </article>
          </div>
        </div>
        <p className="identity-note">
          These are archived studies. Changing a preview here does not change
          the reader.
        </p>
      </section>
      <section className="identity-review-notes">
        <h2>The reference mark.</h2>
        <p>
          An earlier selection, superseded by the colophon in round three. The
          current kit includes outlined vector wordmarks, light and inverse
          marks, transparent PNGs, a vector PDF, favicons, and app icons.
        </p>
        <p>
          <a
            className="button"
            href="/brand/scholion-bible-logo-kit.zip"
            download
          >
            Download the current colophon kit
          </a>
        </p>
        <p>
          <a
            className="text-link"
            href={
              original
                ? "/brand-review/margin-studies"
                : "/brand-review/original"
            }
          >
            {original
              ? "Return to the refinements"
              : "See the original sketches"}
          </a>
        </p>
        <p>
          <a
            className="text-link"
            href="/brand-review/round-three?concept=colophon"
          >
            See the selected colophon identity
          </a>
        </p>
        <p>
          Process: Zach’s logo-design skill · Simple, Appropriate, Distinct.
        </p>
      </section>
    </>
  );
}
