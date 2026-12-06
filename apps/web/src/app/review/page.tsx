import { notFound } from "next/navigation";

export const metadata = {
  title: "Review Scholion Bible",
  alternates: { canonical: "https://scholionbible.com/review" },
  robots: { index: false, follow: false },
};

const journeys = [
  [
    "Read and study",
    "/bible/bsb/john/1",
    "Choose a word, open its Greek entry, follow cross-references, or read Matthew Henry beside the passage.",
  ],
  [
    "Compare translations",
    "/bible/bsb/genesis/1",
    "Use the reading menu to compare BSB, WEB, and KJV. Select a verse number to highlight it or keep a note.",
  ],
  [
    "Find a connection",
    "/search",
    'Try G3056, lemma:λόγος, or "in the beginning". Search works across the full selected translation.',
  ],
  [
    "Return with a plan",
    "/plans/seven-days-in-john",
    "Start a plan, complete a day, and reload. Copy its share link and import it in another tab.",
  ],
  [
    "Maps and art",
    "/explore",
    "Review the starter artwork and source credits. The first collection contains 13 works; many passages do not have a curated image yet.",
  ],
  [
    "Keep your study",
    "/library",
    "Export your notes, highlights, bookmarks, and plan progress. Import the JSON backup to review its contents before merging.",
  ],
  [
    "Take it offline",
    "/settings",
    "Download a translation and study tools, then try a new chapter with the network disconnected. Offline mode requires the production preview.",
  ],
  [
    "A daily starting point",
    "/today",
    "See the daily verse and fact. The homepage also rotates through familiar chapters, and the sidebar offers the first-visit tour.",
  ],
];

export default function Review() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main id="main-content" className="page-shell narrow-page about-page">
      <p className="eyebrow">Private review · v1</p>
      <h1>Scholion, ready to read.</h1>
      <p className="about-lead">
        A quiet Bible reader with study tools in the margin. Start with a
        passage, then follow what catches your attention.
      </p>
      <div className="hero-actions">
        <a className="button primary" href="/">
          Open a chapter
        </a>
        <a
          className="text-link"
          href="/brand/scholion-bible-logo-kit.zip"
          download="scholion-bible-logo-kit.zip"
        >
          Logo kit
        </a>
      </div>
      {journeys.map(([title, href, description]) => (
        <section className="about-section" key={href}>
          <h2>
            <a href={href}>{title}</a>
          </h2>
          <p>{description}</p>
        </section>
      ))}
      <section className="about-section">
        <h2>The reference mark.</h2>
        <p>
          C is the selected identity: a text block with a raised editorial
          asterisk. The logo opens the sidebar; the passage controls stay
          centered. Light is the default, with Sepia, Slate, and Dark in reading
          appearance.
        </p>
        <a className="text-link" href="/brand-review">
          View the identity comparison
        </a>
      </section>
      <section className="about-section">
        <h2>Before the public release.</h2>
        <p>
          The repository and this review remain private. Public deployment and
          indexing await Corey’s approval. The source collection, starter plans,
          and daily material have a separate editorial review.
        </p>
        <div className="hero-actions">
          <a
            className="button"
            href="https://github.com/coreyhaines31/scholion-bible/issues/68"
          >
            Release review
          </a>
          <a
            className="text-link"
            href="https://github.com/coreyhaines31/scholion-bible/issues/67"
          >
            Content review
          </a>
          <a className="text-link" href="/credits">
            Sources & licenses
          </a>
        </div>
      </section>
    </main>
  );
}
