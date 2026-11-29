"use client";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <h1 className="page-heading">Unable to load this page.</h1>
      <button
        type="button"
        className="button button-primary cursor-target mt-6"
        onClick={retry}
      >
        Try again
      </button>
    </main>
  );
}
