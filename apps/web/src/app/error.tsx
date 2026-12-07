"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" className="page-shell narrow-page">
      <h1>A moment’s pause.</h1>
      <p>
        This page couldn’t load. Please try again, or open a chapter you’ve
        saved offline.
      </p>
      <div className="hero-actions">
        <button className="button primary" onClick={reset}>
          Try again
        </button>
        <a className="button" href="/bible">
          Open the Bible
        </a>
      </div>
    </main>
  );
}
