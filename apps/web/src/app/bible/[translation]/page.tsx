import { canonicalBible } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { notFound, permanentRedirect } from "next/navigation";
import {
  editionBooks,
  editions,
  translations,
  chapterNumbers,
} from "@/lib/model";
import { readPack } from "@/lib/data.server";
import { publisherNotice } from "@/lib/publisher-notice";
export function generateStaticParams() {
  return Object.keys(translations).map((translation) => ({ translation }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ translation: string }>;
}) {
  const canonical = canonicalBible((await params).translation);
  return canonical ? seoMetadata(canonical.path) : {};
}
export default async function TranslationPage({
  params,
}: {
  params: Promise<{ translation: string }>;
}) {
  const p = await params,
    canonical = canonicalBible(p.translation);
  if (!canonical) notFound();
  if (p.translation !== canonical.translation)
    permanentRedirect(canonical.path);
  const translation = canonical.translation;
  const edition = editions[translation];
  const notice = edition.sourceId.startsWith("english-")
    ? await readPack<{
        notice: string;
        attribution: string;
        licenseUrl: string;
        sourceHome: string;
        upstreamSha256: string;
        fetchedAt: string;
      }>(`editions/${translation}.json`)
    : null;
  return (
    <main id="main-content" className="page-shell">
      <PageSchema path={canonical.path} />
      <p className="eyebrow">
        <a href="/bible">The Bible</a> / {translation.toUpperCase()}
      </p>
      <h1>{translations[translation]}</h1>
      <p className="muted">
        {edition.books.length} {edition.books.length === 1 ? "book" : "books"} ·{" "}
        {edition.chapterCount.toLocaleString()} chapters
        {edition.draft ? " · Draft edition" : ""}. This edition’s published
        coverage and verse numbering are preserved.
      </p>
      <div className="book-grid">
        {editionBooks(translation).map((book) => (
          <a href={`/bible/${translation}/${book.slug}`} key={book.slug}>
            <span>{book.name}</span>
            <small>{chapterNumbers(book).length} chapters</small>
          </a>
        ))}
      </div>
      <section id="edition-notice" className="edition-notice">
        <h2>About this edition</h2>
        <p>
          {edition.license === "Public Domain"
            ? "Public domain"
            : edition.license}
          .{edition.version ? ` Source version ${edition.version}.` : ""}{" "}
          {edition.referenceSystem === "source"
            ? "This edition uses its source numbering. Notes and highlights stay with this edition; verse-aligned study tools and comparisons are not available."
            : "Canonical passages support verse-aligned study and comparison. Additional books use their own numbering."}
        </p>
        {edition.draft && (
          <p>
            This source is a draft or translation resource. Wording and coverage
            may change in a future source release.
          </p>
        )}
        {edition.mappingNotes.length > 0 && (
          <details>
            <summary>Verse mappings</summary>
            <ul>
              {edition.mappingNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </details>
        )}
        {notice && (
          <>
            <p>
              {notice.attribution}{" "}
              <a href={notice.sourceHome} target="_blank" rel="noreferrer">
                Source edition
              </a>{" "}
              ·{" "}
              <a href={notice.licenseUrl} target="_blank" rel="noreferrer">
                License
              </a>
            </p>
            <details>
              <summary>Publisher’s notice & provenance</summary>
              <p className="edition-notice-text">
                {publisherNotice(notice.notice)}
              </p>
              <p className="source-credit">
                Fetched {notice.fetchedAt}. SHA-256:{" "}
                <code>{notice.upstreamSha256}</code>
              </p>
            </details>
          </>
        )}
      </section>
      <p className="source-credit">
        <a href="/credits">Read edition, licensing, and versification notes.</a>
      </p>
    </main>
  );
}
