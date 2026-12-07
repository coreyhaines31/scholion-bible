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
          <p className="eyebrow">Kept beside the text</p>
          <h1>Your study.</h1>
          <p className="muted">
            Notes, highlights, bookmarks, and a little reading progress.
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
