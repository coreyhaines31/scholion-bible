import "./round-three-marks.css";
import { colophonPath } from "@/lib/brand";

export const roundThreeConcepts = [
  {
    id: "literary",
    letter: "A",
    title: "The literary S",
    category: "Typographic",
    idea: "A reader’s initial.",
    description:
      "A broad, drawn S with sharp serifs and an open middle. The letter carries the identity; the typography does the quiet work around it.",
    simple: "One letter, one solid shape. No secondary symbol to disappear.",
    appropriate:
      "The closest fit to a beautifully typeset, conservative reader.",
    distinct:
      "An individual silhouette, though S monograms are a familiar category.",
    tradeoff:
      "Most familiar. It needs the Scholion name to convey Bible study.",
    path: "M47 8H51V23H47C44 15 38 10 31 10C23 10 18 14 18 20C18 25 23 28 33 32C46 37 53 42 53 50C53 60 43 65 31 65C23 65 17 62 12 59L9 64H5V44H9C13 54 21 61 30 61C39 61 44 57 44 51C44 46 38 43 28 39C15 34 9 29 9 21C9 12 18 6 30 6C37 6 42 8 45 10Z",
    viewBox: "-2 0 64 72",
  },
  {
    id: "folio",
    letter: "B",
    title: "The study folio",
    category: "Pictorial",
    idea: "The passage and its companion.",
    description:
      "A solid page sits beside an outlined page. Their shared spine makes a book; their unequal weight gives the passage priority over the study beside it.",
    simple: "Two page shapes with an open, unmistakable book silhouette.",
    appropriate:
      "Immediately reads as a Bible app at an unfamiliar first visit.",
    distinct:
      "The solid/outline pairing avoids another detailed book illustration.",
    tradeoff: "Clearest meaning. Books are common among Bible app identities.",
    path: "M7 12C15 9 24 12 30 17V54C23 49 15 46 7 49V12ZM34 17C41 12 50 9 58 12V49C50 46 41 49 34 54V17ZM39 20V45C43 43 48 42 53 43V16C48 15 43 17 39 20Z",
    viewBox: "0 0 64 64",
  },
  {
    id: "brackets",
    letter: "C",
    title: "The reading brackets",
    category: "Abstract / editorial",
    idea: "Hold a passage in view.",
    description:
      "Two offset brackets frame an open space. Their stepped outline suggests a selected passage and a note alongside it.",
    simple: "Two broad, geometric strokes. Open space is part of the mark.",
    appropriate:
      "Connects directly to selection, annotation, and closer reading.",
    distinct:
      "The most architectural direction, with a recognisable stepped outline.",
    tradeoff: "Most modern. It can also suggest a document or editing tool.",
    path: "M8 8H36V14H14V42H8V8ZM28 22H56V56H28V50H50V28H28V22Z",
    viewBox: "0 0 64 64",
  },
  {
    id: "colophon",
    letter: "D",
    title: "The colophon",
    category: "Abstract / printer’s device",
    idea: "A small sign of a thoughtful edition.",
    description:
      "Four turned page corners form a compact printer’s device. Their meeting leaves a cross in the negative space: a quiet Christian cue within a softer, more expressive mark.",
    simple: "Four repeated shapes, with no fine lines or interior lettering.",
    appropriate:
      "Links the heritage of printed Scripture to a modern app icon.",
    distinct:
      "A round, balanced silhouette that differs from the book and letter options.",
    tradeoff:
      "Most expressive. The Bible connection comes through more subtly.",
    path: colophonPath,
    viewBox: "0 0 64 64",
  },
] as const;

export type RoundThreeId = (typeof roundThreeConcepts)[number]["id"];

export function RoundThreeMark({
  id,
  size = 48,
}: {
  id: RoundThreeId;
  size?: number;
}) {
  const concept = roundThreeConcepts.find((item) => item.id === id)!;
  return (
    <svg
      width={size}
      height={size}
      viewBox={concept.viewBox}
      aria-hidden="true"
    >
      <path fill="currentColor" fillRule="evenodd" d={concept.path} />
    </svg>
  );
}

export function RoundThreeLockup({ id }: { id: RoundThreeId }) {
  if (id === "colophon") {
    return (
      <span
        className="r3-lockup r3-colophon"
        role="img"
        aria-label="Scholion Bible"
      >
        <span className="colophon-wordmark" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className={`r3-lockup r3-${id}`}>
      <RoundThreeMark id={id} size={34} />
      <span className="r3-wordmark">
        {id === "brackets" ? "scholion" : "Scholion"}
        <small>Bible</small>
      </span>
    </span>
  );
}
