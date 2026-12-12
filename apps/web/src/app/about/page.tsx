import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { configuredAnalytics } from "@/lib/analytics-policy";
import { managedAnalytics } from "@/lib/managed-analytics";
export const generateMetadata = () => seoMetadata("/about");
export default function About() {
  return (
    <main id="main-content" className="page-shell narrow-page about-page">
      <PageSchema path="/about" />
      <p className="eyebrow">A closer reading</p>
      <h1>A little room to study.</h1>
      <p className="about-lead">
        Scholion is a free Bible reader for personal study. Read a passage,
        follow a word, compare an edition, or sit with a question.
      </p>
      <section id="the-name" className="about-section">
        <h2>Why Scholion?</h2>
        <p>
          A <em>scholion</em> is a short explanatory note beside a text. The
          name comes from the Greek <span lang="grc">σχόλιον</span>. In
          manuscript traditions, scholia helped readers understand the work in
          front of them.
        </p>
        <p>
          That is the idea here: keep Scripture at the center, with a little
          help in the margin.
        </p>
        <p className="source-credit">
          Name reference: Lara Pagani,{" "}
          <a href="https://academic.oup.com/reference/62365/reference-article-abstract/571490757">
            “Scholia,” Oxford Bibliographies in Classics
          </a>
          .
        </p>
      </section>
      <section className="about-section">
        <h2>Keep following the text.</h2>
        <p>
          Choose a word in the Berean text for its Greek or Hebrew, a lexical
          definition, and other passages. Open Study for cross-references,
          Matthew Henry’s commentary, places, art, and your notes. Reading plans
          help you return at your own pace.
        </p>
        <p>
          Use the sidebar to find your library, daily verse and fact, and
          settings. Reading appearance offers a quiet light page by default,
          with other themes and typefaces when you want them.
        </p>
        <a className="text-link" href="/">
          Open a chapter
        </a>
      </section>
      <section className="about-section" id="privacy">
        <h2>Your study, in your browser.</h2>
        <p>
          No account or subscription is required. Notes, highlights, bookmarks,
          and reading progress stay in this browser. Scholion does not upload
          them. Export a backup from your library to keep a separate copy.
        </p>
        <p>
          Save your selected translations and study tools in Settings for
          offline use. Browser storage can be cleared or evicted; a downloaded
          Bible is replaceable, while a separate export protects your own work.
        </p>
        <p>
          Shared plan links contain the plan definition, with no personal notes
          or progress. The site host may keep ordinary request logs. There are
          no advertising trackers.
        </p>
        <p>
          {managedAnalytics(process.env) ? (
            <>
              TracerKit manages Headstream and Fathom to measure visits to
              public reading pages. Headstream uses browser and session IDs and
              your IP address to classify traffic. TracerKit records whether
              these analytics tags load. We remove query strings, fragments, and
              referring-page paths from the events we forward. Fathom measures
              pages without query strings. Private library, plan, search, and
              settings pages are excluded. We do not send notes, progress, or
              personal profiles. Do Not Track and Global Privacy Control disable
              these analytics.{" "}
              <a href="https://tracerkit.com/privacy">TracerKit</a>,{" "}
              <a href="https://headstream.app/privacy">Headstream</a>, and{" "}
              <a href="https://usefathom.com/privacy">
                Fathom privacy policies
              </a>
              .
            </>
          ) : configuredAnalytics(process.env) ? (
            <>
              Fathom measures visits to public reading pages. We send the page
              path and referring site, with no search terms, plan links, notes,
              or progress. Private library, plan, search, and settings pages are
              excluded. Pages with query strings are not counted.{" "}
              <a href="https://usefathom.com/privacy">
                Fathom’s privacy policy
              </a>
              .
            </>
          ) : (
            "Analytics is disabled in this build."
          )}
        </p>
        <div className="hero-actions">
          <a className="button" href="/library">
            Your library & backups
          </a>
          <a className="text-link" href="/settings">
            Offline & settings
          </a>
        </div>
      </section>
      <section className="about-section">
        <h2>Free forever.</h2>
        <p>
          No paid tier, advertising, or donation prompts. Scholion is made by
          Corey Haines, who also builds{" "}
          <a href="https://safehold.app/">Safehold</a> and{" "}
          <a href="https://ministryway.com/">Ministry Way</a>.
        </p>
        <p>
          The code is licensed under MIT. The texts, images, and datasets have
          their own licenses and credits. Their providers do not endorse
          Scholion or the other projects linked here.
        </p>
        <a className="text-link" href="/credits">
          Sources, licenses & edition notes
        </a>
      </section>
      <section className="about-section" id="more-from-corey">
        <h2>More from Corey.</h2>
        <p>
          I&apos;m Corey Haines. I run Conversion Factory, a marketing agency
          for B2B SaaS companies, and I write Swipe Files, a newsletter where I
          break down real-world marketing strategies. I build software products
          on the side because I can&apos;t help myself.
        </p>
        <p>
          A few other things I&apos;ve made for churches and Bible readers:{" "}
          <a href="https://biblehistorychart.org/">Bible History Chart</a>, an
          interactive Bible timeline;{" "}
          <a href="https://knowmygifts.com/">Spiritual Gifts</a>, custom
          spiritual gifts tests for churches; and{" "}
          <a href="https://milestonemeter.com/">Milestone Meter</a>, live
          fundraising progress for churches.
        </p>
        <p>
          You can read more about me at <a href="https://corey.co/">corey.co</a>{" "}
          or see{" "}
          <a href="https://corey.co/projects">everything I&apos;m building</a>.
        </p>
      </section>
    </main>
  );
}
