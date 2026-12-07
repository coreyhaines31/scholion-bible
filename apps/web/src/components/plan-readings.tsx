import { AppLink } from "./app-link";
import { books, chapterHref } from "@/lib/model";
import type { ReadingDay } from "@/lib/plan-engine";
export function AttachmentLink({
  attachment,
}: {
  attachment: ReadingDay["attachments"][number];
}) {
  const commentary = attachment.id.match(/^mhc-([a-z0-9]+)-(\d+)-(\d+)$/);
  const book =
    commentary &&
    books.find(
      (book) =>
        book.code.toLowerCase() === commentary[1] ||
        book.slug === commentary[1] ||
        (commentary[1] === "ps" && book.slug === "psalms"),
    );
  const href =
    attachment.kind === "art"
      ? `/explore#art-${attachment.id}`
      : attachment.kind === "map"
        ? `/maps/${attachment.id}.svg`
        : book && commentary
          ? `${chapterHref(book.slug, Number(commentary[2]))}#${attachment.id}`
          : "/credits";
  return (
    <a className="plan-attachment" href={href}>
      {attachment.kind === "art"
        ? "Art"
        : attachment.kind === "map"
          ? "Map"
          : "Matthew Henry"}{" "}
      ·{" "}
      {attachment.kind === "commentary" && book && commentary
        ? `${book.name} ${commentary[2]}`
        : attachment.id.replaceAll("-", " ")}
    </a>
  );
}
export function PlanReadings({ days }: { days: ReadingDay[] }) {
  return (
    <ol className="plan-reading-list">
      {days.map((day) => (
        <li key={day.index}>
          <span className="day-number">
            {String(day.index + 1).padStart(2, "0")}
          </span>
          <div>
            <div className="reading-chapters">
              {day.chapters.map((position) => (
                <AppLink
                  key={`${position.book}.${position.chapter}`}
                  href={chapterHref(
                    books[position.book - 1].slug,
                    position.chapter,
                  )}
                >
                  {books[position.book - 1].name} {position.chapter}
                </AppLink>
              ))}
            </div>
            {day.date && <small className="muted">{day.date}</small>}
            <div className="plan-attachments">
              {day.attachments.map((attachment, i) => (
                <AttachmentLink key={i} attachment={attachment} />
              ))}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
