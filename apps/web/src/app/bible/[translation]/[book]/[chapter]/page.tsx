import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ChapterContext } from "@/components/chapter-context";
import { Reader } from "@/components/reader";
import { books, isTranslation, translations } from "@/lib/model";
import { getChapter, getLanguage, validChapter } from "@/lib/data.server";

type Props = { params: Promise<{ translation: string; book: string; chapter: string }> };
export function generateStaticParams() { return Object.keys(translations).flatMap(translation => books.flatMap(book => Array.from({ length: book.chapters }, (_, i) => ({ translation, book: book.slug, chapter: String(i + 1) })))); }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const p = await params, book = validChapter(p.book, Number(p.chapter)); if (!book || !isTranslation(p.translation)) return {}; return { title: `${book.name} ${p.chapter} (${p.translation.toUpperCase()})`, description: `Read ${book.name} ${p.chapter} in the ${translations[p.translation]}, with original-language tools, cross-references and Matthew Henry commentary.`, alternates: { canonical: `/bible/${p.translation}/${book.slug}/${p.chapter}` } }; }
export default async function ChapterPage({ params }: Props) {
  const p = await params, book = validChapter(p.book, Number(p.chapter));
  if (!book || !isTranslation(p.translation) || String(Number(p.chapter)) !== p.chapter) notFound();
  const chapter = Number(p.chapter), [bsb, kjv, web, language] = await Promise.all([getChapter("bsb", book.slug, chapter), getChapter("kjv", book.slug, chapter), getChapter("web", book.slug, chapter), getLanguage(book.slug, chapter)]);
  return <Reader book={book} chapter={chapter} translation={p.translation} language={language} chapters={{ bsb, kjv, web }} context={<ChapterContext book={book.slug} chapter={chapter} translation={p.translation}/>}/>;
}
