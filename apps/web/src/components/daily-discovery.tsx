import {
  chapterHref,
  referenceHref,
  referenceLabel,
  findBook,
} from "@/lib/model";
import type { DailySelection } from "@/lib/daily";
export function DailyDiscovery({ selection }: { selection: DailySelection }) {
  const { verse, fact, date } = selection;
  return (
    <section className="daily-discovery" id="daily">
      <div className="section-head">
        <div>
          <p className="eyebrow">A little to carry with you</p>
          <h2>For today.</h2>
        </div>
        <time dateTime={date}>
          {new Intl.DateTimeFormat("en", {
            dateStyle: "long",
            timeZone: "UTC",
          }).format(new Date(`${date}T12:00:00Z`))}
        </time>
      </div>
      <div className="daily-grid">
        <article className="daily-verse">
          <p className="eyebrow accent">Verse of the day</p>
          <blockquote>{verse.text}</blockquote>
          <a
            className="text-link"
            href={chapterHref(verse.book, verse.chapter, "bsb", verse.verse)}
          >
            {findBook(verse.book)?.name} {verse.chapter}:{verse.verse} · BSB
          </a>
          <p className="source-credit">
            Berean Standard Bible · Public domain.
          </p>
        </article>
        <article className="daily-fact">
          <p className="eyebrow accent">Bible fact of the day</p>
          <h3>{fact.title}</h3>
          <p>{fact.text}</p>
          <div className="daily-source-links">
            {fact.references.map((ref) => (
              <a className="text-link" key={ref} href={referenceHref(ref)}>
                {referenceLabel(ref)}
              </a>
            ))}
            {fact.id === "word-in-context" && (
              <a className="text-link" href="/strongs/g3056">
                G3056 · λόγος
              </a>
            )}
            {fact.id === "a-hebrew-phrase" && (
              <a className="text-link" href="/strongs/h7225">
                H7225
              </a>
            )}
          </div>
          <p className="source-credit">
            Follow the passage links to read the source in context.
          </p>
        </article>
      </div>
    </section>
  );
}
