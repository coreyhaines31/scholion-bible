import { notFound } from "next/navigation";
import type { Metadata } from "next";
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
  return <Reader book={book} chapter={chapter} translation={p.translation} language={language} chapters={{ bsb, kjv, web }} context={<section className="chapter-context" id="chapter-study"><p className="eyebrow">Follow the original words</p><h2>Read a little closer.</h2><p>Select any linked word in the Berean text to open its language, morphology, definition, and related passages. The Study button opens the verse interlinear.</p><a className="text-link" href="/strongs">Browse the Greek and Hebrew lexicons</a></section>}/>;
}
