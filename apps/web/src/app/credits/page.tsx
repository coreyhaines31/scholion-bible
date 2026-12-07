import { getSourceManifest } from "@/lib/sources.server";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
export const generateMetadata = () => seoMetadata("/credits");
export default async function Credits() {
  const manifest = await getSourceManifest();
  return (
    <main id="main-content" className="page-shell narrow-page credits-page">
      <PageSchema path="/credits" />
      <p className="eyebrow">The work beside the text</p>
      <h1>Sources & credits.</h1>
      <p className="about-lead">
        Scholion brings together the work of translators, scholars, artists, and
        open-data communities. Each source keeps its own license.
      </p>
      <div className="hero-actions">
        <a className="button" href="/credits/manifest.json" download>
          Download source manifest
        </a>
        <a className="text-link" href="#editions">
          Edition & alignment notes
        </a>
      </div>
      <section id="editions" className="about-section">
        <h2>A few notes on the text.</h2>
        <p>
          BSB is the default edition. Its publisher’s alignment links English
          phrases to original-language tokens; STEP Bible supplies lexical
          definitions and morphology. Those joins are source-specific. The app
          shows gaps where a join is missing or ambiguous, rather than inventing
          an alignment.
        </p>
        <p>
          WEB wording is preserved. Its Romans 14:24–26 source positions are
          displayed at Romans 16:25–27 on the shared verse grid, with the source
          reference retained. The BSB source omits text at 16 grid positions;
          these are labeled explicitly. Comparison follows verse positions,
          rather than suggesting word-for-word equivalence.
        </p>
        <p>
          KJV uses the standardized 1769 source, with the 66-book canon. It is
          public domain in the United States; the publisher’s source notice
          describes separate Crown printing rights in the United Kingdom.
        </p>
        <p>
          Matthew Henry is the CrossWire SWORD MHC 2.2 edition. Historical
          commentary reflects its author and period. Cross-reference votes
          describe the source dataset, not a theological ranking.
        </p>
      </section>
      <section className="about-section">
        <h2>Maps, art, and interpretation.</h2>
        <p>
          Maps show modern geographic context on Natural Earth basemaps.
          Identifications of ancient places are approximate and sometimes
          uncertain. OpenStreetMap-derived coordinates remain in a separate ODbL
          dataset with their attribution.
        </p>
        <p>
          The initial collection contains 13 historical artworks. Associations
          may be direct or thematic, as each caption explains; an artwork is an
          artist’s interpretation. Some passages have no curated image yet.
          Copies are served by Scholion, with source and license links beside
          them.
        </p>
      </section>
      <section className="about-section">
        <h2>Code and content.</h2>
        <p>
          The application code is MIT. Original Scholion captions, plans,
          curation, and brand artwork are CC BY 4.0. Scripture, lexical
          datasets, maps, fonts, and images retain the licenses listed below.
          These are separate works collected within the app.
        </p>
        <p>
          Credit identifies the source of a work. It does not imply that its
          creator or provider endorses Scholion, Safehold, Ministry Way, or any
          interpretation in the app.
        </p>
      </section>
      <section className="source-register">
        <h2>The source register.</h2>
        <p className="muted">
          {manifest.sources.length} source records. The downloadable manifest
          lists every shipped file and its SHA-256.
        </p>
        {manifest.sources.map((source) => (
          <article
            className="source-record"
            id={`source-${source.id}`}
            key={source.id}
          >
            <div>
              <h3>{source.title}</h3>
              {source.licenseUrl ? (
                <a className="pill" href={source.licenseUrl}>
                  {source.license}
                </a>
              ) : (
                <span className="pill">{source.license}</span>
              )}
            </div>
            <p>
              {source.attributionUrl ? (
                <a href={source.attributionUrl}>{source.attribution}</a>
              ) : (
                source.attribution
              )}
            </p>
            <div className="source-record-links">
              <a href={source.url}>Source</a>
              {source.licenseUrl && (
                <a href={source.licenseUrl}>License / rights notice</a>
              )}
              <span>Retrieved {source.fetchedAt}</span>
              <span>{source.files.length.toLocaleString()} shipped files</span>
            </div>
            {source.notes && <p className="source-credit">{source.notes}</p>}
            <details>
              <summary>Provenance & checksums</summary>
              {source.upstream && (
                <p className="checksum">
                  <a href={source.upstream.url}>Pinned upstream download</a>
                  <code>{source.upstream.sha256}</code>
                </p>
              )}
              {source.files.slice(0, 3).map((file) => (
                <p className="checksum" key={file.path}>
                  <span>{file.path}</span>
                  <code>{file.sha256}</code>
                </p>
              ))}
              {source.files.length > 3 && (
                <p className="source-credit">
                  All {source.files.length.toLocaleString()} file records are
                  included in the manifest download.
                </p>
              )}
            </details>
          </article>
        ))}
      </section>
    </main>
  );
}
