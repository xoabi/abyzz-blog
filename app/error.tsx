"use client";

export default function PageError({ retry }: { retry: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="editorial-page">
      <h1 className="editorial-title">Unable to load this page.</h1>
      <button
        type="button"
        className="editorial-key scoop mt-6"
        onClick={retry}
      >
        Try again
      </button>
    </main>
  );
}
