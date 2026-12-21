import { notFound, permanentRedirect } from "next/navigation";
import { ChapterContext } from "@/components/chapter-context";
import { PageSchema } from "@/components/page-schema";
import { Reader } from "@/components/reader";
import {
  editionBooks,
  chapterNumbers,
  translations,
  type Translation,
  studyAvailable,
} from "@/lib/model";
import {
  getChapter,
  getChapterPlaceNames,
  getLanguage,
} from "@/lib/data.server";
import { canonicalBible } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
type Props = {
  params: Promise<{ translation: string; book: string; chapter: string }>;
};
export function generateStaticParams() {
  return (Object.keys(translations) as Translation[]).flatMap((translation) =>
    editionBooks(translation).flatMap((book) =>
      (["bsb", "web", "kjv"].includes(translation)
        ? chapterNumbers(book)
        : chapterNumbers(book).filter(
            (number) =>
              (book.slug === editionBooks(translation)[0].slug &&
                number === chapterNumbers(book)[0]) ||
              (["genesis", "john", "psalms"].includes(book.slug) &&
                [1, 3, 23].includes(number)),
          )
      ).map((number) => ({
        translation,
        book: book.slug,
        chapter: String(number),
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
    supported = studyAvailable(translation, book.slug),
    [primary, language, places] = await Promise.all([
      getChapter(translation, book.slug, chapter),
      supported
        ? getLanguage(book.slug, chapter)
        : Promise.resolve({ book: book.slug, chapter, verses: [] }),
      supported ? getChapterPlaceNames(book.slug, chapter) : [],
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
        chapters={{ [translation]: primary }}
        places={places}
        context={
          supported ? (
            <ChapterContext
              book={book.slug}
              chapter={chapter}
              translation={translation}
            />
          ) : undefined
        }
      />
    </>
  );
}
