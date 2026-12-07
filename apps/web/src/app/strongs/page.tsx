import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { readPack } from "@/lib/data.server";
export const generateMetadata = () => seoMetadata("/strongs");
export default async function LexiconPage() {
  const index =
    await readPack<
      { strong: string; lemma: string; gloss: string; verseCount: number }[]
    >("lexicon/index.json");
  return (
    <main id="main-content" className="page-shell">
      <PageSchema path="/strongs" />
      <p className="eyebrow">Behind the English</p>
      <h1>Follow a word.</h1>
      <p className="muted">
        Greek and Hebrew entries from STEP Bible, connected to the text.
      </p>
      <div className="context-grid">
        {[
          ["g", "Greek"],
          ["h", "Hebrew"],
        ].map(([prefix, name]) => (
          <section key={prefix}>
            <h2>{name}</h2>
            <ul className="context-links">
              {index
                .filter(
                  (row) =>
                    row.strong.startsWith(prefix.toUpperCase()) &&
                    row.verseCount > 100,
                )
                .slice(0, 20)
                .map((row) => (
                  <li key={row.strong}>
                    <a href={`/strongs/${row.strong.toLowerCase()}`}>
                      {row.strong} · {row.lemma}
                    </a>
                    <p className="muted">{row.gloss}</p>
                  </li>
                ))}
            </ul>
            <a className="text-link" href={`/strongs/${name.toLowerCase()}/1`}>
              Browse every {name} entry
            </a>
          </section>
        ))}
      </div>
      <p className="source-credit">
        STEP Bible, CC BY 4.0. Includes extended lexical distinctions and STEP
        additions.
      </p>
    </main>
  );
}
