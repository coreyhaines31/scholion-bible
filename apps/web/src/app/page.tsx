import { connection } from "next/server";
import { getChapter, getLanguage } from "@/lib/data.server";
import { findBook, chapterHref } from "@/lib/model";
import { chooseOpening, dailySelection } from "@/lib/daily";
import { Reader } from "@/components/reader";
import { ChapterContext } from "@/components/chapter-context";
import { DailyDiscovery } from "@/components/daily-discovery";
import { Onboarding } from "@/components/onboarding";

export const metadata = { alternates: { canonical: "/" } };
export default async function Home({ searchParams }: { searchParams: Promise<{ after?: string }> }) {
  await connection();
  const { after } = await searchParams, opening = chooseOpening(typeof after === "string" ? after : undefined), book = findBook(opening.book)!, chapter = opening.chapter;
  const [bsb, kjv, web, language] = await Promise.all([getChapter("bsb", book.slug, chapter), getChapter("kjv", book.slug, chapter), getChapter("web", book.slug, chapter), getLanguage(book.slug, chapter)]);
  return <Reader key={`${book.slug}.${chapter}`} homeMode book={book} chapter={chapter} translation="bsb" language={language} chapters={{ bsb, kjv, web }} intro={<div className="home-reader-intro"><div><span className="eyebrow">A place to begin</span><a href={chapterHref(book.slug, chapter)}>{book.name} {chapter}</a></div><nav aria-label="Today in Scholion"><a className="text-link" href={`/?after=${book.slug}.${chapter}`}>Another chapter</a><a className="text-link" href="#daily">Today’s verse & fact</a><Onboarding/></nav></div>} context={<><DailyDiscovery selection={dailySelection()}/><ChapterContext book={book.slug} chapter={chapter} translation="bsb"/></>}/>;
}
