import {
  chapterHref,
  referenceHref,
  referenceLabel,
  findBook,
} from "@/lib/model";
import type { DailySelection } from "@/lib/daily";
import { AppLink } from "./app-link";
export function DailyDiscovery({
  selection,
  showHeading = true,
}: {
  selection: DailySelection;
  showHeading?: boolean;
}) {
  const { verse, fact, date } = selection;
  const Label = showHeading ? "p" : "h2";
  return (
    <section className="daily-discovery" id="daily">
      <div className="section-head">
        {showHeading && (
          <div>
            <p className="eyebrow">A little to carry with you</p>
            <h2>For today.</h2>
          </div>
        )}
        <time dateTime={date}>
          {new Intl.DateTimeFormat("en", {
            dateStyle: "long",
            timeZone: "UTC",
          }).format(new Date(`${date}T12:00:00Z`))}
        </time>
      </div>
      <div className="daily-grid">
        <article className="daily-verse">
          <Label className="eyebrow accent">Verse of the day</Label>
          <blockquote>{verse.text}</blockquote>
          <AppLink
            className="text-link"
            href={chapterHref(verse.book, verse.chapter, "bsb", verse.verse)}
          >
            {findBook(verse.book)?.name} {verse.chapter}:{verse.verse} · BSB
          </AppLink>
          <p className="source-credit">
            Berean Standard Bible · Public domain.
          </p>
        </article>
        <article className="daily-fact">
          <Label className="eyebrow accent">Bible fact of the day</Label>
          <h3>{fact.title}</h3>
          <p>{fact.text}</p>
          <div className="daily-source-links">
            {fact.references.map((ref) => (
              <AppLink
                className="text-link"
                key={ref}
                href={referenceHref(ref)}
              >
                {referenceLabel(ref)}
              </AppLink>
            ))}
            {fact.id === "word-in-context" && (
              <AppLink className="text-link" href="/strongs/g3056">
                G3056 · λόγος
              </AppLink>
            )}
            {fact.id === "a-hebrew-phrase" && (
              <AppLink className="text-link" href="/strongs/h7225">
                H7225
              </AppLink>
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
