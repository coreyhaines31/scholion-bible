import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { connection } from "next/server";
import { getChapter, getLanguage } from "@/lib/data.server";
import { findBook } from "@/lib/model";
import { chooseOpening } from "@/lib/daily";
import { Reader } from "@/components/reader";
import { ChapterContext } from "@/components/chapter-context";

export const generateMetadata = () => seoMetadata("/");
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ after?: string }>;
}) {
  await connection();
  const { after } = await searchParams,
    opening = chooseOpening(typeof after === "string" ? after : undefined),
    book = findBook(opening.book)!,
    chapter = opening.chapter;
  const [bsb, kjv, web, language] = await Promise.all([
    getChapter("bsb", book.slug, chapter),
    getChapter("kjv", book.slug, chapter),
    getChapter("web", book.slug, chapter),
    getLanguage(book.slug, chapter),
  ]);
  return (
    <>
      <PageSchema path="/" />
      <Reader
        key={`${book.slug}.${chapter}`}
        homeMode
        book={book}
        chapter={chapter}
        translation="bsb"
        language={language}
        chapters={{ bsb, kjv, web }}
        context={
          <ChapterContext
            book={book.slug}
            chapter={chapter}
            translation="bsb"
          />
        }
      />
    </>
  );
}
