import { canonicalBible } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { notFound, permanentRedirect } from "next/navigation";
import { books, translations, chapterHref } from "@/lib/model";
type Props = { params: Promise<{ translation: string; book: string }> };
export function generateStaticParams() {
  return Object.keys(translations).flatMap((translation) =>
    books.map((book) => ({ translation, book: book.slug })),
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
    book = canonical.book;
  return (
    <main id="main-content" className="page-shell narrow-page">
      <PageSchema path={canonical.path} />
      <p className="eyebrow">
        <a href="/bible">The Bible</a> /{" "}
        <a href={`/bible/${p.translation}`}>{p.translation.toUpperCase()}</a>
      </p>
      <h1>{book.name}</h1>
      <p className="muted">
        {translations[p.translation]} · {book.chapters} chapters
      </p>
      <div className="chapter-grid">
        {Array.from({ length: book.chapters }, (_, index) => (
          <a
            className="chapter-choice"
            href={chapterHref(
              book.slug,
              index + 1,
              p.translation as "bsb" | "web" | "kjv",
            )}
            key={index}
            aria-label={`${book.name} ${index + 1}`}
          >
            {index + 1}
          </a>
        ))}
      </div>
      <hr />
      <p className="eyebrow">Also read in</p>
      <div className="translation-links">
        {Object.keys(translations)
          .filter((code) => code !== p.translation)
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
      <a className="text-link" href={`/bible/${p.translation}`}>
        All books
      </a>
    </main>
  );
}
