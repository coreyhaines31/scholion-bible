import { canonicalLexicalId } from "@/lib/canonical";
import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { notFound, permanentRedirect } from "next/navigation";
import { getChapter, getLexicon } from "@/lib/data.server";
import { referenceHref, referenceLabel } from "@/lib/model";
type Props = { params: Promise<{ id: string }> };
async function entry(id: string) {
  if (!/^[gh][1-9]\d{0,5}$/.test(id)) return null;
  return (
    (await getLexicon(id[0] === "g" ? "greek" : "hebrew"))[id.toUpperCase()] ??
    null
  );
}
export function generateStaticParams() {
  return [
    "g3056",
    "g26",
    "g2316",
    "g746",
    "h7225",
    "h430",
    "h3068",
    "h7965",
  ].map((id) => ({ id }));
}
export async function generateMetadata({ params }: Props) {
  const id = canonicalLexicalId((await params).id);
  return id ? seoMetadata(`/strongs/${id}`) : {};
}
export default async function WordPage({ params }: Props) {
  const input = (await params).id;
  if (input === "greek" || input === "hebrew")
    permanentRedirect(`/strongs/${input}/1`);
  const id = canonicalLexicalId(input);
  if (!id) notFound();
  const group = await entry(id);
  if (!group) notFound();
  if (input !== id) permanentRedirect(`/strongs/${id}`);
  const word = group.entries[0],
    language = id[0] === "g" ? "Greek" : "Hebrew";
  const passages = await Promise.all(
    group.references.slice(0, 10).map(async (ref) => {
      const [book, chapter, verse] = ref.split(".");
      const data = await getChapter("bsb", book, Number(chapter));
      return {
        ref,
        text:
          data.verses.find((row) => row.verse === Number(verse))?.text ?? "",
      };
    }),
  );
  return (
    <main id="main-content" className="page-shell narrow-page">
      <PageSchema path={`/strongs/${id}`} />
      <p className="eyebrow">
        <a href="/strongs">The lexicon</a> /{" "}
        <a href={`/strongs/${language.toLowerCase()}/1`}>{language}</a> /{" "}
        {group.id}
      </p>
      <div className="word-page-title">
        <div>
          <p className="eyebrow accent">
            Strong’s / STEP lexical ID · {group.id}
          </p>
          <h1
            className={language === "Hebrew" ? "hebrew" : ""}
            lang={language === "Hebrew" ? "he" : "grc"}
            dir={language === "Hebrew" ? "rtl" : "ltr"}
          >
            {word.lemma}
          </h1>
          <p className="transliteration">
            {word.transliteration} · {word.partOfSpeech}
          </p>
        </div>
        <a className="button primary" href={`/search?q=${group.id}`}>
          Find occurrences
        </a>
      </div>
      <p className="lexicon-meaning">{word.gloss}</p>
      <p className="muted">
        {group.occurrences.toLocaleString()} tokens in{" "}
        {group.verseCount.toLocaleString()} verses of the Berean alignment.
      </p>
      <section className="word-definitions">
        <h2>In the lexicon</h2>
        {group.entries.map((item, index) => (
          <details
            className="lexicon-definition"
            open={index === 0}
            key={item.id}
          >
            <summary>
              {item.lemma} <span className="pill">{item.id}</span> ·{" "}
              {item.gloss}
            </summary>
            <div className="definition-text">{item.definition}</div>
            {item.relationship && (
              <p className="source-credit">{item.relationship}</p>
            )}
          </details>
        ))}
      </section>
      <section className="word-passages">
        <h2>Read it in context.</h2>
        {passages.map((passage) => (
          <a
            className="occurrence"
            href={referenceHref(passage.ref)}
            key={passage.ref}
          >
            <strong>{referenceLabel(passage.ref)}</strong>
            <p>{passage.text}</p>
          </a>
        ))}
        {!passages.length && (
          <p className="muted">
            No occurrence in the shipped Berean alignment. This lexical source
            also includes vocabulary beyond that corpus.
          </p>
        )}
        {group.references.length > 10 && (
          <a className="button" href={`/search?q=${group.id}`}>
            See all {group.verseCount} verses
          </a>
        )}
      </section>
      <p className="source-credit">
        Lexicon: <a href="https://www.stepbible.org/">STEP Bible</a>, CC BY 4.0.
        Numeric groups include STEP additions and extended lexical distinctions.
        Occurrence totals describe the BSB publisher’s alignment, and can differ
        from other texts and concordances.{" "}
        <a href="/credits">Source and alignment notes</a>.
      </p>
    </main>
  );
}
