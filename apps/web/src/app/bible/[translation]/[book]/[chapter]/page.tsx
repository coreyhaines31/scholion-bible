import { notFound, permanentRedirect } from "next/navigation";
import { ChapterContext } from "@/components/chapter-context";
import { PageSchema } from "@/components/page-schema";
import { Reader } from "@/components/reader";
import { books, translations } from "@/lib/model";
import { getChapter, getLanguage } from "@/lib/data.server";
import { canonicalBible } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
type Props = {
  params: Promise<{ translation: string; book: string; chapter: string }>;
};
export function generateStaticParams() {
  return Object.keys(translations).flatMap((translation) =>
    books.flatMap((book) =>
      Array.from({ length: book.chapters }, (_, i) => ({
        translation,
        book: book.slug,
        chapter: String(i + 1),
      })),
    ),
  );
}
export async function generateMetadata({ params }: Props) {
  const p = await params,
    canonical = canonicalBible(p.translation, p.book, p.chapter);
  return canonical ? seoMetadata(canonical.path) : {};
}
export default async function ChapterPage({ params }: Props) {
  const p = await params,
    canonical = canonicalBible(p.translation, p.book, p.chapter);
  if (!canonical?.book || !canonical.chapter) notFound();
  if (canonical.path !== `/bible/${p.translation}/${p.book}/${p.chapter}`)
    permanentRedirect(canonical.path);
  const { book, chapter, translation } = canonical,
    [bsb, kjv, web, language] = await Promise.all([
      getChapter("bsb", book.slug, chapter),
      getChapter("kjv", book.slug, chapter),
      getChapter("web", book.slug, chapter),
      getLanguage(book.slug, chapter),
    ]);
  return (
    <>
      <PageSchema path={canonical.path} />
      <Reader
        key={`${translation}:${book.slug}:${chapter}`}
        book={book}
        chapter={chapter}
        translation={translation}
        language={language}
        chapters={{ bsb, kjv, web }}
        context={
          <ChapterContext
            book={book.slug}
            chapter={chapter}
            translation={translation}
          />
        }
      />
    </>
  );
}
