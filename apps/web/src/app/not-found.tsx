export default function NotFound() {
  return (
    <main id="main-content" className="page-shell narrow-page">
      <p className="eyebrow">A page out of place</p>
      <h1>Let’s return to the text.</h1>
      <p className="muted">
        That passage or page could not be found. Choose a book or search for a
        reference.
      </p>
      <div className="hero-actions">
        <a className="button primary" href="/bible">
          Open the Bible
        </a>
        <a className="button" href="/search">
          Search
        </a>
      </div>
    </main>
  );
}
