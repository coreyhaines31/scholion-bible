import { notFound, permanentRedirect } from "next/navigation";
import { readPack } from "@/lib/data.server";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
type Row = { strong: string; lemma: string; gloss: string; verseCount: number };
type Props = { params: Promise<{ id: string; page: string }> };
async function directory(language: string) {
  if (language !== "greek" && language !== "hebrew") return [];
  return (await readPack<Row[]>("lexicon/index.json"))
    .filter((row) => row.strong.startsWith(language === "greek" ? "G" : "H"))
    .sort((a, b) => Number(a.strong.slice(1)) - Number(b.strong.slice(1)));
}
export async function generateStaticParams() {
  const output = [];
  for (const language of ["greek", "hebrew"]) {
    const rows = await directory(language);
    for (let page = 1; page <= Math.ceil(rows.length / 100); page++)
      output.push({ id: language, page: String(page) });
  }
  return output;
}
export async function generateMetadata({ params }: Props) {
  const { id: language, page } = await params;
  return seoMetadata(`/strongs/${language}/${Number(page)}`);
}
export default async function Directory({ params }: Props) {
  const { id: language, page } = await params,
    rows = await directory(language),
    current = Number(page),
    pages = Math.ceil(rows.length / 100);
  if (!/^\d+$/.test(page) || current < 1 || current > pages) notFound();
  if (page !== String(current))
    permanentRedirect(`/strongs/${language}/${current}`);
  const name = language === "greek" ? "Greek" : "Hebrew";
  return (
    <main id="main-content" className="page-shell">
      <PageSchema path={`/strongs/${language}/${current}`} />
      <p className="eyebrow">
        <a href="/strongs">The lexicon</a> / {name}
      </p>
      <h1>{name} words.</h1>
      <p className="muted">
        STEP Bible lexical groups, in number order. Counts describe verses in
        the Berean alignment; some source vocabulary has no occurrence in this
        corpus.
      </p>
      <nav className="lexicon-pages" aria-label={`${name} lexicon pages`}>
        {Array.from({ length: pages }, (_, index) => (
          <a
            href={`/strongs/${language}/${index + 1}`}
            aria-current={current === index + 1 ? "page" : undefined}
            key={index}
          >
            {index + 1}
          </a>
        ))}
      </nav>
      <div className="lexicon-directory">
        {rows.slice((current - 1) * 100, current * 100).map((row) => (
          <a href={`/strongs/${row.strong.toLowerCase()}`} key={row.strong}>
            <span className="lexical-number">{row.strong}</span>
            <span
              lang={language === "greek" ? "grc" : "he"}
              dir={language === "greek" ? "ltr" : "rtl"}
            >
              {row.lemma}
            </span>
            <p>{row.gloss}</p>
            <small>{row.verseCount.toLocaleString()} verses</small>
          </a>
        ))}
      </div>
      <nav className="pagination" aria-label="Lexicon directory navigation">
        {current > 1 ? (
          <a className="button" href={`/strongs/${language}/${current - 1}`}>
            Previous
          </a>
        ) : (
          <span />
        )}
        <span>
          {current} of {pages}
        </span>
        {current < pages ? (
          <a className="button" href={`/strongs/${language}/${current + 1}`}>
            Next
          </a>
        ) : (
          <span />
        )}
      </nav>
      <p className="source-credit">
        <a href="https://www.stepbible.org/">STEP Bible</a> · CC BY 4.0 ·
        Numeric groups include extended entries and STEP additions.
      </p>
    </main>
  );
}
