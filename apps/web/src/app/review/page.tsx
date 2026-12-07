import { notFound } from "next/navigation";
import { AppLink } from "@/components/app-link";

export const metadata = {
  title: "Review Scholion Bible",
  alternates: { canonical: "https://scholionbible.com/review" },
  robots: { index: false, follow: false },
};

const journeys = [
  [
    "Read and study",
    "/bible/bsb/john/1",
    "Choose a word to open its Greek entry beside the passage. Books, search, and study have their own space and scrolling; Scripture stays visible.",
  ],
  [
    "Compare translations",
    "/bible/bsb/genesis/1",
    "Use the reading menu to compare BSB, WEB, and KJV. Select a verse number to highlight it or keep a note.",
  ],
  [
    "Find a connection",
    "/search",
    'Try G3056, lemma:λόγος, or "in the beginning". Follow a result and keep the search available. Cmd+K returns to search; a passage reference opens on Enter.',
  ],
  [
    "Return with a plan",
    "/plans/seven-days-in-john",
    "Start a plan, complete a reading, and reload. Share plan opens its link in the page. Open the link in another tab to preview and import it.",
  ],
  [
    "Maps and art",
    "/explore",
    "Search for Jerusalem, select its marker, and follow its passage links. Review the starter art and credits: 13 works, with more passages still to curate.",
  ],
  [
    "Keep your study",
    "/library",
    "Filter your notes, highlights, bookmarks, and plans. Backups & import holds the export controls. Archived items can be restored with their progress intact.",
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
        <AppLink className="button primary" href="/">
          Open a chapter
        </AppLink>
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
            <AppLink href={href}>{title}</AppLink>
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
