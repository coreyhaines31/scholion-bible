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
      <p className="eyebrow">Private review · reader and identity update</p>
      <h1>Scholion, a closer look.</h1>
      <p className="about-lead">
        A quiet Bible reader with study tools in the margin. Start with a
        passage, then follow what catches your attention.
      </p>
      <div className="hero-actions">
        <AppLink className="button primary" href="/">
          Open a chapter
        </AppLink>
        <AppLink className="text-link" href="/brand-review/round-three">
          The colophon identity
        </AppLink>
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
        <h2>The colophon.</h2>
        <p>
          Corey selected D: four turned page corners leave a cross in the
          negative space. The working app now uses this mark in its navbar,
          favicon, app icons, and share image. Compare light and dark
          applications or download the outlined logo kit.
        </p>
        <AppLink className="text-link" href="/brand-review/round-three">
          Review the selected identity
        </AppLink>
      </section>
      <section className="about-section">
        <h2>Review this update.</h2>
        <p>
          The first release is live. The updated reader controls and selected
          colophon identity are available here for review. Production changes
          require Corey’s approval. The starter art, plans, and daily material
          have a separate editorial review.
        </p>
        <div className="hero-actions">
          <a
            className="button"
            href="https://github.com/coreyhaines31/scholion-bible/issues/85"
          >
            Review this update
          </a>
          <a
            className="text-link"
            href="https://github.com/coreyhaines31/scholion-bible/issues/89"
          >
            Colophon implementation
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
