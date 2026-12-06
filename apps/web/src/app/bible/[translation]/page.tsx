import { canonicalBible } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { notFound, permanentRedirect } from "next/navigation";
import { books, translations } from "@/lib/model";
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
  return (
    <main id="main-content" className="page-shell">
      <PageSchema path={canonical.path} />
      <p className="eyebrow">
        <a href="/bible">The Bible</a> / {translation.toUpperCase()}
      </p>
      <h1>{translations[translation]}</h1>
      <p className="muted">
        All 66 books. Read a chapter, follow its words, and explore the context.
      </p>
      <div className="book-grid">
        {books.map((book) => (
          <a href={`/bible/${translation}/${book.slug}`} key={book.slug}>
            <span>{book.name}</span>
            <small>{book.chapters} chapters</small>
          </a>
        ))}
      </div>
      <p className="source-credit">
        <a href="/credits">Read edition, licensing, and versification notes.</a>
      </p>
    </main>
  );
}
