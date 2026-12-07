import { canonicalBible } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { notFound, permanentRedirect } from "next/navigation";
import {
  editionBooks,
  translations,
  type Translation,
  chapterNumbers,
  chapterHref,
} from "@/lib/model";
type Props = { params: Promise<{ translation: string; book: string }> };
export function generateStaticParams() {
  return (Object.keys(translations) as Translation[]).flatMap((translation) =>
    editionBooks(translation).map((book) => ({ translation, book: book.slug })),
  );
}
export async function generateMetadata({ params }: Props) {
  const p = await params,
    canonical = canonicalBible(p.translation, p.book);
  return canonical ? seoMetadata(canonical.path) : {};
}
export default async function BookPage({ params }: Props) {
  const input = await params,
    canonical = canonicalBible(input.translation, input.book);
  if (!canonical?.book) notFound();
  if (canonical.path !== `/bible/${input.translation}/${input.book}`)
    permanentRedirect(canonical.path);
  const p = { translation: canonical.translation, book: canonical.book.slug },
    book = canonical.book,
    chapters = chapterNumbers(book);
  return (
    <main id="main-content" className="page-shell narrow-page">
      <PageSchema path={canonical.path} />
      <p className="eyebrow">
        <a href="/bible">The Bible</a> /{" "}
        <a href={`/bible/${p.translation}`}>{p.translation.toUpperCase()}</a>
      </p>
      <h1>{book.name}</h1>
      <p className="muted">
        {translations[p.translation]} · {chapters.length} published{" "}
        {chapters.length === 1 ? "chapter" : "chapters"}
      </p>
      <div className="chapter-grid">
        {chapters.map((number) => (
          <a
            className="chapter-choice"
            href={chapterHref(book.slug, number, p.translation)}
            key={number}
            aria-label={`${book.name} ${number}`}
          >
            {number}
          </a>
        ))}
      </div>
      <hr />
      <details>
        <summary>Also read in</summary>
        <div className="translation-links">
          {(Object.keys(translations) as Translation[])
            .filter(
              (code) =>
                code !== p.translation &&
                editionBooks(code).some((item) => item.slug === book.slug),
            )
            .map((code) => (
              <a
                className="button"
                key={code}
                href={`/bible/${code}/${book.slug}`}
              >
                {code.toUpperCase()}
              </a>
            ))}
        </div>
      </details>
      <a className="text-link" href={`/bible/${p.translation}`}>
        All books
      </a>
    </main>
  );
}
