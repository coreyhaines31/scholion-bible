import { Search } from "@/components/search";
export const metadata = {
  title: "Search the Bible",
  description:
    "Find a passage, an English phrase, or every occurrence of a Greek or Hebrew word.",
  robots: { index: false, follow: true },
  alternates: { canonical: "/search" },
};
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  return (
    <main id="main-content" className="page-shell workspace-page search-page">
      <div className="page-top">
        <div>
          <p className="eyebrow">Follow a word. Find a connection.</p>
          <h1>Search the text.</h1>
          <p className="muted">
            A familiar verse, a phrase, or a word in its own language.
          </p>
        </div>
        <a className="text-link" href="/strongs">
          Browse the lexicon
        </a>
      </div>
      <Search initialQuery={typeof q === "string" ? q.slice(0, 200) : ""} />
      <noscript>
        <p>
          Interactive search needs JavaScript. Every book and chapter remains
          available in the <a href="/bible">Bible library</a>.
        </p>
      </noscript>
    </main>
  );
}
