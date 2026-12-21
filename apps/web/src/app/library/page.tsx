import { Library } from "@/components/library";
export const metadata = {
  title: "Your study library",
  robots: { index: false, follow: false },
  alternates: { canonical: "/library" },
};
export default function LibraryPage() {
  return (
    <main id="main-content" className="page-shell workspace-page">
      <div className="page-top">
        <div>
          <h1>Library</h1>
          <p className="muted">
            Notes, highlights, bookmarks, collections, and reading progress kept
            in this browser.
          </p>
        </div>
        <a className="text-link" href="/settings">
          Offline & settings
        </a>
      </div>
      <Library />
    </main>
  );
}
