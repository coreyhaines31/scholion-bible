import { seoMetadata } from "@/lib/seo.server";
import { PageSchema } from "@/components/page-schema";
import { books, translations } from "@/lib/model";
export const generateMetadata = () => seoMetadata("/bible");
export default function BiblePage() {
  return (
    <main id="main-content" className="page-shell">
      <PageSchema path="/bible" />
      <div className="page-top">
        <div>
          <p className="eyebrow">The whole text. A place to begin.</p>
          <h1>Open the Bible.</h1>
          <p className="muted">
            Choose a book, or return to a familiar passage.
          </p>
        </div>
        <a className="button" href="/search">
          Find a passage
        </a>
      </div>
      <div className="translation-links">
        {Object.entries(translations).map(([code, name]) => (
          <a href={`/bible/${code}`} key={code} className="button">
            {name} <span className="pill">{code.toUpperCase()}</span>
          </a>
        ))}
      </div>
      {["OT", "NT"].map((testament) => (
        <section key={testament} className="book-section">
          <h2>{testament === "OT" ? "Old Testament" : "New Testament"}</h2>
          <div className="book-grid">
            {books
              .filter((book) => book.testament === testament)
              .map((book) => (
                <a key={book.slug} href={`/bible/bsb/${book.slug}`}>
                  <span>{book.name}</span>
                  <small>{book.chapters} chapters</small>
                </a>
              ))}
          </div>
        </section>
      ))}
    </main>
  );
}
